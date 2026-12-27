package com.tagnav.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tagnav.backend.config.SessionAuthFilter;
import com.tagnav.backend.dto.UserPage;
import com.tagnav.backend.dto.UserResponse;
import com.tagnav.backend.exception.GlobalExceptionHandler;
import com.tagnav.backend.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class AdminControllerTest {

    private static final UserResponse ADMIN = new UserResponse(1L, "alice", null, null, "ADMIN", null, null);
    private static final UserResponse MEMBER = new UserResponse(2L, "bob", null, null, "USER", null, null);

    @Mock
    private AuthService authService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        LocalValidatorFactoryBean validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
        mockMvc = MockMvcBuilders.standaloneSetup(new AdminController(authService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @Test
    void nonAdminIsForbidden() throws Exception {
        mockMvc.perform(get("/api/admin/users")
                        .requestAttr(SessionAuthFilter.ATTR_USER, MEMBER))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
    }

    @Test
    void adminListsUsers() throws Exception {
        when(authService.listUsers()).thenReturn(List.of(
                new UserResponse(1L, "alice", "alice@example.com", null, "ADMIN", null, null)));

        mockMvc.perform(get("/api/admin/users")
                        .requestAttr(SessionAuthFilter.ATTR_USER, ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].username").value("alice"));
    }

    @Test
    void pagedUsersRequireAdmin() throws Exception {
        mockMvc.perform(get("/api/admin/users/page").requestAttr(SessionAuthFilter.ATTR_USER, MEMBER))
                .andExpect(status().isForbidden());
        org.mockito.Mockito.verifyNoInteractions(authService);
    }

    @Test
    void pagedUsersBindBothFiltersAndReturnPublicFields() throws Exception {
        when(authService.listUsersPage(1L, "bob")).thenReturn(new UserPage(List.of(MEMBER), null));
        mockMvc.perform(get("/api/admin/users/page").param("cursor", "1").param("username", "bob")
                        .requestAttr(SessionAuthFilter.ATTR_USER, ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].username").value("bob"))
                .andExpect(jsonPath("$.data.items[0].passwordHash").doesNotExist());
    }

    @Test
    void malformedCursorIsRejected() throws Exception {
        mockMvc.perform(get("/api/admin/users/page").param("cursor", "oops")
                        .requestAttr(SessionAuthFilter.ATTR_USER, ADMIN))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminUpdatesUserRole() throws Exception {
        when(authService.updateRole(1L, 2L, "ADMIN"))
                .thenReturn(new UserResponse(2L, "bob", null, null, "ADMIN", null, null));

        mockMvc.perform(put("/api/admin/users/2/role")
                        .requestAttr(SessionAuthFilter.ATTR_USER, ADMIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new java.util.HashMap<>(java.util.Map.of("role", "ADMIN")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("ADMIN"));
    }
}
