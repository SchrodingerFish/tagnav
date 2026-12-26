package com.tagnav.backend.mapper;

import com.tagnav.backend.entity.Tag;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface TagMapper {
    List<Tag> findAll();

    List<Tag> findByCategoryId(Long categoryId);

    List<Tag> search(@Param("keyword") String keyword, @Param("categoryId") Long categoryId);

    Tag findById(Long id);

    Tag insert(Tag tag);

    Tag update(Tag tag);

    int delete(Long id);
}
