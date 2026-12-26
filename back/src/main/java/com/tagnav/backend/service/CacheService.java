package com.tagnav.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.Cursor;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.util.HashSet;
import java.util.Set;
import java.util.function.Supplier;

/**
 * Thin Redis cache wrapper with graceful degradation: if Redis is unavailable,
 * reads miss and writes are skipped so the application keeps serving from the database.
 */
@Service
public class CacheService {

    public static final String CATEGORY_CACHE_PREFIX = "tagnav:categories:";
    public static final String TAG_CACHE_PREFIX = "tagnav:tags:";

    private static final int DELETE_BATCH_SIZE = 100;
    private static final Logger log = LoggerFactory.getLogger(CacheService.class);

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public CacheService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public <T> T getOrLoad(String key, TypeReference<T> type, Duration ttl, Supplier<T> loader) {
        String json;
        try {
            json = redisTemplate.opsForValue().get(key);
        } catch (Exception e) {
            // Avoid a second connection timeout on the same request.
            log.warn("Redis read failed for key {}: {}", key, e.getMessage());
            return loader.get();
        }
        if (json != null) {
            try {
                T cached = objectMapper.readValue(json, type);
                if (cached != null) return cached;
            } catch (JsonProcessingException e) {
                log.warn("Replacing invalid cached data for key {}", key);
            }
        }

        T value = loader.get();
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(value), ttl);
        } catch (Exception e) {
            log.warn("Redis write failed for key {}: {}", key, e.getMessage());
        }
        return value;
    }

    private void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }

    public void evict(String key) {
        afterCommit(() -> {
            try {
                redisTemplate.delete(key);
            } catch (Exception e) {
                log.warn("Redis delete failed for key {}: {}", key, e.getMessage());
            }
        });
    }

    public void evictByPrefix(String prefix) {
        afterCommit(() -> deleteByPrefix(prefix));
    }

    private void deleteByPrefix(String prefix) {
        // Use SCAN instead of KEYS to avoid blocking Redis on large keyspaces.
        try (Cursor<String> cursor = redisTemplate.scan(
                ScanOptions.scanOptions().match(prefix + "*").count(DELETE_BATCH_SIZE).build())) {
            Set<String> keys = new HashSet<>();
            while (cursor.hasNext()) {
                keys.add(cursor.next());
                if (keys.size() == DELETE_BATCH_SIZE) {
                    redisTemplate.delete(keys);
                    keys = new HashSet<>();
                }
            }
            if (!keys.isEmpty()) {
                redisTemplate.delete(keys);
            }
        } catch (Exception e) {
            log.warn("Redis evict failed for prefix {}: {}", prefix, e.getMessage());
        }
    }
}
