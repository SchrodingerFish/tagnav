package com.tagnav.backend.controller;

import com.tagnav.backend.entity.Tag;
import com.tagnav.backend.service.TagService;
import com.tagnav.backend.common.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tags")
public class TagController {

    @Autowired
    private TagService tagService;

    @GetMapping
    public Result<List<Tag>> getAllTags(@RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String keyword) {
        if (keyword != null && !keyword.isEmpty()) {
            return Result.success(tagService.searchTags(keyword));
        }
        if (categoryId != null) {
            return Result.success(tagService.getTagsByCategory(categoryId));
        }
        return Result.success(tagService.getAllTags());
    }

    @GetMapping("/{id}")
    public Result<Tag> getTagById(@PathVariable Long id) {
        return Result.success(tagService.getTagById(id));
    }

    @PostMapping
    public Result<Tag> createTag(@RequestBody Tag tag) {
        return Result.success(tagService.createTag(tag));
    }

    @PutMapping("/{id}")
    public Result<Tag> updateTag(@PathVariable Long id, @RequestBody Tag tag) {
        return Result.success(tagService.updateTag(id, tag));
    }

    @DeleteMapping("/{id}")
    public Result<Void> deleteTag(@PathVariable Long id) {
        tagService.deleteTag(id);
        return Result.success();
    }
}
