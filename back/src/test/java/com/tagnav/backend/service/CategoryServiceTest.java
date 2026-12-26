package com.tagnav.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.entity.Category;
import com.tagnav.backend.exception.BusinessException;
import com.tagnav.backend.mapper.CategoryMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryMapper categoryMapper;

    @Mock
    private CacheService cacheService;

    @InjectMocks
    private CategoryService categoryService;

    private Category category(Long id, String name, boolean isSystem) {
        Category category = new Category();
        category.setId(id);
        category.setName(name);
        category.setSortOrder(0);
        category.setIsSystem(isSystem);
        return category;
    }

    @Test
    void getAllCategoriesReturnsCachedCategories() {
        List<Category> cached = List.of(category(1L, "Default", true));
        when(cacheService.<List<Category>>get(anyString(), any(TypeReference.class)))
                .thenReturn(Optional.of(cached));

        List<Category> result = categoryService.getAllCategories();

        assertEquals(cached, result);
        verifyNoInteractions(categoryMapper);
    }

    @Test
    void getAllCategoriesFallsBackToDatabaseOnCacheMiss() {
        List<Category> fromDb = List.of(category(1L, "Default", true));
        when(cacheService.<List<Category>>get(anyString(), any(TypeReference.class)))
                .thenReturn(Optional.empty());
        when(categoryMapper.findAll()).thenReturn(fromDb);

        List<Category> result = categoryService.getAllCategories();

        assertEquals(fromDb, result);
        verify(cacheService).put(anyString(), eq(fromDb), any());
    }

    @Test
    void getCategoryByIdThrowsWhenMissing() {
        when(categoryMapper.findById(99L)).thenReturn(null);

        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.getCategoryById(99L));

        assertEquals(ErrorCode.NOT_FOUND.getCode(), exception.getCode());
    }

    @Test
    void deleteSystemCategoryIsRejected() {
        when(categoryMapper.findById(1L)).thenReturn(category(1L, "Default", true));

        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.deleteCategory(1L));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        verifyNoInteractions(cacheService);
    }

    @Test
    void deleteCategoryEvictsCategoryAndTagCaches() {
        when(categoryMapper.delete(2L)).thenReturn(1);

        categoryService.deleteCategory(2L);

        verify(categoryMapper).delete(2L);
        verify(cacheService).evict(CacheService.CATEGORY_CACHE_PREFIX + "all");
        verify(cacheService).evictByPrefix(CacheService.TAG_CACHE_PREFIX);
    }

    @Test
    void createDuplicateCategoryIsRejected() {
        Category input = category(null, "Tools", false);
        when(categoryMapper.countByName("Tools", null)).thenReturn(1);

        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.createCategory(input));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        verify(categoryMapper, never()).insert(any(Category.class));
    }

    @Test
    void updateCategoryWithDuplicateNameIsRejected() {
        when(categoryMapper.findById(2L)).thenReturn(category(2L, "Tools", false));
        when(categoryMapper.countByName("Design", 2L)).thenReturn(1);
        Category input = category(null, "Design", false);

        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.updateCategory(2L, input));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        verify(categoryMapper, never()).update(any(Category.class));
    }

    @Test
    void createCategoryForcesNonSystemFlagAndEvictsCache() {
        Category input = category(null, "  Reading  ", false);
        input.setIsSystem(true);
        Category saved = category(10L, "Reading", false);
        when(categoryMapper.insert(input)).thenReturn(saved);

        assertEquals(saved, categoryService.createCategory(input));

        ArgumentCaptor<Category> captor = ArgumentCaptor.forClass(Category.class);
        verify(categoryMapper).insert(captor.capture());
        assertEquals("Reading", captor.getValue().getName());
        assertFalse(captor.getValue().getIsSystem());
        verify(categoryMapper, never()).findById(any());
        verify(cacheService).evict(CacheService.CATEGORY_CACHE_PREFIX + "all");
    }

    @Test
    void deleteMissingCategoryIsRejected() {
        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.deleteCategory(99L));
        assertEquals(ErrorCode.NOT_FOUND.getCode(), exception.getCode());
        verifyNoInteractions(cacheService);
    }

    @Test
    void updateRejectsCategoryDeletedAfterLookup() {
        when(categoryMapper.findById(2L)).thenReturn(category(2L, "Tools", false));
        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.updateCategory(2L, category(null, "Other", false)));
        assertEquals(ErrorCode.NOT_FOUND.getCode(), exception.getCode());
        verifyNoInteractions(cacheService);
    }
}
