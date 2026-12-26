package com.tagnav.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.entity.Tag;
import com.tagnav.backend.exception.BusinessException;
import com.tagnav.backend.mapper.TagMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.DigestUtils;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class TagService {

    private static final String ALL_TAGS_KEY = CacheService.TAG_CACHE_PREFIX + "all";
    private static final String CATEGORY_TAGS_KEY = CacheService.TAG_CACHE_PREFIX + "category:";
    private static final String SEARCH_TAGS_KEY = CacheService.TAG_CACHE_PREFIX + "search:";
    private static final Duration TAGS_TTL = Duration.ofMinutes(10);
    private static final Duration SEARCH_TTL = Duration.ofMinutes(2);
    private static final int MAX_KEYWORD_LENGTH = 100;
    private static final TypeReference<List<Tag>> TAG_LIST_TYPE = new TypeReference<>() {};

    private final TagMapper tagMapper;
    private final CategoryService categoryService;
    private final CacheService cacheService;

    public TagService(TagMapper tagMapper, CategoryService categoryService, CacheService cacheService) {
        this.tagMapper = tagMapper;
        this.categoryService = categoryService;
        this.cacheService = cacheService;
    }

    public List<Tag> getAllTags() {
        Optional<List<Tag>> cached = cacheService.get(ALL_TAGS_KEY, TAG_LIST_TYPE);
        if (cached.isPresent()) {
            return cached.get();
        }
        List<Tag> tags = tagMapper.findAll();
        cacheService.put(ALL_TAGS_KEY, tags, TAGS_TTL);
        return tags;
    }

    public List<Tag> getTagsByCategory(Long categoryId) {
        String key = CATEGORY_TAGS_KEY + categoryId;
        Optional<List<Tag>> cached = cacheService.get(key, TAG_LIST_TYPE);
        if (cached.isPresent()) {
            return cached.get();
        }
        List<Tag> tags = tagMapper.findByCategoryId(categoryId);
        cacheService.put(key, tags, TAGS_TTL);
        return tags;
    }

    public List<Tag> searchTags(String keyword, Long categoryId) {
        String normalizedKeyword = keyword.trim();
        if (normalizedKeyword.length() > MAX_KEYWORD_LENGTH) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(),
                    "Keyword must be at most " + MAX_KEYWORD_LENGTH + " characters");
        }
        String lowerCaseKeyword = normalizedKeyword.toLowerCase(Locale.ROOT);
        String keywordHash = DigestUtils.md5DigestAsHex(
                lowerCaseKeyword.getBytes(StandardCharsets.UTF_8));
        String normalizedCategory = categoryId == null ? "all" : categoryId.toString();
        String key = SEARCH_TAGS_KEY + normalizedCategory + ":" + keywordHash;
        Optional<List<Tag>> cached = cacheService.get(key, TAG_LIST_TYPE);
        if (cached.isPresent()) {
            return cached.get();
        }
        String escapedKeyword = normalizedKeyword
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        List<Tag> tags = tagMapper.search(escapedKeyword, categoryId);
        cacheService.put(key, tags, SEARCH_TTL);
        return tags;
    }

    public Tag getTagById(Long id) {
        Tag tag = tagMapper.findById(id);
        if (tag == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND.getCode(), "Tag not found");
        }
        return tag;
    }

    @Transactional
    public Tag createTag(Tag tag) {
        normalize(tag);
        validateCategory(tag.getCategoryId());
        Tag created = tagMapper.insert(tag);
        evictTagCaches();
        return created;
    }

    @Transactional
    public Tag updateTag(Long id, Tag tag) {
        normalize(tag);
        validateCategory(tag.getCategoryId());
        tag.setId(id);
        Tag updated = tagMapper.update(tag);
        if (updated == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND.getCode(), "Tag not found");
        }
        evictTagCaches();
        return updated;
    }

    @Transactional
    public void deleteTag(Long id) {
        if (tagMapper.delete(id) == 0) {
            throw new BusinessException(ErrorCode.NOT_FOUND.getCode(), "Tag not found");
        }
        evictTagCaches();
    }

    private void validateCategory(Long categoryId) {
        if (categoryId != null) {
            categoryService.getCategoryById(categoryId);
        }
    }

    private void normalize(Tag tag) {
        tag.setTitle(tag.getTitle().trim());
        tag.setUrl(tag.getUrl().trim());
    }

    private void evictTagCaches() {
        cacheService.evictByPrefix(CacheService.TAG_CACHE_PREFIX);
    }
}
