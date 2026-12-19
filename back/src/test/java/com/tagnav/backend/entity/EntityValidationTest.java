package com.tagnav.backend.entity;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class EntityValidationTest {

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void setUp() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void tearDown() {
        factory.close();
    }

    @Test
    void validTagHasNoViolations() {
        Tag tag = new Tag();
        tag.setTitle("React");
        tag.setUrl("https://react.dev");
        tag.setIcon("⚛️");
        tag.setDescription("UI library");

        Set<ConstraintViolation<Tag>> violations = validator.validate(tag);

        assertTrue(violations.isEmpty());
    }

    @Test
    void tagWithBlankTitleAndNonHttpUrlIsRejected() {
        Tag tag = new Tag();
        tag.setTitle(" ");
        tag.setUrl("javascript:alert(1)");

        Set<ConstraintViolation<Tag>> violations = validator.validate(tag);

        assertFalse(violations.isEmpty());
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("title")));
        assertTrue(violations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("url")));
    }

    @Test
    void tagWithOverlongTitleIsRejected() {
        Tag tag = new Tag();
        tag.setTitle("a".repeat(256));
        tag.setUrl("https://example.com");

        Set<ConstraintViolation<Tag>> violations = validator.validate(tag);

        assertEquals(1, violations.size());
        assertEquals("title", violations.iterator().next().getPropertyPath().toString());
    }

    @Test
    void categoryWithBlankNameIsRejected() {
        Category category = new Category();
        category.setName("");

        Set<ConstraintViolation<Category>> violations = validator.validate(category);

        assertEquals(1, violations.size());
        assertEquals("name", violations.iterator().next().getPropertyPath().toString());
    }
}
