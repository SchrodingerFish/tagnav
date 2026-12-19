package com.tagnav.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Username is required")
        @Pattern(
                regexp = "^[a-zA-Z0-9_]{3,30}$",
                message = "Username must be 3-30 characters using letters, numbers or underscore")
        String username,

        @Email(message = "Invalid email address")
        @Size(max = 255, message = "Email must be at most 255 characters")
        String email,

        @Pattern(regexp = "^$|^(?=.*[0-9])\\+?[0-9\\-\\s]{5,19}$", message = "Invalid phone number")
        String phone,

        @Size(max = 72, message = "Password must be at most 72 characters")
        String currentPassword,

        @Size(min = 8, max = 72, message = "Password must be 8-72 characters")
        String newPassword
) {
}
