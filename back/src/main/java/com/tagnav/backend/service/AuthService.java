package com.tagnav.backend.service;

import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.dto.AuthResponse;
import com.tagnav.backend.dto.LoginRequest;
import com.tagnav.backend.dto.RegisterRequest;
import com.tagnav.backend.dto.UpdateProfileRequest;
import com.tagnav.backend.dto.UserPage;
import com.tagnav.backend.dto.UserResponse;
import com.tagnav.backend.entity.User;
import com.tagnav.backend.entity.UserSession;
import com.tagnav.backend.exception.BusinessException;
import com.tagnav.backend.mapper.UserMapper;
import com.tagnav.backend.mapper.UserSessionMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Service
public class AuthService {

    public static final String ROLE_ADMIN = "ADMIN";
    public static final String ROLE_USER = "USER";

    private static final int USER_PAGE_SIZE = 20;
    private static final int TOKEN_BYTES = 32;

    private final UserMapper userMapper;
    private final UserSessionMapper sessionMapper;
    private final PasswordEncoder passwordEncoder;
    private final Duration sessionTtl;
    private final String dummyPasswordHash;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(UserMapper userMapper,
                       UserSessionMapper sessionMapper,
                       PasswordEncoder passwordEncoder,
                       @Value("${app.auth.session-ttl-hours:168}") long sessionTtlHours) {
        this.userMapper = userMapper;
        this.sessionMapper = sessionMapper;
        this.passwordEncoder = passwordEncoder;
        this.sessionTtl = Duration.ofHours(sessionTtlHours);
        this.dummyPasswordHash = passwordEncoder.encode("tagnav-dummy-password");
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        User user = profileFields(null, request.username(), request.email(), request.phone());
        // Keep password encoding outside the global lock shared with role updates.
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        userMapper.acquireRegistrationLock();
        ensureUnique(user);
        user.setRole(userMapper.countAdmins() == 0 ? ROLE_ADMIN : ROLE_USER);
        return createAuthResponse(userMapper.insert(user));
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userMapper.findByUsername(request.username().trim());
        if (user == null) {
            // Burn a comparable hash comparison so unknown usernames do not reveal timing differences.
            passwordEncoder.matches(request.password(), dummyPasswordHash);
            throw new BusinessException(ErrorCode.UNAUTHORIZED.getCode(), "Invalid username or password");
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED.getCode(), "Invalid username or password");
        }
        return createAuthResponse(user);
    }

    public User authenticate(String rawToken) {
        if (!StringUtils.hasText(rawToken)) {
            return null;
        }
        return userMapper.findBySessionTokenHash(hashToken(rawToken), LocalDateTime.now());
    }

    @Transactional
    public void logout(String rawToken) {
        if (StringUtils.hasText(rawToken)) {
            sessionMapper.deleteByTokenHash(hashToken(rawToken));
        }
    }

    @Transactional
    public UserResponse updateProfile(Long userId, String currentRawToken, UpdateProfileRequest request) {
        User changes = profileFields(userId, request.username(), request.email(), request.phone());
        ensureUnique(changes);
        if (request.newPassword() != null) {
            String hash = userMapper.findPasswordHashForUpdate(userId);
            if (hash == null) {
                throw new BusinessException(ErrorCode.NOT_FOUND.getCode(), "User not found");
            }
            if (request.currentPassword() == null || !passwordEncoder.matches(request.currentPassword(), hash)) {
                throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Current password is incorrect");
            }
            changes.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        }

        User saved = requireUser(userMapper.updateProfile(changes));
        if (request.newPassword() != null && StringUtils.hasText(currentRawToken)) {
            sessionMapper.deleteByUserIdExcept(userId, hashToken(currentRawToken));
        }
        return UserResponse.from(saved);
    }

    public UserPage listUsersPage(Long cursor, String username) {
        if (cursor != null && cursor <= 0) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Invalid page cursor");
        }
        String name = StringUtils.hasText(username) ? username.strip() : null;
        if (name != null && name.length() > 30) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Username must be at most 30 characters");
        }
        List<User> rows = userMapper.findPage(cursor, name, USER_PAGE_SIZE + 1);
        String next = rows.size() > USER_PAGE_SIZE ? rows.get(USER_PAGE_SIZE - 1).getId().toString() : null;
        return new UserPage(rows.stream().limit(USER_PAGE_SIZE).map(UserResponse::from).toList(), next);
    }

    public List<UserResponse> listUsers() {
        return userMapper.findAll().stream().map(UserResponse::from).toList();
    }

    @Transactional
    public UserResponse updateRole(Long requesterId, Long targetId, String requestedRole) {
        String role = requestedRole == null ? "" : requestedRole.trim().toUpperCase(Locale.ROOT);
        if (!ROLE_ADMIN.equals(role) && !ROLE_USER.equals(role)) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Invalid role");
        }
        if (requesterId != null && requesterId.equals(targetId)) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Cannot change your own role");
        }
        // Serialize role updates with registration so the last-admin invariant cannot be raced.
        userMapper.acquireRegistrationLock();
        User target = requireUser(userMapper.findById(targetId));
        if (ROLE_ADMIN.equals(target.getRole()) && ROLE_USER.equals(role)
                && userMapper.countAdmins() <= 1) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Cannot remove the last admin");
        }
        if (!role.equals(target.getRole())) {
            target = requireUser(userMapper.updateRole(targetId, role));
        }
        return UserResponse.from(target);
    }

    private AuthResponse createAuthResponse(User user) {
        byte[] tokenBytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(tokenBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);

        LocalDateTime now = LocalDateTime.now();
        UserSession session = new UserSession();
        session.setTokenHash(hashToken(rawToken));
        session.setUserId(user.getId());
        session.setCreatedAt(now);
        session.setExpiresAt(now.plus(sessionTtl));
        sessionMapper.insert(session);

        return new AuthResponse(rawToken, UserResponse.from(user));
    }

    private User profileFields(Long id, String username, String email, String phone) {
        User user = new User();
        user.setId(id);
        user.setUsername(username.trim());
        user.setEmail(normalizeNullable(email));
        user.setPhone(normalizeNullable(phone));
        return user;
    }

    private void ensureUnique(User user) {
        String conflict = userMapper.findConflictingField(user);
        if (conflict == null) return;
        String message = switch (conflict) {
            case "username" -> "Username already exists";
            case "email" -> "Email already in use";
            case "phone" -> "Phone already in use";
            default -> throw new IllegalStateException("Unexpected user field: " + conflict);
        };
        throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), message);
    }

    private User requireUser(User user) {
        if (user == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND.getCode(), "User not found");
        }
        return user;
    }

    private String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(rawToken.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    private String normalizeNullable(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
