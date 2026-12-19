package com.tagnav.backend.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tagnav.backend.common.ErrorCode;
import com.tagnav.backend.common.Result;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Component
public class ApiTokenFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final byte[] expectedToken;
    private final ObjectMapper objectMapper;

    public ApiTokenFilter(@Value("${app.auth.token:}") String token, ObjectMapper objectMapper) {
        if (!StringUtils.hasText(token)) {
            throw new IllegalStateException(
                    "app.auth.token must be configured (set APP_AUTH_TOKEN or app.auth.token)");
        }
        this.expectedToken = token.trim().getBytes(StandardCharsets.UTF_8);
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        boolean isApiRequest = path.equals("/api") || path.startsWith("/api/");
        return !isApiRequest || "OPTIONS".equalsIgnoreCase(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        String providedToken = null;
        if (header != null && header.startsWith(BEARER_PREFIX)) {
            providedToken = header.substring(BEARER_PREFIX.length()).trim();
        }

        if (providedToken == null || !MessageDigest.isEqual(
                expectedToken, providedToken.getBytes(StandardCharsets.UTF_8))) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write(objectMapper.writeValueAsString(
                    Result.error(ErrorCode.UNAUTHORIZED.getCode(), ErrorCode.UNAUTHORIZED.getMessage())));
            return;
        }

        filterChain.doFilter(request, response);
    }
}
