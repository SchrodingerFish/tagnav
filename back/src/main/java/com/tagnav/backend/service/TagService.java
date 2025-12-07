package com.tagnav.backend.service;

import com.tagnav.backend.entity.Tag;
import com.tagnav.backend.mapper.TagMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TagService {

    @Autowired
    private TagMapper tagMapper;

    public List<Tag> getAllTags() {
        return tagMapper.findAll();
    }

    public List<Tag> getTagsByCategory(Long categoryId) {
        return tagMapper.findByCategoryId(categoryId);
    }

    public List<Tag> searchTags(String keyword) {
        return tagMapper.search(keyword);
    }

    public Tag getTagById(Long id) {
        return tagMapper.findById(id);
    }

    @Transactional
    public Tag createTag(Tag tag) {
        tagMapper.insert(tag);
        return tag;
    }

    @Transactional
    public Tag updateTag(Long id, Tag tag) {
        tag.setId(id);
        tagMapper.update(tag);
        return tagMapper.findById(id);
    }

    @Transactional
    public void deleteTag(Long id) {
        tagMapper.delete(id);
    }
}
