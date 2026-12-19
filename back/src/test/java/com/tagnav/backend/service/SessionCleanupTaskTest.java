package com.tagnav.backend.service;

import com.tagnav.backend.mapper.UserSessionMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SessionCleanupTaskTest {

    @Mock
    private UserSessionMapper sessionMapper;

    @InjectMocks
    private SessionCleanupTask cleanupTask;

    @Test
    void deletesSessionsExpiredBeforeNow() {
        when(sessionMapper.deleteExpired(org.mockito.ArgumentMatchers.any(LocalDateTime.class))).thenReturn(2);
        LocalDateTime before = LocalDateTime.now();

        cleanupTask.cleanupExpiredSessions();

        ArgumentCaptor<LocalDateTime> captor = ArgumentCaptor.forClass(LocalDateTime.class);
        verify(sessionMapper).deleteExpired(captor.capture());
        assertNotNull(captor.getValue());
        assertTrue(!captor.getValue().isBefore(before));
    }
}
