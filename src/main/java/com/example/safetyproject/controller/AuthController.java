package com.example.safetyproject.controller;

import com.example.safetyproject.dto.auth.*;
import com.example.safetyproject.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    // Anyone can register — defaults to VIEWER if no role given
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    // Login with email + password (Step 1 — sends OTP)
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    // Verify OTP (Step 2 — completes login)
    @PostMapping("/verify-otp")
    public ResponseEntity<AuthResponse> verifyOtp(@RequestBody java.util.Map<String, String> request) {
        String email = request.get("email");
        String otp = request.get("otp");
        Boolean force = Boolean.parseBoolean(request.getOrDefault("forceLogin", "false"));
        return ResponseEntity.ok(authService.verifyOtp(email, otp, force));
    }

    // Resend OTP code
    @PostMapping("/resend-otp")
    public ResponseEntity<String> resendOtp(@RequestBody java.util.Map<String, String> request) {
        String email = request.get("email");
        authService.resendOtp(email);
        return ResponseEntity.ok("OTP resent successfully");
    }

    // Step 1 of forgot password — send email to get reset token
    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(authService.forgotPassword(request));
    }

    // Step 2 of forgot password — use token to set new password
    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return ResponseEntity.ok(authService.resetPassword(request));
    }

    // Logout — clear active session
    @PostMapping("/logout")
    public ResponseEntity<String> logout() {
        authService.logout();
        return ResponseEntity.ok("Logged out successfully");
    }

    // Session check — returns 200 if session is still valid, 401 if not (handled by JwtAuthFilter)
    @GetMapping("/session-check")
    public ResponseEntity<String> sessionCheck() {
        return ResponseEntity.ok("active");
    }
}
