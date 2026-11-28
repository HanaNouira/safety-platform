package com.example.safetyproject.controller;

import com.example.safetyproject.entity.AuditLog;
import com.example.safetyproject.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN') or hasAuthority('ROLE_ADMIN')")
public class AuditLogController {

    private final AuditLogService auditLogService;

    @GetMapping
    public ResponseEntity<List<AuditLog>> getAll(@RequestParam(required = false) Integer siteId) {
        if (siteId != null) {
            return ResponseEntity.ok(auditLogService.getBySite(siteId));
        }
        return ResponseEntity.ok(auditLogService.getAll());
    }

    @GetMapping("/user/{email}")
    public ResponseEntity<List<AuditLog>> getByUser(@PathVariable String email) {
        return ResponseEntity.ok(auditLogService.getByUser(email));
    }

    @GetMapping("/action/{actionType}")
    public ResponseEntity<List<AuditLog>> getByAction(@PathVariable String actionType) {
        return ResponseEntity.ok(auditLogService.getByAction(actionType));
    }

    @GetMapping("/entity/{entityType}")
    public ResponseEntity<List<AuditLog>> getByEntity(@PathVariable String entityType) {
        return ResponseEntity.ok(auditLogService.getByEntity(entityType));
    }
}
