package com.tagnav.backend.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.common.Result;
import com.tagnav.backend.entity.User;
import com.tagnav.backend.service.AuthService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
public class SessionAuthFilter extends OncePerRequestFilter {

    public static final String ATTR_USER_ID = "currentUserId";
    public static final String ATTR_USER_ROLE = "currentUserRole";
    public static final String ATTR_TOKEN = "currentToken";

    private static final String BEARER_PREFIX = "Bearer ";
    private static final String LOGIN_PATH = "/api/auth/login";
    private static final String REGISTER_PATH = "/api/auth/register";

    private final AuthService authService;
    private final ObjectMapper objectMapper;

    public SessionAuthFilter(AuthService authService, ObjectMapper objectMapper) {
        this.authService = authService;
        this.objectMapper = objectMapper;
    }

    public static String extractBearerToken(String header) {
        if (header == null || !header.startsWith(BEARER_PREFIX)) {
            return null;
        }
        return header.substring(BEARER_PREFIX.length()).trim();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        boolean isApiRequest = path.equals("/api") || path.startsWith("/api/");
        if (!isApiRequest) {
            return true;
        }
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        return LOGIN_PATH.equals(path) || REGISTER_PATH.equals(path);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String rawToken = extractBearerToken(request.getHeader(HttpHeaders.AUTHORIZATION));
        User user = authService.authenticate(rawToken);
        if (user == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write(objectMapper.writeValueAsString(
                    Result.error(ErrorCode.UNAUTHORIZED.getCode(), ErrorCode.UNAUTHORIZED.getMessage())));
            return;
        }
        request.setAttribute(ATTR_USER_ID, user.getId());
        request.setAttribute(ATTR_USER_ROLE, user.getRole());
        request.setAttribute(ATTR_TOKEN, rawToken);
        filterChain.doFilter(request, response);
    }
}
