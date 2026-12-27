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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.LongStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserMapper userMapper;

    @Mock
    private UserSessionMapper sessionMapper;

    @Mock
    private PasswordEncoder passwordEncoder;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userMapper, sessionMapper, passwordEncoder, 168);
    }

    private User user(Long id, String username, String role) {
        User user = new User();
        user.setId(id);
        user.setUsername(username);
        user.setPasswordHash("hashed-password");
        user.setRole(role);
        return user;
    }

    @Test
    void userPageUsesLastVisibleIdAndStopsAtExactlyTwentyRows() {
        var rows = LongStream.rangeClosed(1, 21).mapToObj(id -> user(id * 2, "user" + id, "USER")).toList();
        when(userMapper.findPage(null, null, 21)).thenReturn(rows);
        var page = authService.listUsersPage(null, "  ");
        assertEquals(20, page.items().size());
        assertEquals("40", page.nextCursor());
        when(userMapper.findPage(40L, null, 21)).thenReturn(rows.subList(0, 20));
        assertNull(authService.listUsersPage(40L, null).nextCursor());
    }

    @Test
    void userPageChecksInputsAndTrimsUsername() {
        assertThrows(BusinessException.class, () -> authService.listUsersPage(0L, null));
        assertThrows(BusinessException.class, () -> authService.listUsersPage(-1L, null));
        assertThrows(BusinessException.class, () -> authService.listUsersPage(null, "a".repeat(31)));
        org.mockito.Mockito.verifyNoInteractions(userMapper);
        when(userMapper.findPage(null, "Alice", 21)).thenReturn(List.of());
        assertEquals(List.of(), authService.listUsersPage(null, " Alice ").items());
    }

    @Test
    void firstRegisteredUserBecomesAdmin() {
        when(userMapper.countAdmins()).thenReturn(0);
        when(passwordEncoder.encode("password123")).thenReturn("hashed");
        when(userMapper.insert(any(User.class))).thenAnswer(invocation -> {
            User inserted = invocation.getArgument(0);
            inserted.setId(1L);
            return inserted;
        });

        AuthResponse response = authService.register(
                new RegisterRequest("alice", "password123", "  ", ""));

        assertNotNull(response.token());
        assertEquals("ADMIN", response.user().role());
        assertEquals("alice", response.user().username());
        assertNull(response.user().email());
        verify(userMapper).acquireRegistrationLock();
        verify(userMapper, never()).findById(any());
        ArgumentCaptor<UserSession> sessionCaptor = ArgumentCaptor.forClass(UserSession.class);
        verify(sessionMapper).insert(sessionCaptor.capture());
        assertEquals(64, sessionCaptor.getValue().getTokenHash().length());
        assertNotEquals(response.token(), sessionCaptor.getValue().getTokenHash());
    }

    @Test
    void subsequentRegisteredUserIsRegularUser() {
        when(userMapper.countAdmins()).thenReturn(1);
        when(passwordEncoder.encode("password123")).thenReturn("hashed");
        when(userMapper.insert(any(User.class))).thenAnswer(invocation -> {
            User inserted = invocation.getArgument(0);
            inserted.setId(2L);
            return inserted;
        });

        AuthResponse response = authService.register(
                new RegisterRequest("bob", "password123", "bob@example.com", "13800138000"));

        assertEquals("USER", response.user().role());
        assertEquals("bob@example.com", response.user().email());
        assertEquals("13800138000", response.user().phone());
    }

    @Test
    void registerRejectsDuplicateUsername() {
        when(userMapper.findConflictingField(any())).thenReturn("username");

        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.register(new RegisterRequest("alice", "password123", null, null)));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        verify(userMapper, never()).insert(any(User.class));
    }

    @Test
    void loginRejectsUnknownUsernameWithDummyHashCheck() {
        when(userMapper.findByUsername("ghost")).thenReturn(null);

        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.login(new LoginRequest("ghost", "password123")));

        assertEquals(ErrorCode.UNAUTHORIZED.getCode(), exception.getCode());
        verify(passwordEncoder).matches("password123", null);
        verify(sessionMapper, never()).insert(any(UserSession.class));
    }

    @Test
    void loginRejectsWrongPassword() {
        when(userMapper.findByUsername("alice")).thenReturn(user(1L, "alice", "USER"));
        when(passwordEncoder.matches("wrong-password", "hashed-password")).thenReturn(false);

        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.login(new LoginRequest("alice", "wrong-password")));

        assertEquals(ErrorCode.UNAUTHORIZED.getCode(), exception.getCode());
        verify(sessionMapper, never()).insert(any(UserSession.class));
    }

    @Test
    void loginCreatesSessionForValidCredentials() {
        when(userMapper.findByUsername("alice")).thenReturn(user(3L, "alice", "USER"));
        when(passwordEncoder.matches("password123", "hashed-password")).thenReturn(true);

        AuthResponse response = authService.login(new LoginRequest("alice", "password123"));

        assertNotNull(response.token());
        assertEquals("alice", response.user().username());
        verify(sessionMapper).insert(any(UserSession.class));
        verify(sessionMapper, never()).deleteExpired(any(LocalDateTime.class));
    }

    @Test
    void authenticateReturnsNullWhenSessionMissing() {
        when(userMapper.findBySessionTokenHash(anyString(), any(LocalDateTime.class))).thenReturn(null);

        assertNull(authService.authenticate("raw-token"));
    }

    @Test
    void authenticateMapsSessionToUserWithSingleQuery() {
        User user = user(5L, "alice", "ADMIN");
        when(userMapper.findBySessionTokenHash(anyString(), any(LocalDateTime.class))).thenReturn(user);

        User result = authService.authenticate("raw-token");

        assertSame(user, result);
        ArgumentCaptor<String> hashCaptor = ArgumentCaptor.forClass(String.class);
        verify(userMapper).findBySessionTokenHash(hashCaptor.capture(), any(LocalDateTime.class));
        assertEquals(64, hashCaptor.getValue().length());
        assertNotEquals("raw-token", hashCaptor.getValue());
        verify(userMapper, never()).findById(any());
    }

    @Test
    void logoutDeletesHashedToken() {
        authService.logout("raw-token");

        ArgumentCaptor<String> hashCaptor = ArgumentCaptor.forClass(String.class);
        verify(sessionMapper).deleteByTokenHash(hashCaptor.capture());
        assertEquals(64, hashCaptor.getValue().length());
        assertNotEquals("raw-token", hashCaptor.getValue());
    }

    @Test
    void updateProfileRequiresValidCurrentPasswordWhenChangingPassword() {
        when(userMapper.findPasswordHashForUpdate(1L)).thenReturn("hashed-password");
        when(passwordEncoder.matches("bad-password", "hashed-password")).thenReturn(false);

        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.updateProfile(1L, "current-token",
                        new UpdateProfileRequest("alice", null, null, "bad-password", "newpassword123")));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        verify(userMapper, never()).updateProfile(any(User.class));
    }

    @Test
    void updateProfileUpdatesUsernameEmailAndPhone() {
        when(userMapper.updateProfile(any())).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = authService.updateProfile(1L, "current-token",
                new UpdateProfileRequest("alice2", "new@example.com", " 13900000000 ", null, null));

        assertEquals("alice2", response.username());
        assertEquals("new@example.com", response.email());
        assertEquals("13900000000", response.phone());
        ArgumentCaptor<User> changes = ArgumentCaptor.forClass(User.class);
        verify(userMapper).updateProfile(changes.capture());
        assertNull(changes.getValue().getPasswordHash());
        verify(userMapper, never()).findById(any());
        verify(userMapper, never()).findPasswordHashForUpdate(any());
        verify(sessionMapper, never()).deleteByUserIdExcept(any(), anyString());
    }

    @Test
    void updateProfileReportsMissingRow() {
        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.updateProfile(5L, "current-token",
                        new UpdateProfileRequest("alice", null, null, null, null)));
        assertEquals(ErrorCode.NOT_FOUND.getCode(), exception.getCode());
    }

    @Test
    void updateProfileWithNewPasswordRevokesOtherSessions() {
        when(userMapper.findPasswordHashForUpdate(1L)).thenReturn("hashed-password");
        when(userMapper.updateProfile(any())).thenReturn(user(1L, "alice", "USER"));
        when(passwordEncoder.matches("old-password", "hashed-password")).thenReturn(true);
        when(passwordEncoder.encode("newpassword123")).thenReturn("new-hash");

        authService.updateProfile(1L, "current-token",
                new UpdateProfileRequest("alice", null, null, "old-password", "newpassword123"));

        ArgumentCaptor<String> hashCaptor = ArgumentCaptor.forClass(String.class);
        verify(sessionMapper).deleteByUserIdExcept(org.mockito.ArgumentMatchers.eq(1L), hashCaptor.capture());
        assertEquals(64, hashCaptor.getValue().length());
        assertNotEquals("current-token", hashCaptor.getValue());
        ArgumentCaptor<User> changes = ArgumentCaptor.forClass(User.class);
        verify(userMapper).updateProfile(changes.capture());
        assertEquals("new-hash", changes.getValue().getPasswordHash());
    }

    @Test
    void updateRoleRejectsSelfChange() {
        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.updateRole(1L, 1L, "USER"));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        verify(userMapper, never()).updateRole(any(), anyString());
    }

    @Test
    void updateRoleRejectsInvalidRole() {
        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.updateRole(1L, 2L, "SUPERADMIN"));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
    }

    @Test
    void updateRoleRejectsRemovingLastAdmin() {
        when(userMapper.findById(2L)).thenReturn(user(2L, "bob", "ADMIN"));
        when(userMapper.countAdmins()).thenReturn(1);

        BusinessException exception = assertThrows(BusinessException.class,
                () -> authService.updateRole(1L, 2L, "USER"));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        verify(userMapper, never()).updateRole(any(), anyString());
    }

    @Test
    void updateRoleAllowsDemotingAdminWhenAnotherExists() {
        when(userMapper.findById(2L)).thenReturn(user(2L, "bob", "ADMIN"));
        when(userMapper.countAdmins()).thenReturn(2);

        when(userMapper.updateRole(2L, "USER")).thenReturn(user(2L, "bob", "USER"));
        UserResponse response = authService.updateRole(1L, 2L, "user");

        assertEquals("USER", response.role());
        verify(userMapper).updateRole(2L, "USER");
    }

    @Test
    void updateRoleNormalizesAndPersistsTargetRole() {
        when(userMapper.findById(2L)).thenReturn(user(2L, "bob", "USER"));

        when(userMapper.updateRole(2L, "ADMIN")).thenReturn(user(2L, "bob", "ADMIN"));
        UserResponse response = authService.updateRole(1L, 2L, "admin");

        assertEquals("ADMIN", response.role());
        verify(userMapper).updateRole(2L, "ADMIN");
    }
}
