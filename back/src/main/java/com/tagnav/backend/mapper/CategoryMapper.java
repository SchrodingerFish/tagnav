package com.tagnav.backend.mapper;

import com.tagnav.backend.entity.Category;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface CategoryMapper {
    List<Category> findAll();

    Category findById(Long id);

    int countByName(@Param("name") String name, @Param("excludeId") Long excludeId);

    Category insert(Category category);

    Category update(Category category);

    int delete(Long id);
}
