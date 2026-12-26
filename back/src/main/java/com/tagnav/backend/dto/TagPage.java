package com.tagnav.backend.dto;

import com.tagnav.backend.entity.Tag;

import java.util.List;

public record TagPage(List<Tag> items, String nextCursor) {}
