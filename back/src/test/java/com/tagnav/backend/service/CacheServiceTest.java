package com.tagnav.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionSynchronizationUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.transaction.support.TransactionSynchronization.STATUS_ROLLED_BACK;

@ExtendWith(MockitoExtension.class)
class CacheServiceTest {
    @Mock private StringRedisTemplate redis;
    @Mock private ValueOperations<String, String> values;
    private static final String VERSION = "tagnav:tags:version";
    private static final TypeReference<List<String>> TYPE = new TypeReference<>() {};
    private static final Duration TTL = Duration.ofMinutes(2);

    @Test
    void deletesOnlyAfterCommit() {
        TransactionSynchronizationManager.initSynchronization();
        try {
            new CacheService(redis, new ObjectMapper()).evict("categories");
            verifyNoInteractions(redis);
            TransactionSynchronizationUtils.triggerAfterCommit();
            verify(redis).delete("categories");
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void rollbackKeepsVersion() {
        TransactionSynchronizationManager.initSynchronization();
        try {
            new CacheService(redis, new ObjectMapper()).invalidateTags();
            TransactionSynchronizationUtils.triggerAfterCompletion(STATUS_ROLLED_BACK);
            verifyNoInteractions(redis);
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void onlyRotatesVersionAfterCommit() {
        when(redis.opsForValue()).thenReturn(values);
        TransactionSynchronizationManager.initSynchronization();
        try {
            new CacheService(redis, new ObjectMapper()).invalidateTags();
            verifyNoInteractions(redis);
            TransactionSynchronizationUtils.triggerAfterCommit();
            verify(values).set(eq(VERSION), any(String.class));
            verify(redis).opsForValue();
            verifyNoMoreInteractions(redis, values);
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void concurrentInitializationUsesWinningVersionAndCachesEmptyResults() {
        when(redis.opsForValue()).thenReturn(values);
        when(values.get(VERSION)).thenReturn(null, "winner");
        when(values.get("tagnav:tags:winner:all")).thenReturn("[]");
        var cache = new CacheService(redis, new ObjectMapper());
        assertEquals(List.of(), cache.loadTags("all", TYPE, TTL, () -> List.of("miss")));
        verify(values).setIfAbsent(eq(VERSION), any(String.class));
    }

    @Test
    void lateLoadWritesOnlyToTheOriginalVersion() {
        when(redis.opsForValue()).thenReturn(values);
        when(values.get(VERSION)).thenReturn("old");
        var cache = new CacheService(redis, new ObjectMapper());
        cache.loadTags("all", TYPE, TTL, () -> {
            cache.invalidateTags();
            return List.of();
        });
        verify(values).set("tagnav:tags:old:all", "[]", TTL);
    }

    @Test
    void redisFailureBypassesWrite() {
        when(redis.opsForValue()).thenReturn(values);
        when(values.get(VERSION)).thenThrow(new IllegalStateException("offline"));
        var cache = new CacheService(redis, new ObjectMapper());
        assertEquals(List.of("ok"), cache.loadTags("all", TYPE, TTL, () -> List.of("ok")));
        verify(values).get(VERSION);
        verifyNoMoreInteractions(values);
    }
}
