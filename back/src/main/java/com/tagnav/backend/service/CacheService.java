package com.tagnav.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

/**
 * Thin Redis cache wrapper with graceful degradation: if Redis is unavailable,
 * reads miss and writes are skipped so the application keeps serving from the database.
 */
@Service
public class CacheService {

    public static final String CATEGORY_CACHE_PREFIX = "tagnav:categories:";
    public static final String TAG_CACHE_PREFIX = "tagnav:tags:";

    private static final String TAG_VERSION = TAG_CACHE_PREFIX + "version";
    private static final Logger log = LoggerFactory.getLogger(CacheService.class);

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public CacheService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public <T> Optional<T> get(String key, TypeReference<T> type) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            if (json == null) {
                return Optional.empty();
            }
            return Optional.ofNullable(objectMapper.readValue(json, type));
        } catch (Exception e) {
            log.warn("Redis read failed for key {}: {}", key, e.getMessage());
            return Optional.empty();
        }
    }

    public void put(String key, Object value, Duration ttl) {
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(value), ttl);
        } catch (Exception e) {
            log.warn("Redis write failed for key {}: {}", key, e.getMessage());
        }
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

    public <T> T loadTags(String suffix, TypeReference<T> type, Duration ttl, Supplier<T> loader) {
        String key;
        String json;
        try {
            var values = redisTemplate.opsForValue();
            String version = values.get(TAG_VERSION);
            if (version == null) {
                // A missing version can also mean eviction. Never reuse an old namespace.
                String fresh = UUID.randomUUID().toString();
                version = Boolean.TRUE.equals(values.setIfAbsent(TAG_VERSION, fresh))
                        ? fresh : values.get(TAG_VERSION);
            }
            key = version == null ? null : TAG_CACHE_PREFIX + version + ":" + suffix;
            json = key == null ? null : values.get(key);
        } catch (Exception e) {
            log.warn("Redis tag read failed: {}", e.getMessage());
            return loader.get();
        }
        if (json != null) {
            try {
                T cached = objectMapper.readValue(json, type);
                if (cached != null) return cached;
            } catch (JsonProcessingException e) {
                log.warn("Replacing invalid tag cache entry {}", key);
            }
        }
        // Keep the original version even if a concurrent write committed during the load.
        T result = loader.get();
        if (key != null) put(key, result, ttl);
        return result;
    }

    public void invalidateTags() {
        afterCommit(() -> {
            try {
                redisTemplate.opsForValue().set(TAG_VERSION, UUID.randomUUID().toString());
            } catch (Exception e) {
                log.warn("Redis tag invalidation failed: {}", e.getMessage());
            }
        });
    }
}
