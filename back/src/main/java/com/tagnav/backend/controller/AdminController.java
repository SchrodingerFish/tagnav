package com.tagnav.backend.controller;

import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.common.Result;
import com.tagnav.backend.config.SessionAuthFilter;
import com.tagnav.backend.dto.UpdateRoleRequest;
import com.tagnav.backend.dto.UserResponse;
import com.tagnav.backend.exception.BusinessException;
import com.tagnav.backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
public class AdminController {

    private final AuthService authService;

    public AdminController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping
    public Result<List<UserResponse>> listUsers(
            @RequestAttribute(SessionAuthFilter.ATTR_USER_ROLE) String role) {
        requireAdmin(role);
        return Result.success(authService.listUsers());
    }

    @PutMapping("/{id}/role")
    public Result<UserResponse> updateRole(
            @RequestAttribute(SessionAuthFilter.ATTR_USER_ID) Long userId,
            @RequestAttribute(SessionAuthFilter.ATTR_USER_ROLE) String role,
            @PathVariable Long id,
            @Valid @RequestBody UpdateRoleRequest request) {
        requireAdmin(role);
        return Result.success(authService.updateRole(userId, id, request.role()));
    }

    private void requireAdmin(String role) {
        if (!AuthService.ROLE_ADMIN.equals(role)) {
            throw new BusinessException(ErrorCode.FORBIDDEN.getCode(), "Admin access required");
        }
    }
}
