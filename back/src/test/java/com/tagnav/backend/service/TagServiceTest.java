package com.tagnav.backend.service;

import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.dto.TagPage;
import com.tagnav.backend.entity.Tag;
import com.tagnav.backend.exception.BusinessException;
import com.tagnav.backend.mapper.TagMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Supplier;
import java.util.stream.LongStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TagServiceTest {

    @Mock
    private TagMapper tagMapper;

    @Mock
    private CategoryService categoryService;

    @Mock
    private CacheService cacheService;

    @InjectMocks
    private TagService tagService;

    private Tag tag(Long id, String title) {
        Tag tag = new Tag();
        tag.setId(id);
        tag.setTitle(title);
        tag.setUrl("https://example.com");
        return tag;
    }

    @Test
    void firstPageCachesOnlyVisibleRowsAndUsesTheLastVisibleIdForTies() {
        var time = LocalDateTime.parse("2026-01-01T12:34:56.123456");
        var rows = LongStream.rangeClosed(1, 25).mapToObj(i -> {
            Tag row = tag(26 - i, "React");
            row.setCreatedAt(time);
            return row;
        }).toList();
        when(cacheService.<TagPage>loadTags(eq("page:all"), any(), eq(Duration.ofMinutes(10)), any()))
                .thenAnswer(call -> call.<Supplier<TagPage>>getArgument(3).get());
        when(tagMapper.findPage(null, null, null, null, 25)).thenReturn(rows);
        TagPage first = tagService.getPage(null, " ", null);
        assertEquals(rows.subList(0, 24), first.items());
        assertEquals(time + "|2", first.nextCursor());
        when(tagMapper.findPage(null, null, time, 2L, 25)).thenReturn(rows.subList(24, 25));
        assertEquals(new TagPage(rows.subList(24, 25), null), tagService.getPage(null, null, first.nextCursor()));
    }

    @Test
    void filteredContinuationSkipsRedisAndPreservesLiteralWildcards() {
        var time = LocalDateTime.parse("2026-01-01T12:34");
        assertEquals(new TagPage(List.of(), null), tagService.getPage(7L, " 100% ", time + "|42"));
        verify(tagMapper).findPage(7L, "100\\%", time, 42L, 25);
        verifyNoInteractions(cacheService);
    }

    @Test
    void invalidPageParametersNeverReachStorage() {
        for (String cursor : List.of("", "bad|42", "2026-01-01T00:00|0", "2026-01-01T00:00|x", "x".repeat(65))) {
            var error = assertThrows(BusinessException.class, () -> tagService.getPage(null, null, cursor));
            assertEquals(ErrorCode.PARAM_ERROR.getCode(), error.getCode());
        }
        assertThrows(BusinessException.class, () -> tagService.getPage(null, "x".repeat(101), null));
        verifyNoInteractions(cacheService, tagMapper);
    }

    @Test
    void getAllTagsReturnsCachedTags() {
        List<Tag> cached = List.of(tag(1L, "React"));
        when(cacheService.<List<Tag>>loadTags(eq("all"),
                any(), eq(Duration.ofMinutes(10)), any())).thenReturn(cached);

        List<Tag> result = tagService.getAllTags();

        assertEquals(cached, result);
        verifyNoInteractions(tagMapper);
    }

    @Test
    void categoryCacheUsesTheSelectedCategory() {
        when(cacheService.<List<Tag>>loadTags(eq("category:2"),
                any(), eq(Duration.ofMinutes(10)), any()))
                .thenAnswer(call -> call.<Supplier<List<Tag>>>getArgument(3).get());
        List<Tag> expected = List.of(tag(1L, "React"));
        when(tagMapper.findByCategoryId(2L)).thenReturn(expected);
        assertEquals(expected, tagService.getTagsByCategory(2L));
    }

    @Test
    void searchTagsPassesKeywordAndCategoryToMapper() {
        List<Tag> expected = List.of(tag(1L, "React"));
        when(cacheService.<List<Tag>>loadTags(anyString(), any(), eq(Duration.ofMinutes(2)), any()))
                .thenAnswer(call -> call.<Supplier<List<Tag>>>getArgument(3).get());
        when(tagMapper.search("react", 2L)).thenReturn(expected);

        List<Tag> result = tagService.searchTags("  react  ", 2L);

        assertEquals(expected, result);
        verify(tagMapper).search("react", 2L);
    }

    @Test
    void searchTagsEscapesLikeWildcards() {
        when(cacheService.<List<Tag>>loadTags(anyString(), any(), eq(Duration.ofMinutes(2)), any()))
                .thenAnswer(call -> call.<Supplier<List<Tag>>>getArgument(3).get());
        when(tagMapper.search("100\\%\\_off\\\\path", 1L)).thenReturn(List.of());

        tagService.searchTags("100%_off\\path", 1L);

        verify(tagMapper).search("100\\%\\_off\\\\path", 1L);
    }

    @Test
    void searchTagsRejectsOverlongKeyword() {
        String keyword = "a".repeat(101);

        BusinessException exception = assertThrows(BusinessException.class,
                () -> tagService.searchTags(keyword, null));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        verifyNoInteractions(tagMapper);
        verifyNoInteractions(cacheService);
    }

    @Test
    void createTagWithUnknownCategoryIsRejected() {
        Tag input = tag(null, "New");
        input.setCategoryId(99L);
        when(categoryService.getCategoryById(99L))
                .thenThrow(new BusinessException(ErrorCode.NOT_FOUND.getCode(), "Category not found"));

        BusinessException exception = assertThrows(BusinessException.class,
                () -> tagService.createTag(input));

        assertEquals(ErrorCode.NOT_FOUND.getCode(), exception.getCode());
        verify(tagMapper, never()).insert(any(Tag.class));
    }

    @Test
    void createTagEvictsTagCache() {
        Tag input = tag(null, "New");
        Tag saved = tag(5L, "New");
        when(tagMapper.insert(input)).thenReturn(saved);

        assertEquals(saved, tagService.createTag(input));

        verify(tagMapper, never()).findById(any());
        verify(cacheService).invalidateTags();
    }

    @Test
    void createTagTrimsTitleAndUrl() {
        Tag input = tag(null, "  Trimmed  ");
        input.setUrl("  https://example.com  ");
        when(tagMapper.insert(input)).thenReturn(tag(7L, "Trimmed"));

        tagService.createTag(input);

        assertEquals("Trimmed", input.getTitle());
        assertEquals("https://example.com", input.getUrl());
    }

    @Test
    void updateReturnsDatabaseRowWithoutExtraReads() {
        Tag input = tag(null, "Changed");
        Tag saved = tag(42L, "Changed");
        when(tagMapper.update(input)).thenReturn(saved);

        assertEquals(saved, tagService.updateTag(42L, input));
        assertEquals(42L, input.getId());
        verify(tagMapper, never()).findById(any());
        verify(cacheService).invalidateTags();
    }

    @Test
    void updateMissingTagIsRejected() {
        BusinessException exception = assertThrows(BusinessException.class,
                () -> tagService.updateTag(42L, tag(null, "Changed")));

        assertEquals(ErrorCode.NOT_FOUND.getCode(), exception.getCode());
        verifyNoInteractions(cacheService);
    }

    @Test
    void deleteTagSkipsPreflightRead() {
        when(tagMapper.delete(42L)).thenReturn(1);
        tagService.deleteTag(42L);
        verify(tagMapper, never()).findById(any());
        verify(cacheService).invalidateTags();
    }

    @Test
    void deleteMissingTagIsRejected() {
        BusinessException exception = assertThrows(BusinessException.class,
                () -> tagService.deleteTag(42L));

        assertEquals(ErrorCode.NOT_FOUND.getCode(), exception.getCode());
        verify(tagMapper).delete(42L);
        verifyNoInteractions(cacheService);
    }
}
