package com.tagnav.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.List;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionSynchronizationUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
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

    @Mock private Supplier<List<String>> loader;

    private List<String> load() {
        when(redis.opsForValue()).thenReturn(values);
        return new CacheService(redis, new ObjectMapper()).getOrLoad("list", new TypeReference<>() {}, TTL, loader);
    }

    @Test
    void cachedEmptyListSkipsDatabase() {
        when(values.get("list")).thenReturn("[]");
        assertEquals(List.of(), load());
        verifyNoInteractions(loader);
    }

    @Test
    void readFailureLoadsOnceWithoutAttemptingAWrite() {
        when(values.get("list")).thenThrow(new IllegalStateException("offline"));
        when(loader.get()).thenReturn(List.of("tag"));
        assertEquals(List.of("tag"), load());
        verify(loader).get();
        verify(values).get("list");
        verifyNoMoreInteractions(values);
    }

    @Test
    void invalidJsonIsReplacedWithFreshDataAndOriginalTtl() {
        when(values.get("list")).thenReturn("invalid");
        when(loader.get()).thenReturn(List.of());
        assertEquals(List.of(), load());
        verify(values).set("list", "[]", TTL);
    }

    @Test
    void writeFailureStillReturnsLoadedData() {
        when(loader.get()).thenReturn(List.of());
        doThrow(new IllegalStateException("offline")).when(values).set("list", "[]", TTL);
        assertEquals(List.of(), load());
        verify(loader).get();
    }

    @Test
    void databaseErrorsAreNotRetriedOrCached() {
        when(loader.get()).thenThrow(new IllegalStateException("database"));
        assertThrows(IllegalStateException.class, this::load);
        verify(loader).get();
        verify(values).get("list");
        verifyNoMoreInteractions(values);
    }

    @Test
    void rotatesCategoryVersionOnlyAfterCommit() {
        when(redis.opsForValue()).thenReturn(values);
        TransactionSynchronizationManager.initSynchronization();
        try {
            new CacheService(redis, new ObjectMapper()).invalidateCategories();
            verifyNoInteractions(redis);
            TransactionSynchronizationUtils.triggerAfterCommit();
            verify(values).set(eq("tagnav:categories:version"), any(String.class));
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void lateCategoryReadCannotOverwriteTheNewList() {
        when(redis.opsForValue()).thenReturn(values);
        String versionKey = "tagnav:categories:version";
        when(values.get(versionKey)).thenReturn("old", "new");
        var cache = new CacheService(redis, new ObjectMapper());
        cache.loadCategories(TYPE, TTL, () -> {
            cache.invalidateCategories();
            cache.loadCategories(TYPE, TTL, () -> List.of("new"));
            return List.of("old");
        });
        verify(values).set(eq(versionKey), any(String.class));
        verify(values).set("tagnav:categories:new:all", "[\"new\"]", TTL);
        verify(values).set("tagnav:categories:old:all", "[\"old\"]", TTL);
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
