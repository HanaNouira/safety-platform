package com.example.safetyproject.repository;

import com.example.safetyproject.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Integer> {
    List<AuditLog> findByUserEmailOrderByPerformedAtDesc(String email);
    List<AuditLog> findByActionTypeOrderByPerformedAtDesc(String actionType);
    List<AuditLog> findByEntityTypeOrderByPerformedAtDesc(String entityType);
    List<AuditLog> findAllByOrderByPerformedAtDesc();
    List<AuditLog> findBySiteIdOrderByPerformedAtDesc(Integer siteId);
}
