package com.tagnav.backend.dto;

public record AuthResponse(String token, UserResponse user) {
}
