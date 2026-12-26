package com.tagnav.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.entity.Category;
import com.tagnav.backend.exception.BusinessException;
import com.tagnav.backend.mapper.CategoryMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.List;
import java.util.Optional;

@Service
public class CategoryService {

    private static final String ALL_CATEGORIES_KEY = CacheService.CATEGORY_CACHE_PREFIX + "all";
    private static final Duration CATEGORIES_TTL = Duration.ofMinutes(30);
    private static final TypeReference<List<Category>> CATEGORY_LIST_TYPE = new TypeReference<>() {};

    private final CategoryMapper categoryMapper;
    private final CacheService cacheService;

    public CategoryService(CategoryMapper categoryMapper, CacheService cacheService) {
        this.categoryMapper = categoryMapper;
        this.cacheService = cacheService;
    }

    public List<Category> getAllCategories() {
        Optional<List<Category>> cached = cacheService.get(ALL_CATEGORIES_KEY, CATEGORY_LIST_TYPE);
        if (cached.isPresent()) {
            return cached.get();
        }
        List<Category> categories = categoryMapper.findAll();
        cacheService.put(ALL_CATEGORIES_KEY, categories, CATEGORIES_TTL);
        return categories;
    }

    public Category getCategoryById(Long id) {
        Category category = categoryMapper.findById(id);
        if (category == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND.getCode(), "Category not found");
        }
        return category;
    }

    @Transactional
    public Category createCategory(Category category) {
        category.setName(category.getName().trim());
        if (categoryMapper.countByName(category.getName(), null) > 0) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Category already exists");
        }
        if (category.getSortOrder() == null) {
            category.setSortOrder(0);
        }
        category.setIsSystem(false);
        Category created = categoryMapper.insert(category);
        evictCategoryCaches();
        return created;
    }

    @Transactional
    public Category updateCategory(Long id, Category category) {
        Category existing = getCategoryById(id);
        category.setId(id);
        category.setName(category.getName().trim());
        if (categoryMapper.countByName(category.getName(), id) > 0) {
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Category already exists");
        }
        if (category.getSortOrder() == null) {
            category.setSortOrder(existing.getSortOrder());
        }
        Category updated = categoryMapper.update(category);
        if (updated == null) {
            throw new BusinessException(ErrorCode.NOT_FOUND.getCode(), "Category not found");
        }
        evictCategoryCaches();
        return updated;
    }

    @Transactional
    public void deleteCategory(Long id) {
        if (categoryMapper.delete(id) == 0) {
            // A missing row and a protected system category both affect zero rows.
            getCategoryById(id);
            throw new BusinessException(ErrorCode.PARAM_ERROR.getCode(), "Cannot delete the default category");
        }
        evictCategoryCaches();
        // Deleting a category sets tags.category_id to NULL, so cached tag lists are stale as well.
        cacheService.evictByPrefix(CacheService.TAG_CACHE_PREFIX);
    }

    private void evictCategoryCaches() {
        cacheService.evict(ALL_CATEGORIES_KEY);
    }
}
