package com.tagnav.backend.mapper;

import com.tagnav.backend.entity.UserSession;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDateTime;

@Mapper
public interface UserSessionMapper {
    void insert(UserSession session);

    void deleteByTokenHash(String tokenHash);

    void deleteByUserIdExcept(@Param("userId") Long userId, @Param("excludeTokenHash") String excludeTokenHash);

    void deleteExpired(@Param("now") LocalDateTime now);
}
