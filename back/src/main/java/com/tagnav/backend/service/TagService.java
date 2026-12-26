package com.tagnav.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.dto.TagPage;
import com.tagnav.backend.entity.Tag;
import com.tagnav.backend.exception.BusinessException;
import com.tagnav.backend.mapper.TagMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.DigestUtils;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

@Service
public class TagService {

    private static final String ALL_TAGS_KEY = "all";
    private static final String CATEGORY_TAGS_KEY = "category:";
    private static final String SEARCH_TAGS_KEY = "search:";
    private static final Duration TAGS_TTL = Duration.ofMinutes(10);
    private static final Duration SEARCH_TTL = Duration.ofMinutes(2);
    private static final int PAGE_SIZE = 24;
    private static final TypeReference<TagPage> PAGE_TYPE = new TypeReference<>() {};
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
        return cacheService.loadTags(ALL_TAGS_KEY, TAG_LIST_TYPE, TAGS_TTL, tagMapper::findAll);
    }

    public List<Tag> getTagsByCategory(Long categoryId) {
        String key = CATEGORY_TAGS_KEY + categoryId;
        return cacheService.loadTags(key, TAG_LIST_TYPE, TAGS_TTL, () -> tagMapper.findByCategoryId(categoryId));
    }

    public List<Tag> searchTags(String keyword, Long categoryId) {
        String normalized = normalizeKeyword(keyword);
        return cacheService.loadTags(SEARCH_TAGS_KEY + filterKey(categoryId, normalized), TAG_LIST_TYPE, SEARCH_TTL,
                () -> tagMapper.search(escapeKeyword(normalized), categoryId));
    }

    public TagPage getPage(Long categoryId, String keyword, String cursor) {
        String normalized = keyword == null || keyword.isBlank() ? null : normalizeKeyword(keyword);
        String escaped = normalized == null ? null : escapeKeyword(normalized);
        if (cursor == null) {
            return cacheService.loadTags("page:" + filterKey(categoryId, normalized), PAGE_TYPE,
                    normalized == null ? TAGS_TTL : SEARCH_TTL,
                    () -> readPage(categoryId, escaped, null, null));
        }
        int separator = cursor.indexOf('|');
        if (separator > 0 && cursor.length() <= 64) {
            try {
                LocalDateTime time = LocalDateTime.parse(cursor.substring(0, separator));
                long id = Long.parseLong(cursor.substring(separator + 1));
                if (id > 0 && time.getYear() >= 1 && time.getYear() <= 9999) {
                    return readPage(categoryId, escaped, time, id);
                }
            } catch (DateTimeParseException | NumberFormatException ignored) {
                // All malformed cursors use the same client error below.
            }
        }
        throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Invalid page cursor");
    }

    private TagPage readPage(Long categoryId, String keyword, LocalDateTime time, Long id) {
        List<Tag> rows = tagMapper.findPage(categoryId, keyword, time, id, PAGE_SIZE + 1);
        if (rows.size() <= PAGE_SIZE) return new TagPage(rows, null);
        Tag last = rows.get(PAGE_SIZE - 1);
        return new TagPage(rows.subList(0, PAGE_SIZE), last.getCreatedAt() + "|" + last.getId());
    }

    private String filterKey(Long categoryId, String keyword) {
        String scope = categoryId == null ? "all" : categoryId.toString();
        if (keyword == null) return scope;
        return scope + ":" + DigestUtils.md5DigestAsHex(keyword.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
    }

    private String normalizeKeyword(String keyword) {
        String normalized = keyword.trim();
        if (normalized.length() > MAX_KEYWORD_LENGTH) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(),
                    "Keyword must be at most " + MAX_KEYWORD_LENGTH + " characters");
        }
        return normalized;
    }

    private String escapeKeyword(String keyword) {
        return keyword
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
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
        cacheService.invalidateTags();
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
        cacheService.invalidateTags();
        return updated;
    }

    @Transactional
    public void deleteTag(Long id) {
        if (tagMapper.delete(id) == 0) {
            throw new BusinessException(ErrorCode.NOT_FOUND.getCode(), "Tag not found");
        }
        cacheService.invalidateTags();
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
}
