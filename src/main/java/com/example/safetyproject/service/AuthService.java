package com.example.safetyproject.service;

import com.example.safetyproject.dto.auth.*;
import com.example.safetyproject.entity.Role;
import com.example.safetyproject.entity.User;
import com.example.safetyproject.exception.ResourceNotFoundException;
import com.example.safetyproject.repository.RoleRepository;
import com.example.safetyproject.repository.SiteRepository;
import com.example.safetyproject.repository.UserRepository;
import com.example.safetyproject.security.JwtUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final SiteRepository siteRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtils jwtUtils;
    private final AuditLogService auditLogService;
    private final EmailService emailService;
    private final NotificationService notificationService;

    /**
     * Register a new user.
     * If no role is provided, defaults to VIEWER.
     */
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already in use: " + request.getEmail());
        }

        // Default role is VIEWER if not specified
        String roleName = (request.getRoleName() != null && !request.getRoleName().isBlank())
                ? request.getRoleName() : "VIEWER";

        // SUPER_ADMIN cannot be created via registration
        if ("SUPER_ADMIN".equalsIgnoreCase(roleName)) {
            throw new RuntimeException("SUPER_ADMIN role cannot be assigned via registration.");
        }

        Role role = roleRepository.findByRoleName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Role not found: '" + roleName + "'. Use ADMIN, RESPONSIBLE or VIEWER"));

        // Resolve site
        com.example.safetyproject.entity.Site site = null;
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
                .status("PENDING") // Requires admin approval
                .build();

        userRepository.save(user);

        // Log the registration request
        auditLogService.log(request.getName(), request.getEmail(), roleName,
                "REGISTER", "User", "New account registration request — awaiting admin approval");

        // Notify all admins and super admins by email
        userRepository.findAll().stream()
                .filter(u -> u.getRole() != null &&
                        (u.getRole().getRoleName().equals("ADMIN") ||
                         u.getRole().getRoleName().equals("SUPER_ADMIN")))
                .forEach(admin -> emailService.sendNewRegistrationNotification(
                        admin.getEmail(), admin.getName(),
                        request.getName(), request.getEmail()
                ));

        // Real-time notification to admins
        notificationService.notifyNewRegistration(request.getName(), request.getEmail(),
                site != null ? site.getSiteId() : null);

        // Do NOT issue a JWT for PENDING users — they must wait for admin approval
        return new AuthResponse(null, user.getName(), user.getEmail(), role.getRoleName());
    }

    private static final int MAX_FAILED_ATTEMPTS = 3;

    /**
     * Login with email and password.
     * Locks account after 3 failed attempts.
     */
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Block login if account is locked
        if (Boolean.TRUE.equals(user.getLocked())) {
            throw new RuntimeException("Your account has been locked after multiple failed login attempts. Please contact an administrator to unlock it.");
        }

        // Block login if account is pending approval
        if ("PENDING".equals(user.getStatus())) {
            throw new RuntimeException("Your account is pending admin approval. Please wait.");
        }

        // Check if user already has an active session (unless force=true in request)
        if (user.getActiveSessionToken() != null && !Boolean.TRUE.equals(request.getForceLogin())) {
            throw new RuntimeException("ACTIVE_SESSION:You are already connected on another device. Click 'Continue' to disconnect the other session and login here.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );
        } catch (Exception e) {
            // Increment failed attempts
            int attempts = (user.getFailedLoginAttempts() != null ? user.getFailedLoginAttempts() : 0) + 1;
            user.setFailedLoginAttempts(attempts);

            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLocked(true);
                userRepository.save(user);

                // Notify admins
                auditLogService.log(user.getName(), user.getEmail(),
                        user.getRole() != null ? user.getRole().getRoleName() : "UNKNOWN",
                        "ACCOUNT_LOCKED", "User",
                        "Account locked after " + attempts + " failed login attempts");

                // Real-time notification
                notificationService.notifyAccountLocked(user.getName(), user.getEmail(),
                        user.getSite() != null ? user.getSite().getSiteId() : null);

                throw new RuntimeException("Your account has been locked after " + attempts + " failed attempts. Please contact an administrator.");
            }

            userRepository.save(user);
            int remaining = MAX_FAILED_ATTEMPTS - attempts;
            throw new RuntimeException("Invalid password. " + remaining + " attempt(s) remaining before account lock.");
        }

        // Login successful — reset failed attempts, generate OTP
        user.setFailedLoginAttempts(0);

        // If force login, immediately invalidate the old session
        if (Boolean.TRUE.equals(request.getForceLogin())) {
            user.setActiveSessionToken(null);
        }

        // Generate 6-digit OTP
        String otp = String.format("%06d", new java.util.Random().nextInt(999999));
        user.setOtpCode(otp);
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        userRepository.save(user);

        // Send OTP by email
        emailService.sendOtpEmail(user.getEmail(), user.getName(), otp);
        log.info("OTP sent to {} for 2FA verification", user.getEmail());

        // Return a special response indicating OTP is required (no token yet)
        return new AuthResponse(null, user.getName(), user.getEmail(), user.getRole().getRoleName(),
                user.getSite() != null ? user.getSite().getSiteId() : null,
                user.getSite() != null ? user.getSite().getName() : null);
    }

    /**
     * Resend OTP code to user's email.
     */
    public void resendOtp(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Generate new OTP
        String otp = String.format("%06d", new java.util.Random().nextInt(999999));
        user.setOtpCode(otp);
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        userRepository.save(user);

        // Send OTP by email
        emailService.sendOtpEmail(user.getEmail(), user.getName(), otp);
        log.info("OTP resent to {} for 2FA verification", user.getEmail());
    }

    /**
     * Verify OTP code and complete login.
     */
    public AuthResponse verifyOtp(String email, String otpCode, Boolean forceLogin) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Check OTP
        if (user.getOtpCode() == null || user.getOtpExpiry() == null) {
            throw new RuntimeException("No OTP pending. Please login again.");
        }
        if (LocalDateTime.now().isAfter(user.getOtpExpiry())) {
            throw new RuntimeException("OTP expired. Please login again.");
        }
        if (!otpCode.equals(user.getOtpCode())) {
            throw new RuntimeException("Invalid verification code.");
        }

        // OTP valid — clear it and complete login
        user.setOtpCode(null);
        user.setOtpExpiry(null);
        String sessionToken = UUID.randomUUID().toString();
        user.setActiveSessionToken(sessionToken);
        userRepository.save(user);

        // Log the login event
        auditLogService.log(
                user.getName(),
                user.getEmail(),
                user.getRole() != null ? user.getRole().getRoleName() : "UNKNOWN",
                "LOGIN",
                "Session",
                "User logged in to the platform"
        );

        String token = jwtUtils.generateToken(user.getEmail());
        Integer siteId = user.getSite() != null ? user.getSite().getSiteId() : null;
        String siteName = user.getSite() != null ? user.getSite().getName() : null;
        return new AuthResponse(token, user.getName(), user.getEmail(), user.getRole().getRoleName(), siteId, siteName);
    }

    /**
     * Forgot password — generates a reset token valid for 30 minutes.
     * In production, this token would be sent by email.
     * For now, it is returned directly in the response for testing.
     */
    public String forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No account found with email: " + request.getEmail()));

        // Generate a unique reset token
        String resetToken = UUID.randomUUID().toString();
        user.setResetToken(resetToken);
        user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(30));
        userRepository.save(user);

        // Send reset token by email to the user
        emailService.sendPasswordResetEmail(user.getEmail(), user.getName(), resetToken);
        log.info("Password reset token sent to {}", request.getEmail());

        // Notify ADMIN of the same site that a user requested password reset
        Integer userSiteId = user.getSite() != null ? user.getSite().getSiteId() : null;
        log.info("[forgot-password] Looking for ADMINs to notify. User site: {}", userSiteId);
        userRepository.findAll().stream()
                .filter(u -> u.getRole() != null &&
                        u.getRole().getRoleName().equalsIgnoreCase("ADMIN"))
                .filter(u -> {
                    if (userSiteId == null) return true;
                    return u.getSite() != null && userSiteId.equals(u.getSite().getSiteId());
                })
                .forEach(admin -> {
                    log.info("[forgot-password] Notifying admin: {}", admin.getEmail());
                    emailService.sendPasswordResetNotification(
                        admin.getEmail(), admin.getName(),
                        user.getName(), user.getEmail()
                    );
                });

        // Audit log
        auditLogService.log(user.getName(), user.getEmail(),
                user.getRole() != null ? user.getRole().getRoleName() : "UNKNOWN",
                "PASSWORD_RESET", "User",
                "Password reset requested");

        return "A password reset link has been sent to your email address.";
    }

    /**
     * Logout — clear active session token.
     */
    public void logout() {
        try {
            String email = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
            userRepository.findByEmail(email).ifPresent(user -> {
                user.setActiveSessionToken(null);
                userRepository.save(user);
            });
        } catch (Exception ignored) {}
    }

    /**
     * Reset password using the token received from forgotPassword.
     */
    public String resetPassword(ResetPasswordRequest request) {
        User user = userRepository.findByResetToken(request.getToken())
                .orElseThrow(() -> new RuntimeException("Invalid or expired reset token"));

        // Check token expiry
        if (user.getResetTokenExpiry() == null ||
                LocalDateTime.now().isAfter(user.getResetTokenExpiry())) {
            throw new RuntimeException("Reset token has expired. Please request a new one.");
        }

        // Set new password
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);

        return "Password reset successfully. You can now login with your new password.";
    }
}
