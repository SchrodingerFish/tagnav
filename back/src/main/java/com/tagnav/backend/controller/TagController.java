package com.tagnav.backend.controller;

import com.tagnav.backend.common.Result;
import com.tagnav.backend.dto.TagPage;
import com.tagnav.backend.entity.Tag;
import com.tagnav.backend.service.TagService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tags")
public class TagController {

    private final TagService tagService;

    public TagController(TagService tagService) {
        this.tagService = tagService;
    }

    @GetMapping
    public Result<List<Tag>> getAllTags(@RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String keyword) {
        if (keyword != null && !keyword.isBlank()) {
            return Result.success(tagService.searchTags(keyword, categoryId));
        }
        if (categoryId != null) {
            return Result.success(tagService.getTagsByCategory(categoryId));
        }
        return Result.success(tagService.getAllTags());
    }

    @GetMapping("/page")
    public Result<TagPage> getPage(@RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String keyword, @RequestParam(required = false) String cursor) {
        return Result.success(tagService.getPage(categoryId, keyword, cursor));
    }

    @GetMapping("/{id}")
    public Result<Tag> getTagById(@PathVariable Long id) {
        return Result.success(tagService.getTagById(id));
    }

    @PostMapping
    public Result<Tag> createTag(@Valid @RequestBody Tag tag) {
        return Result.success(tagService.createTag(tag));
    }

    @PutMapping("/{id}")
    public Result<Tag> updateTag(@PathVariable Long id, @Valid @RequestBody Tag tag) {
        return Result.success(tagService.updateTag(id, tag));
    }

    @DeleteMapping("/{id}")
    public Result<Void> deleteTag(@PathVariable Long id) {
        tagService.deleteTag(id);
        return Result.success();
    }
}
