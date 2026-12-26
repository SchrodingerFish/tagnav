package com.tagnav.backend.service;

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
import org.springframework.dao.DuplicateKeyException;

import java.time.Duration;
import java.util.List;
import java.util.function.Supplier;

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
        when(cacheService.<List<Category>>getOrLoad(eq(CacheService.CATEGORY_CACHE_PREFIX + "all"),
                any(), eq(Duration.ofMinutes(30)), any())).thenReturn(cached);

        List<Category> result = categoryService.getAllCategories();

        assertEquals(cached, result);
        verifyNoInteractions(categoryMapper);
    }

    @Test
    void getAllCategoriesFallsBackToDatabaseOnCacheMiss() {
        List<Category> fromDb = List.of(category(1L, "Default", true));
        when(cacheService.<List<Category>>getOrLoad(anyString(), any(), eq(Duration.ofMinutes(30)), any()))
                .thenAnswer(call -> call.<Supplier<List<Category>>>getArgument(3).get());
        when(categoryMapper.findAll()).thenReturn(fromDb);

        List<Category> result = categoryService.getAllCategories();

        assertEquals(fromDb, result);
        verify(categoryMapper).findAll();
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
        when(categoryMapper.insert(input)).thenThrow(new DuplicateKeyException("duplicate"));

        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.createCategory(input));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        assertEquals("Category already exists", exception.getMessage());
        verifyNoInteractions(cacheService);
    }

    @Test
    void updateCategoryWithDuplicateNameIsRejected() {
        Category input = category(null, "Design", false);
        when(categoryMapper.update(input)).thenThrow(new DuplicateKeyException("duplicate"));

        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.updateCategory(2L, input));

        assertEquals(ErrorCode.PARAM_ERROR.getCode(), exception.getCode());
        assertEquals("Category already exists", exception.getMessage());
        verifyNoInteractions(cacheService);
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
    void updateReturnsPersistedCategoryWithoutReadingItFirst() {
        Category input = category(null, "  Tools  ", false);
        input.setSortOrder(null);
        Category saved = category(2L, "Tools", true);
        saved.setSortOrder(7);
        when(categoryMapper.update(input)).thenReturn(saved);

        assertEquals(saved, categoryService.updateCategory(2L, input));
        assertEquals(2L, input.getId());
        assertEquals("Tools", input.getName());
        verify(categoryMapper, never()).findById(any());
        verify(cacheService).evict(CacheService.CATEGORY_CACHE_PREFIX + "all");
    }

    @Test
    void updateRejectsMissingCategory() {
        BusinessException exception = assertThrows(BusinessException.class,
                () -> categoryService.updateCategory(2L, category(null, "Other", false)));
        assertEquals(ErrorCode.NOT_FOUND.getCode(), exception.getCode());
        verifyNoInteractions(cacheService);
    }
}
