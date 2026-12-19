package com.tagnav.backend.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tagnav.backend.controller.TagController;
import com.tagnav.backend.service.TagService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ApiTokenFilterTest {

    @Mock
    private TagService tagService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new TagController(tagService))
                .addFilters(new ApiTokenFilter("secret-token", new ObjectMapper()))
                .build();
    }

    @Test
    void rejectsMissingToken() throws Exception {
        mockMvc.perform(get("/api/tags"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401))
                .andExpect(jsonPath("$.message").value("Unauthorized"));
    }

    @Test
    void rejectsWrongToken() throws Exception {
        mockMvc.perform(get("/api/tags").header("Authorization", "Bearer wrong-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));
    }

    @Test
    void allowsValidBearerToken() throws Exception {
        when(tagService.getAllTags()).thenReturn(List.of());

        mockMvc.perform(get("/api/tags").header("Authorization", "Bearer secret-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void skipsFilterForNonApiAndPreflightRequests() {
        ApiTokenFilter filter = new ApiTokenFilter("secret-token", new ObjectMapper());

        assertTrue(filter.shouldNotFilter(new MockHttpServletRequest("OPTIONS", "/api/tags")));
        assertTrue(filter.shouldNotFilter(new MockHttpServletRequest("GET", "/actuator/health")));
        assertFalse(filter.shouldNotFilter(new MockHttpServletRequest("GET", "/api/tags")));
        assertFalse(filter.shouldNotFilter(new MockHttpServletRequest("POST", "/api")));
    }

    @Test
    void requiresConfiguredToken() {
        assertThrows(IllegalStateException.class, () -> new ApiTokenFilter("  ", new ObjectMapper()));
    }
}
