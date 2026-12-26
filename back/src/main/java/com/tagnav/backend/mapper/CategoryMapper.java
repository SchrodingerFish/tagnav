package com.tagnav.backend.mapper;

import com.tagnav.backend.entity.Category;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface CategoryMapper {
    List<Category> findAll();

    Category findById(Long id);

    Category insert(Category category);

    Category update(Category category);

    int delete(Long id);
}
