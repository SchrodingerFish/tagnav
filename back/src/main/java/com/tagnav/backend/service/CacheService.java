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
import java.util.UUID;
import java.util.function.Supplier;

/**
 * Thin Redis cache wrapper with graceful degradation: if Redis is unavailable,
 * reads miss and writes are skipped so the application keeps serving from the database.
 */
@Service
public class CacheService {

    private static final String CATEGORY_CACHE_PREFIX = "tagnav:categories:";
    private static final String TAG_CACHE_PREFIX = "tagnav:tags:";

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

    public <T> T loadCategories(TypeReference<T> type, Duration ttl, Supplier<T> loader) {
        return loadVersioned(CATEGORY_CACHE_PREFIX, "all", type, ttl, loader);
    }

    public <T> T loadTags(String suffix, TypeReference<T> type, Duration ttl, Supplier<T> loader) {
        return loadVersioned(TAG_CACHE_PREFIX, suffix, type, ttl, loader);
    }

    private <T> T loadVersioned(String prefix, String suffix, TypeReference<T> type, Duration ttl, Supplier<T> loader) {
        String versionKey = prefix + "version";
        String key;
        try {
            var values = redisTemplate.opsForValue();
            String version = values.get(versionKey);
            if (version == null) {
                // A missing version can also mean eviction. Never reuse an old namespace.
                String fresh = UUID.randomUUID().toString();
                version = Boolean.TRUE.equals(values.setIfAbsent(versionKey, fresh))
                        ? fresh : values.get(versionKey);
            }
            key = version == null ? null : prefix + version + ":" + suffix;
        } catch (Exception e) {
            log.warn("Redis version read failed for {}: {}", versionKey, e.getMessage());
            return loader.get();
        }
        // Keep the original version even if a concurrent write committed during the load.
        return key == null ? loader.get() : getOrLoad(key, type, ttl, loader);
    }

    public void invalidateCategories() {
        invalidate(CATEGORY_CACHE_PREFIX);
    }

    public void invalidateTags() {
        invalidate(TAG_CACHE_PREFIX);
    }

    private void invalidate(String prefix) {
        String versionKey = prefix + "version";
        afterCommit(() -> {
            try {
                redisTemplate.opsForValue().set(versionKey, UUID.randomUUID().toString());
            } catch (Exception e) {
                log.warn("Redis invalidation failed for {}: {}", versionKey, e.getMessage());
            }
        });
    }
}
