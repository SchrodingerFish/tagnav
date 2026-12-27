package com.tagnav.backend.controller;

import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.common.Result;
import com.tagnav.backend.config.SessionAuthFilter;
import com.tagnav.backend.dto.UpdateRoleRequest;
import com.tagnav.backend.dto.UserPage;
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
            @RequestAttribute(SessionAuthFilter.ATTR_USER) UserResponse user) {
        requireAdmin(user.role());
        return Result.success(authService.listUsers());
    }

    @GetMapping("/page")
    public Result<UserPage> listUsersPage(
            @RequestAttribute(SessionAuthFilter.ATTR_USER) UserResponse user,
            @RequestParam(required = false) Long cursor,
            @RequestParam(required = false) String username) {
        requireAdmin(user.role());
        return Result.success(authService.listUsersPage(cursor, username));
    }

    @PutMapping("/{id}/role")
    public Result<UserResponse> updateRole(
            @RequestAttribute(SessionAuthFilter.ATTR_USER) UserResponse user,
            @PathVariable Long id,
            @Valid @RequestBody UpdateRoleRequest request) {
        requireAdmin(user.role());
        return Result.success(authService.updateRole(user.id(), id, request.role()));
    }

    private void requireAdmin(String role) {
        if (!AuthService.ROLE_ADMIN.equals(role)) {
            throw new BusinessException(ErrorCode.FORBIDDEN.getCode(), "Admin access required");
        }
    }
}
