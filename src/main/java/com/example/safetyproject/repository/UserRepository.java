package com.example.safetyproject.repository;

import com.example.safetyproject.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Integer> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    List<User> findByRoleRoleId(Integer roleId);
    List<User> findByRoleRoleName(String roleName);
    Optional<User> findByResetToken(String resetToken);
    List<User> findByStatus(String status);
}
