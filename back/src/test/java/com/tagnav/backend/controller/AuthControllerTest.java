package com.tagnav.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.config.SessionAuthFilter;
import com.tagnav.backend.dto.AuthResponse;
import com.tagnav.backend.dto.LoginRequest;
import com.tagnav.backend.dto.RegisterRequest;
import com.tagnav.backend.dto.UserResponse;
import com.tagnav.backend.entity.User;
import com.tagnav.backend.exception.BusinessException;
import com.tagnav.backend.exception.GlobalExceptionHandler;
import com.tagnav.backend.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthService authService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        LocalValidatorFactoryBean validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
        mockMvc = MockMvcBuilders.standaloneSetup(new AuthController(authService))
                .addFilters(new SessionAuthFilter(authService, objectMapper))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @Test
    void registerRejectsInvalidPayload() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"a\",\"password\":\"123\",\"email\":\"not-an-email\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    void registerRejectsTooLongPhoneAndPassword() throws Exception {
        String longPhone = "\"+12345678901234567890\"";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice\",\"password\":\"password123\",\"phone\":" + longPhone + "}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice\",\"password\":\"" + "a".repeat(73) + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    void registerAcceptsFormattedPhone() throws Exception {
        when(authService.register(any(RegisterRequest.class))).thenReturn(new AuthResponse(
                "session-token",
                new UserResponse(1L, "alice", "alice@example.com", "138-0013-8000", "USER", null, null)));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice\",\"password\":\"password123\","
                                + "\"email\":\"alice@example.com\",\"phone\":\"138-0013-8000\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.phone").value("138-0013-8000"));
    }

    @Test
    void loginRejectsInvalidCredentialsWithHttpUnauthorized() throws Exception {
        when(authService.login(any(LoginRequest.class))).thenThrow(
                new BusinessException(ErrorCode.UNAUTHORIZED.getCode(), "Invalid username or password"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsBytes(new LoginRequest("alice", "wrong-password"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401))
                .andExpect(jsonPath("$.message").value("Invalid username or password"));
    }

    @Test
    void loginReturnsTokenAndUser() throws Exception {
        UserResponse user = new UserResponse(1L, "alice", null, null, "ADMIN", null, null);
        when(authService.login(any(LoginRequest.class))).thenReturn(new AuthResponse("session-token", user));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice\",\"password\":\"password123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.token").value("session-token"))
                .andExpect(jsonPath("$.data.user.username").value("alice"))
                .andExpect(jsonPath("$.data.user.role").value("ADMIN"));
    }

    @Test
    void meReusesOnlyPublicFieldsFromAuthentication() throws Exception {
        User user = new User();
        user.setId(1L);
        user.setUsername("alice");
        user.setEmail("alice@example.com");
        user.setRole("USER");
        user.setPasswordHash("private");
        when(authService.authenticate("raw-token")).thenReturn(user);

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer raw-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("alice"))
                .andExpect(jsonPath("$.data.email").value("alice@example.com"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist());
        verify(authService).authenticate("raw-token");
        verifyNoMoreInteractions(authService);
    }

    @Test
    void logoutPassesBearerTokenToService() throws Exception {
        when(authService.authenticate("raw-token")).thenReturn(new User());
        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer raw-token"))
                .andExpect(status().isOk());

        verify(authService).logout("raw-token");
    }
}
