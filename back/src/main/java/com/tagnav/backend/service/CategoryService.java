package com.tagnav.backend.service;

import com.tagnav.backend.entity.Category;
import com.tagnav.backend.mapper.CategoryMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    @Autowired
    private CategoryMapper categoryMapper;

    public List<Category> getAllCategories() {
        return categoryMapper.findAll();
    }

    public Category getCategoryById(Long id) {
        return categoryMapper.findById(id);
    }

    @Transactional
    public Category createCategory(Category category) {
        categoryMapper.insert(category);
        return category;
    }

    @Transactional
    public Category updateCategory(Long id, Category category) {
        category.setId(id);
        categoryMapper.update(category);
        return categoryMapper.findById(id);
    }

    @Transactional
    public void deleteCategory(Long id) {
        if (id == 1L) {
            throw new IllegalArgumentException("Cannot delete the default category");
        }
        categoryMapper.delete(id);
    }
}
