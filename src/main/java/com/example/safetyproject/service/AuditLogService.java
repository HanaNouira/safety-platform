package com.example.safetyproject.service;

import com.example.safetyproject.entity.AuditLog;
import com.example.safetyproject.entity.User;
import com.example.safetyproject.repository.AuditLogRepository;
import com.example.safetyproject.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    /**
     * Record an action in the audit log.
     * Automatically captures the site of the user performing the action.
     */
    public void log(String userName, String userEmail, String userRole,
                    String actionType, String entityType, String description) {
        // Resolve siteId from the user's email
        Integer siteId = null;
        try {
            userRepository.findByEmail(userEmail).ifPresent(u -> {});
            siteId = userRepository.findByEmail(userEmail)
                    .map(u -> u.getSite() != null ? u.getSite().getSiteId() : null)
                    .orElse(null);
        } catch (Exception ignored) {}

        AuditLog log = AuditLog.builder()
                .userName(userName)
                .userEmail(userEmail)
                .userRole(userRole)
                .actionType(actionType)
                .entityType(entityType)
                .description(description)
                .siteId(siteId)
                .build();
        auditLogRepository.save(log);
    }

    public List<AuditLog> getAll() {
        return auditLogRepository.findAllByOrderByPerformedAtDesc();
    }

    public List<AuditLog> getBySite(Integer siteId) {
        if (siteId == null) {
            return auditLogRepository.findAllByOrderByPerformedAtDesc();
        }
        return auditLogRepository.findBySiteIdOrderByPerformedAtDesc(siteId);
    }

    public List<AuditLog> getByUser(String email) {
        return auditLogRepository.findByUserEmailOrderByPerformedAtDesc(email);
    }

    public List<AuditLog> getByAction(String actionType) {
        return auditLogRepository.findByActionTypeOrderByPerformedAtDesc(actionType);
    }

    public List<AuditLog> getByEntity(String entityType) {
        return auditLogRepository.findByEntityTypeOrderByPerformedAtDesc(entityType);
    }
}
