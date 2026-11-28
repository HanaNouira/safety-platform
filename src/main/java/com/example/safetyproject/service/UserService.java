package com.example.safetyproject.service;

import com.example.safetyproject.dto.user.UserRequest;
import com.example.safetyproject.dto.user.UserResponse;
import com.example.safetyproject.entity.Role;
import com.example.safetyproject.entity.Site;
import com.example.safetyproject.entity.User;
import com.example.safetyproject.exception.ResourceNotFoundException;
import com.example.safetyproject.repository.RoleRepository;
import com.example.safetyproject.repository.SiteRepository;
import com.example.safetyproject.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final SiteRepository siteRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final EmailService emailService;
    private final NotificationService notificationService;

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

    public List<UserResponse> getAll() {
        return userRepository.findAll().stream().map(this::toResponse).toList();
    }

    /**
     * Get users filtered by site. SUPER_ADMIN sees all.
     * ADMIN sees only users from their own site.
     */
    public List<UserResponse> getAllBySite(Integer siteId) {
        if (siteId == null) {
            return userRepository.findAll().stream().map(this::toResponse).toList();
        }
        return userRepository.findAll().stream()
                .filter(u -> u.getSite() != null && siteId.equals(u.getSite().getSiteId()))
                .map(this::toResponse).toList();
    }

    public UserResponse getById(Integer id) {
        return toResponse(findOrThrow(id));
    }

    public List<UserResponse> getByRole(String roleName) {
        return userRepository.findByRoleRoleName(roleName).stream().map(this::toResponse).toList();
    }

    public List<UserResponse> getPending() {
        return userRepository.findByStatus("PENDING").stream().map(this::toResponse).toList();
    }

    /**
     * Get pending users filtered by site.
     */
    public List<UserResponse> getPendingBySite(Integer siteId) {
        if (siteId == null) {
            return userRepository.findByStatus("PENDING").stream().map(this::toResponse).toList();
        }
        return userRepository.findByStatus("PENDING").stream()
                .filter(u -> u.getSite() != null && siteId.equals(u.getSite().getSiteId()))
                .map(this::toResponse).toList();
    }

    public UserResponse create(UserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already in use: " + request.getEmail());
        }

        // SUPER_ADMIN cannot be created
        if ("SUPER_ADMIN".equalsIgnoreCase(request.getRoleName())) {
            throw new RuntimeException("SUPER_ADMIN role cannot be assigned.");
        }

        Role role = roleRepository.findByRoleName(request.getRoleName())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Role not found: '" + request.getRoleName() + "'"));

        Site site = null;
        if (request.getSiteId() != null) {
            site = siteRepository.findById(request.getSiteId())
                    .orElseThrow(() -> new ResourceNotFoundException("Site not found: " + request.getSiteId()));
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .site(site)
                .status("ACTIVE") // Created by admin — active immediately
                .build();

        UserResponse result = toResponse(userRepository.save(user));
        logAction("CREATE", "User", "Created user: " + request.getName() + " (" + request.getEmail() + ") with role: " + request.getRoleName());
        return result;
    }

    public UserResponse update(Integer id, UserRequest request) {
        User user = findOrThrow(id);

        Role role = roleRepository.findByRoleName(request.getRoleName())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + request.getRoleName()));

        user.setName(request.getName());
        user.setEmail(request.getEmail());
        if (request.getPassword() != null && !request.getPassword().isBlank()
                && !request.getPassword().equals("KEEP_CURRENT")) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        user.setRole(role);

        // Update site assignment
        if (request.getSiteId() != null) {
            Site site = siteRepository.findById(request.getSiteId())
                    .orElseThrow(() -> new ResourceNotFoundException("Site not found: " + request.getSiteId()));
            user.setSite(site);
        }

        UserResponse result = toResponse(userRepository.save(user));
        logAction("UPDATE", "User", "Updated user: " + request.getName() + " (" + request.getEmail() + ")");
        return result;
    }

    public void delete(Integer id) {
        User u = findOrThrow(id);
        String name = u.getName();
        userRepository.delete(u);
        logAction("DELETE", "User", "Deleted user: " + name);
    }

    public UserResponse approveUser(Integer id) {
        User user = findOrThrow(id);
        user.setStatus("ACTIVE");
        UserResponse result = toResponse(userRepository.save(user));
        logAction("UPDATE", "User", "Approved account for: " + user.getName() + " (" + user.getEmail() + ")");
        // Send welcome email to the approved user
        emailService.sendWelcomeEmail(user.getEmail(), user.getName());
        // Real-time notification
        Integer siteId = user.getSite() != null ? user.getSite().getSiteId() : null;
        notificationService.notifyAccountApproved(user.getName(), siteId);
        return result;
    }

    public void rejectUser(Integer id) {
        User user = findOrThrow(id);
        String name = user.getName();
        String email = user.getEmail();
        userRepository.delete(user);
        logAction("DELETE", "User", "Rejected account request for: " + name);
        // Send rejection email
        emailService.sendRejectionEmail(email, name);
    }

    public UserResponse unlockUser(Integer id) {
        User user = findOrThrow(id);
        user.setLocked(false);
        user.setFailedLoginAttempts(0);
        UserResponse result = toResponse(userRepository.save(user));
        logAction("UPDATE", "User", "Unlocked account for: " + user.getName() + " (" + user.getEmail() + ")");
        return result;
    }

    public UserResponse changeRole(Integer userId, String newRoleName) {
        // SUPER_ADMIN cannot be assigned
        if ("SUPER_ADMIN".equalsIgnoreCase(newRoleName)) {
            throw new RuntimeException("SUPER_ADMIN role cannot be assigned.");
        }
        User user = findOrThrow(userId);
        Role role = roleRepository.findByRoleName(newRoleName)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Role not found: '" + newRoleName + "'"));
        String oldRole = user.getRole() != null ? user.getRole().getRoleName() : "NONE";
        user.setRole(role);
        UserResponse result = toResponse(userRepository.save(user));
        logAction("UPDATE", "User", "Changed role of " + user.getName() + " from " + oldRole + " to " + newRoleName);
        return result;
    }

    private User findOrThrow(Integer id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
    }

    private UserResponse toResponse(User u) {
        UserResponse r = new UserResponse();
        r.setUserId(u.getUserId());
        r.setName(u.getName());
        r.setEmail(u.getEmail());
        r.setRoleName(u.getRole() != null ? u.getRole().getRoleName() : null);
        r.setStatus(u.getStatus());
        r.setLocked(Boolean.TRUE.equals(u.getLocked()));
        r.setSiteId(u.getSite() != null ? u.getSite().getSiteId() : null);
        r.setSiteName(u.getSite() != null ? u.getSite().getName() : null);
        return r;
    }
}
