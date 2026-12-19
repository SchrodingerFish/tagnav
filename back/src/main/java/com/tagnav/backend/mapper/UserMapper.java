package com.tagnav.backend.mapper;

import com.tagnav.backend.entity.User;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface UserMapper {
    int countAdmins();

    int acquireRegistrationLock();

    User findById(Long id);

    User findByUsername(String username);

    User findBySessionTokenHash(@Param("tokenHash") String tokenHash, @Param("now") java.time.LocalDateTime now);

    int countByUsername(@Param("username") String username, @Param("excludeId") Long excludeId);

    int countByEmail(@Param("email") String email, @Param("excludeId") Long excludeId);

    int countByPhone(@Param("phone") String phone, @Param("excludeId") Long excludeId);

    void insert(User user);

    void update(User user);

    void updateRole(@Param("id") Long id, @Param("role") String role);

    List<User> findAll();
}
