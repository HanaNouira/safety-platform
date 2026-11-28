package com.example.safetyproject.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Stores every action performed by users on the platform.
 * Only visible to SUPER_ADMIN.
 */
@Entity
@Table(name = "audit_log")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "log_id")
    private Integer logId;

    // Who performed the action
    @Column(name = "user_name", length = 100)
    private String userName;

    @Column(name = "user_email", length = 100)
    private String userEmail;

    @Column(name = "user_role", length = 50)
    private String userRole;

    // What action was performed: CREATE, UPDATE, DELETE, LOGIN
    @Column(name = "action_type", length = 50)
    private String actionType;

    // What entity was affected: Barrier, Checklist, Deviation, User
    @Column(name = "entity_type", length = 50)
    private String entityType;

    // Description of what happened
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @CreationTimestamp
    @Column(name = "performed_at", updatable = false)
    private LocalDateTime performedAt;

    // Site where the action was performed
    @Column(name = "site_id")
    private Integer siteId;
}
