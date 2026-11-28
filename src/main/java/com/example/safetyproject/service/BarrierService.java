package com.example.safetyproject.service;

import com.example.safetyproject.dto.barrier.BarrierRequest;
import com.example.safetyproject.dto.barrier.BarrierResponse;
import com.example.safetyproject.entity.Barrier;
import com.example.safetyproject.entity.Site;
import com.example.safetyproject.entity.User;
import com.example.safetyproject.exception.ResourceNotFoundException;
import com.example.safetyproject.repository.BarrierRepository;
import com.example.safetyproject.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BarrierService {

    private final BarrierRepository barrierRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    /**
     * Get current authenticated user
     */
    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email).orElse(null);
    }

    /**
     * Get site ID for filtering. SUPER_ADMIN sees all (returns null).
     * Other roles see only their site.
     */
    private Integer getCurrentSiteId() {
        User user = getCurrentUser();
        if (user == null) return null;
        if ("SUPER_ADMIN".equals(user.getRole() != null ? user.getRole().getRoleName() : "")) {
            return null; // SUPER_ADMIN sees all
        }
        return user.getSite() != null ? user.getSite().getSiteId() : null;
    }

    public List<BarrierResponse> getAll() {
        Integer siteId = getCurrentSiteId();
        if (siteId != null) {
            // Get barriers for this site + barriers without any site (legacy)
            List<Barrier> barriers = barrierRepository.findBySiteSiteId(siteId);
            if (barriers.isEmpty()) {
                // Fallback: if no barriers found for site, return all (handles migration)
                return barrierRepository.findAll().stream().map(this::toResponse).toList();
            }
            return barriers.stream().map(this::toResponse).toList();
        }
        return barrierRepository.findAll().stream().map(this::toResponse).toList();
    }

    /**
     * Get barriers for a specific site (used by SUPER_ADMIN or cross-site viewing).
     * All users can view any site's barriers (read-only enforced on write operations).
     */
    public List<BarrierResponse> getAllBySite(Integer siteId) {
        if (siteId != null) {
            return barrierRepository.findBySiteSiteId(siteId).stream().map(this::toResponse).toList();
        }
        return barrierRepository.findAll().stream().map(this::toResponse).toList();
    }

    public List<BarrierResponse> getByType(String type) {
        Integer siteId = getCurrentSiteId();
        if (siteId != null) {
            return barrierRepository.findByTypeAndSiteSiteId(type, siteId).stream().map(this::toResponse).toList();
        }
        return barrierRepository.findByType(type).stream().map(this::toResponse).toList();
    }

    public BarrierResponse getById(Integer id) {
        Barrier barrier = findOrThrow(id);
        // Allow read access to any barrier (cross-site viewing)
        // Write operations (update/delete) still check site ownership
        return toResponse(barrier);
    }

    public BarrierResponse create(BarrierRequest request) {
        User currentUser = getCurrentUser();
        Site site = currentUser != null ? currentUser.getSite() : null;

        Barrier barrier = Barrier.builder()
                .name(request.getName())
                .type(request.getType())
                .status(request.getStatus())
                .riskPercentage(request.getRiskPercentage())
                .colorCode(request.getColorCode())
                .site(site)
                .build();
        BarrierResponse result = toResponse(barrierRepository.save(barrier));
        logAction("CREATE", "Barrier", "Created barrier: " + request.getName());
        return result;
    }

    public BarrierResponse update(Integer id, BarrierRequest request) {
        Barrier barrier = findOrThrow(id);
        // Security check
        Integer siteId = getCurrentSiteId();
        if (siteId != null && barrier.getSite() != null && !siteId.equals(barrier.getSite().getSiteId())) {
            throw new RuntimeException("Access denied: barrier belongs to another site");
        }
        barrier.setName(request.getName());
        barrier.setType(request.getType());
        barrier.setStatus(request.getStatus());
        barrier.setRiskPercentage(request.getRiskPercentage());
        barrier.setColorCode(request.getColorCode());
        BarrierResponse result = toResponse(barrierRepository.save(barrier));
        logAction("UPDATE", "Barrier", "Updated barrier: " + request.getName());
        return result;
    }

    public void delete(Integer id) {
        Barrier barrier = findOrThrow(id);
        // Security check
        Integer siteId = getCurrentSiteId();
        if (siteId != null && barrier.getSite() != null && !siteId.equals(barrier.getSite().getSiteId())) {
            throw new RuntimeException("Access denied: barrier belongs to another site");
        }
        String name = barrier.getName();
        barrierRepository.delete(barrier);
        logAction("DELETE", "Barrier", "Deleted barrier: " + name);
    }

    private void logAction(String actionType, String entityType, String description) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            userRepository.findByEmail(email).ifPresent(u ->
                auditLogService.log(u.getName(), u.getEmail(),
                        u.getRole() != null ? u.getRole().getRoleName() : "UNKNOWN",
                        actionType, entityType, description)
            );
        } catch (Exception ignored) {}
    }

    private Barrier findOrThrow(Integer id) {
        return barrierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Barrier not found: " + id));
    }

    private BarrierResponse toResponse(Barrier b) {
        BarrierResponse r = new BarrierResponse();
        r.setBarrierId(b.getBarrierId());
        r.setName(b.getName());
        r.setType(b.getType());
        r.setStatus(b.getStatus());
        r.setRiskPercentage(b.getRiskPercentage());
        r.setColorCode(b.getColorCode());
        return r;
    }
}
