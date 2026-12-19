package com.tagnav.backend.mapper;

import com.tagnav.backend.entity.UserSession;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDateTime;

@Mapper
public interface UserSessionMapper {
    void insert(UserSession session);

    Long findUserIdByTokenHash(@Param("tokenHash") String tokenHash, @Param("now") LocalDateTime now);

    void deleteByTokenHash(String tokenHash);

    void deleteByUserIdExcept(@Param("userId") Long userId, @Param("excludeTokenHash") String excludeTokenHash);

    void deleteExpired(@Param("now") LocalDateTime now);
}
