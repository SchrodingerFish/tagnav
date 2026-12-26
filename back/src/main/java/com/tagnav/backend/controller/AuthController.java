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
    public Result<Void> logout(@RequestAttribute(SessionAuthFilter.ATTR_TOKEN) String currentToken) {
        authService.logout(currentToken);
        return Result.success();
    }

    @GetMapping("/me")
    public Result<UserResponse> me(@RequestAttribute(SessionAuthFilter.ATTR_USER) UserResponse user) {
        return Result.success(user);
    }

    @PutMapping("/profile")
    public Result<UserResponse> updateProfile(
            @RequestAttribute(SessionAuthFilter.ATTR_USER) UserResponse user,
            @RequestAttribute(SessionAuthFilter.ATTR_TOKEN) String currentToken,
            @Valid @RequestBody UpdateProfileRequest request) {
        return Result.success(authService.updateProfile(user.id(), currentToken, request));
    }
}
