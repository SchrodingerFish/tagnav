package com.tagnav.backend.service;

import com.tagnav.backend.mapper.UserSessionMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class SessionCleanupTask {

    private static final Logger log = LoggerFactory.getLogger(SessionCleanupTask.class);

    private final UserSessionMapper sessionMapper;

    public SessionCleanupTask(UserSessionMapper sessionMapper) {
        this.sessionMapper = sessionMapper;
    }

    @Scheduled(fixedDelayString = "${app.auth.session-cleanup-interval-ms:3600000}")
    public void cleanupExpiredSessions() {
        int removed = sessionMapper.deleteExpired(LocalDateTime.now());
        if (removed > 0) {
            log.info("Removed {} expired sessions", removed);
        }
    }
}
