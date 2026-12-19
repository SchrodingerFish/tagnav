package com.tagnav.backend.service;

import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.dto.AuthResponse;
import com.tagnav.backend.dto.LoginRequest;
import com.tagnav.backend.dto.RegisterRequest;
import com.tagnav.backend.dto.UpdateProfileRequest;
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
        String username = request.username().trim();
        String email = normalizeNullable(request.email());
        String phone = normalizeNullable(request.phone());

        // Serialize first-user role assignment across concurrent registrations.
        userMapper.acquireRegistrationLock();
        ensureUnique(username, email, phone, null);

        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setEmail(email);
        user.setPhone(phone);
        user.setRole(userMapper.countAdmins() == 0 ? ROLE_ADMIN : ROLE_USER);
        userMapper.insert(user);
        User saved = userMapper.findById(user.getId());
        return createAuthResponse(saved != null ? saved : user);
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
        sessionMapper.deleteExpired(LocalDateTime.now());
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

    public UserResponse getUser(Long userId) {
        return UserResponse.from(requireUser(userId));
    }

    @Transactional
    public UserResponse updateProfile(Long userId, String currentRawToken, UpdateProfileRequest request) {
        User user = requireUser(userId);
        String username = request.username().trim();
        String email = normalizeNullable(request.email());
        String phone = normalizeNullable(request.phone());

        ensureUnique(username, email, phone, userId);
        user.setUsername(username);
        user.setEmail(email);
        user.setPhone(phone);

        boolean passwordChanged = false;
        if (request.newPassword() != null) {
            if (request.currentPassword() == null
                    || !passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
                throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Current password is incorrect");
            }
            user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
            passwordChanged = true;
        }

        userMapper.update(user);
        if (passwordChanged && StringUtils.hasText(currentRawToken)) {
            sessionMapper.deleteByUserIdExcept(userId, hashToken(currentRawToken));
        }
        return UserResponse.from(requireUser(userId));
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
        User target = requireUser(targetId);
        if (ROLE_ADMIN.equals(target.getRole()) && ROLE_USER.equals(role)
                && userMapper.countAdmins() <= 1) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Cannot remove the last admin");
        }
        if (!role.equals(target.getRole())) {
            userMapper.updateRole(targetId, role);
            target.setRole(role);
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

    private void ensureUnique(String username, String email, String phone, Long excludeId) {
        if (userMapper.countByUsername(username, excludeId) > 0) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Username already exists");
        }
        if (email != null && userMapper.countByEmail(email, excludeId) > 0) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Email already in use");
        }
        if (phone != null && userMapper.countByPhone(phone, excludeId) > 0) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Phone already in use");
        }
    }

    private User requireUser(Long userId) {
        User user = userId == null ? null : userMapper.findById(userId);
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
