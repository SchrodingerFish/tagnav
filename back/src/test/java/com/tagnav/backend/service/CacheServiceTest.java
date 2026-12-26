package com.tagnav.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.Cursor;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionSynchronizationUtils;

import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.transaction.support.TransactionSynchronization.STATUS_ROLLED_BACK;

@ExtendWith(MockitoExtension.class)
class CacheServiceTest {
    @Mock private StringRedisTemplate redis;
    @Mock private Cursor<String> cursor;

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
    void rollbackSkipsScan() {
        TransactionSynchronizationManager.initSynchronization();
        try {
            new CacheService(redis, new ObjectMapper()).evictByPrefix("tags:");
            TransactionSynchronizationUtils.triggerAfterCompletion(STATUS_ROLLED_BACK);
            verifyNoInteractions(redis);
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void deletesFullBatchAndRemainderWithoutTransaction() {
        List<String> keys = IntStream.range(0, 103).mapToObj(i -> "tags:" + i).toList();
        var iterator = keys.iterator();
        when(redis.scan(any(ScanOptions.class))).thenReturn(cursor);
        when(cursor.hasNext()).thenAnswer(call -> iterator.hasNext());
        when(cursor.next()).thenAnswer(call -> iterator.next());

        new CacheService(redis, new ObjectMapper()).evictByPrefix("tags:");

        verify(redis).delete(Set.copyOf(keys.subList(0, 100)));
        verify(redis).delete(Set.copyOf(keys.subList(100, 103)));
        verify(cursor).close();
    }
}
