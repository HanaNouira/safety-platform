package com.example.safetyproject.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Real-time notification service using WebSocket (STOMP).
 * Sends notifications to:
 * - /topic/notifications/{siteId} → all users of a site
 * - /topic/notifications/admin → all admins
 * - /topic/notifications/all → everyone
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Notify admins of a new account registration request.
     * Sends to site-specific admin channel + super admin channel.
     */
    public void notifyNewRegistration(String userName, String userEmail, Integer siteId) {
        Map<String, Object> payload = Map.of(
            "type", "NEW_REGISTRATION",
            "title", "New Account Request",
            "message", userName + " (" + userEmail + ") has requested access",
            "icon", "👤",
            "siteId", siteId != null ? siteId : 0,
            "timestamp", LocalDateTime.now().toString()
        );
        // Send to admin channel (ADMIN filters by siteId on frontend)
        messagingTemplate.convertAndSend("/topic/notifications/admin", payload);
        // Send to super admin channel
        messagingTemplate.convertAndSend("/topic/notifications/superadmin", payload);
        log.info("[ws] Sent NEW_REGISTRATION notification for {} (site {})", userEmail, siteId);
    }

    /**
     * Notify that an account was approved.
     */
    public void notifyAccountApproved(String userName, Integer siteId) {
        Map<String, Object> payload = Map.of(
            "type", "ACCOUNT_APPROVED",
            "title", "Account Approved",
            "message", userName + " has been approved and can now access the platform",
            "icon", "✅",
            "siteId", siteId != null ? siteId : 0,
            "timestamp", LocalDateTime.now().toString()
        );
        messagingTemplate.convertAndSend("/topic/notifications/admin", payload);
        messagingTemplate.convertAndSend("/topic/notifications/superadmin", payload);
        log.info("[ws] Sent ACCOUNT_APPROVED notification for {} (site {})", userName, siteId);
    }

    /**
     * Notify admins when an account is locked.
     */
    public void notifyAccountLocked(String userName, String userEmail, Integer siteId) {
        Map<String, Object> payload = Map.of(
            "type", "ACCOUNT_LOCKED",
            "title", "Account Locked",
            "message", userName + " (" + userEmail + ") has been locked after failed login attempts",
            "icon", "🔒",
            "siteId", siteId != null ? siteId : 0,
            "timestamp", LocalDateTime.now().toString()
        );
        messagingTemplate.convertAndSend("/topic/notifications/admin", payload);
        messagingTemplate.convertAndSend("/topic/notifications/superadmin", payload);
        log.info("[ws] Sent ACCOUNT_LOCKED notification for {} (site {})", userEmail, siteId);
    }
}
