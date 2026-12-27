package com.tagnav.backend.dto;

import java.util.List;

public record UserPage(List<UserResponse> items, String nextCursor) {}
