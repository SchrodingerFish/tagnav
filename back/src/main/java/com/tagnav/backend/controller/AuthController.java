package com.tagnav.backend.controller;

import com.tagnav.backend.common.Result;
import com.tagnav.backend.config.SessionAuthFilter;
import com.tagnav.backend.dto.AuthResponse;
import com.tagnav.backend.dto.LoginRequest;
import com.tagnav.backend.dto.RegisterRequest;
import com.tagnav.backend.dto.UpdateProfileRequest;
import com.tagnav.backend.dto.UserResponse;
import com.tagnav.backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public Result<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return Result.success(authService.register(request));
    }

    @PostMapping("/login")
    public Result<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return Result.success(authService.login(request));
    }

    @PostMapping("/logout")
    public Result<Void> logout(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        authService.logout(SessionAuthFilter.extractBearerToken(authorization));
        return Result.success();
    }

    @GetMapping("/me")
    public Result<UserResponse> me(
            @RequestAttribute(SessionAuthFilter.ATTR_USER_ID) Long userId) {
        return Result.success(authService.getUser(userId));
    }

    @PutMapping("/profile")
    public Result<UserResponse> updateProfile(
            @RequestAttribute(SessionAuthFilter.ATTR_USER_ID) Long userId,
            @RequestAttribute(SessionAuthFilter.ATTR_TOKEN) String currentToken,
            @Valid @RequestBody UpdateProfileRequest request) {
        return Result.success(authService.updateProfile(userId, currentToken, request));
    }
}
