package com.tagnav.backend.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tagnav.backend.controller.TagController;
import com.tagnav.backend.entity.User;
import com.tagnav.backend.service.AuthService;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class SessionAuthFilterTest {

    @Mock
    private AuthService authService;

    @Mock
    private TagService tagService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new TagController(tagService))
                .addFilters(new SessionAuthFilter(authService, new ObjectMapper()))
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
    void rejectsInvalidToken() throws Exception {
        when(authService.authenticate("bad-token")).thenReturn(null);

        mockMvc.perform(get("/api/tags").header("Authorization", "Bearer bad-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));
    }

    @Test
    void allowsValidTokenAndExposesUserAttributes() throws Exception {
        User user = new User();
        user.setId(7L);
        user.setUsername("alice");
        user.setRole("USER");
        when(authService.authenticate("valid-token")).thenReturn(user);
        when(tagService.getAllTags()).thenReturn(List.of());

        mockMvc.perform(get("/api/tags").header("Authorization", "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(request -> {
                    assertEquals(7L, request.getRequest().getAttribute(SessionAuthFilter.ATTR_USER_ID));
                    assertEquals("USER", request.getRequest().getAttribute(SessionAuthFilter.ATTR_USER_ROLE));
                    assertEquals("valid-token", request.getRequest().getAttribute(SessionAuthFilter.ATTR_TOKEN));
                });
    }

    @Test
    void skipsFilterForPublicAuthEndpointsAndPreflight() {
        SessionAuthFilter filter = new SessionAuthFilter(authService, new ObjectMapper());

        assertTrue(filter.shouldNotFilter(new MockHttpServletRequest("POST", "/api/auth/login")));
        assertTrue(filter.shouldNotFilter(new MockHttpServletRequest("POST", "/api/auth/register")));
        assertTrue(filter.shouldNotFilter(new MockHttpServletRequest("OPTIONS", "/api/tags")));
        assertTrue(filter.shouldNotFilter(new MockHttpServletRequest("GET", "/actuator/health")));
        assertFalse(filter.shouldNotFilter(new MockHttpServletRequest("GET", "/api/auth/me")));
        assertFalse(filter.shouldNotFilter(new MockHttpServletRequest("GET", "/api/tags")));
        assertFalse(filter.shouldNotFilter(new MockHttpServletRequest("GET", "/api/admin/users")));
    }
}
