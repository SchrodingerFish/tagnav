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

    String findConflictingField(User user);

    String findPasswordHashForUpdate(Long id);

    User insert(User user);

    User updateProfile(User user);

    User updateRole(@Param("id") Long id, @Param("role") String role);

    List<User> findAll();

    List<User> findPage(@Param("cursor") Long cursor, @Param("username") String username,
                        @Param("limit") int limit);
}
