package com.example.safetyproject.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    /**
     * Send email to admin/superadmin when a new user requests an account.
     */
    @Async
    public void sendNewRegistrationNotification(String adminEmail, String adminName,
                                                 String newUserName, String newUserEmail) {
        try {
            log.info("Sending registration notification to: {}", adminEmail);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(adminEmail);
            helper.setSubject("🔔 APO — New Account Request");

            String html = """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f1628; color: #e8eaf6; padding: 32px; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <img src='cid:logoImage' alt="Amilcar" style="height: 80px; margin-bottom: 8px;" />
                        <p style="color: #8892b0; margin: 4px 0;">Industrial Risk Management System</p>
                    </div>
                    <div style="background: #131d35; border: 1px solid rgba(0,180,216,0.2); border-radius: 8px; padding: 24px; margin-bottom: 24px;">
                        <h2 style="color: #ffd600; margin-top: 0;">🔔 New Account Request</h2>
                        <p style="color: #8892b0;">Hello <strong style="color: #e8eaf6;">%s</strong>,</p>
                        <p style="color: #8892b0;">A new user has requested access to the APO platform:</p>
                        <table style="width: 100%%; border-collapse: collapse; margin: 16px 0;">
                            <tr>
                                <td style="padding: 8px; color: #8892b0; width: 40%%;">Name:</td>
                                <td style="padding: 8px; color: #e8eaf6; font-weight: bold;">%s</td>
                            </tr>
                            <tr style="background: rgba(255,255,255,0.03);">
                                <td style="padding: 8px; color: #8892b0;">Email:</td>
                                <td style="padding: 8px; color: #00b4d8;">%s</td>
                            </tr>
                        </table>
                        <p style="color: #8892b0;">Please log in to the platform to <strong style="color: #00e676;">approve</strong> or <strong style="color: #ff2d2d;">reject</strong> this request.</p>
                    </div>
                    <div style="text-align: center;">
                        <a href="http://localhost:3000/account-requests" style="background: linear-gradient(135deg, #0077b6, #00b4d8); color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                            Review Request →
                        </a>
                    </div>
                    <p style="color: #4a5568; font-size: 12px; text-align: center; margin-top: 24px;">Amilcar Petroleum Operations — Industrial Safety Management</p>
                </div>
                """.formatted(adminName, newUserName, newUserEmail);

            helper.setText(html, true);
            // Embed logo
            helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/AMILCAR.png"));
            mailSender.send(message);
            log.info("Registration notification sent to admin: {}", adminEmail);
        } catch (Exception e) {
            log.error("Failed to send registration notification to {}: {}", adminEmail, e.getMessage(), e);
        }
    }

    /**
     * Send welcome email to user after admin approves their account.
     */
    @Async
    public void sendWelcomeEmail(String userEmail, String userName) {
        try {
            log.info("Sending welcome email to: {}", userEmail);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(userEmail);
            helper.setSubject("✅ APO — Your Account Has Been Approved!");

            String html = """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f1628; color: #e8eaf6; padding: 32px; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <img src='cid:logoImage' alt="Amilcar" style="height: 80px; margin-bottom: 8px;" />
                        <p style="color: #8892b0; margin: 4px 0;">Industrial Risk Management System</p>
                    </div>
                    <div style="background: #131d35; border: 1px solid rgba(0,230,118,0.3); border-radius: 8px; padding: 24px; margin-bottom: 24px;">
                        <h2 style="color: #00e676; margin-top: 0;">✅ Account Approved!</h2>
                        <p style="color: #8892b0;">Welcome, <strong style="color: #e8eaf6;">%s</strong>! 🎉</p>
                        <p style="color: #8892b0;">Your account request has been <strong style="color: #00e676;">approved</strong> by the administrator.</p>
                        <p style="color: #8892b0;">You can now access the APO platform using your registered email and password.</p>
                        <div style="background: rgba(0,230,118,0.05); border: 1px solid rgba(0,230,118,0.2); border-radius: 6px; padding: 16px; margin: 16px 0;">
                            <p style="color: #8892b0; margin: 0;"><strong style="color: #e8eaf6;">Email:</strong> %s</p>
                        </div>
                    </div>
                    <div style="text-align: center;">
                        <a href="http://localhost:3000/login" style="background: linear-gradient(135deg, #0077b6, #00b4d8); color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                            Access APO →
                        </a>
                    </div>
                    <p style="color: #4a5568; font-size: 12px; text-align: center; margin-top: 24px;">APO — Industrial Safety Management System</p>
                </div>
                """.formatted(userName, userEmail);

            helper.setText(html, true);
            helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/AMILCAR.png"));
            mailSender.send(message);
            log.info("Welcome email sent to: {}", userEmail);
        } catch (Exception e) {
            log.error("Failed to send welcome email to {}: {}", userEmail, e.getMessage(), e);
        }
    }

    /**
     * Send password reset email with the reset token.
     */
    @Async
    public void sendPasswordResetEmail(String userEmail, String userName, String resetToken) {
        try {
            log.info("Sending password reset email to: {}", userEmail);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(userEmail);
            helper.setSubject("🔑 APO — Password Reset Request");

            String html = """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f1628; color: #e8eaf6; padding: 32px; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <img src='cid:logoImage' alt="Amilcar" style="height: 80px; margin-bottom: 8px;" />
                        <p style="color: #8892b0; margin: 4px 0;">Industrial Risk Management System</p>
                    </div>
                    <div style="background: #131d35; border: 1px solid rgba(0,180,216,0.2); border-radius: 8px; padding: 24px; margin-bottom: 24px;">
                        <h2 style="color: #ffd600; margin-top: 0;">🔑 Password Reset</h2>
                        <p style="color: #8892b0;">Hello <strong style="color: #e8eaf6;">%s</strong>,</p>
                        <p style="color: #8892b0;">We received a request to reset your password. Use the token below:</p>
                        <div style="background: rgba(0,180,216,0.08); border: 1px solid rgba(0,180,216,0.3); border-radius: 6px; padding: 16px; margin: 16px 0; text-align: center;">
                            <code style="color: #00b4d8; font-size: 16px; letter-spacing: 2px;">%s</code>
                        </div>
                        <p style="color: #8892b0; font-size: 13px;">This token expires in <strong style="color: #ffd600;">30 minutes</strong>.</p>
                        <p style="color: #8892b0; font-size: 13px;">If you did not request a password reset, ignore this email.</p>
                    </div>
                    <p style="color: #4a5568; font-size: 12px; text-align: center; margin-top: 24px;">Amilcar Petroleum Operations — Industrial Safety Management</p>
                </div>
                """.formatted(userName, resetToken);

            helper.setText(html, true);
            helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/AMILCAR.png"));
            mailSender.send(message);
            log.info("Password reset email sent to: {}", userEmail);
        } catch (Exception e) {
            log.error("Failed to send password reset email to {}: {}", userEmail, e.getMessage(), e);
        }
    }

    /**
     * Send rejection email to user.
     */
    @Async
    public void sendRejectionEmail(String userEmail, String userName) {
        try {
            log.info("Sending rejection email to: {}", userEmail);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail);
            helper.setTo(userEmail);
            helper.setSubject("❌ APO — Account Request Not Approved");

            String html = """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f1628; color: #e8eaf6; padding: 32px; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <img src='cid:logoImage' alt="Amilcar" style="height: 80px; margin-bottom: 8px;" />
                    </div>
                    <div style="background: #131d35; border: 1px solid rgba(255,45,45,0.3); border-radius: 8px; padding: 24px;">
                        <h2 style="color: #ff2d2d; margin-top: 0;">Account Request Not Approved</h2>
                        <p style="color: #8892b0;">Hello <strong style="color: #e8eaf6;">%s</strong>,</p>
                        <p style="color: #8892b0;">Unfortunately, your account request has not been approved at this time.</p>
                        <p style="color: #8892b0;">If you believe this is an error, please contact your system administrator.</p>
                    </div>
                    <p style="color: #4a5568; font-size: 12px; text-align: center; margin-top: 24px;">Amilcar Petroleum Operations — Industrial Safety Management</p>
                </div>
                """.formatted(userName);

            helper.setText(html, true);
            helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/AMILCAR.png"));
            mailSender.send(message);
            log.info("Rejection email sent to: {}", userEmail);
        } catch (Exception e) {
            log.error("Failed to send rejection email to {}: {}", userEmail, e.getMessage(), e);
        }
    }

    /**
     * Send OTP verification code by email.
     */
    @Async
    public void sendOtpEmail(String userEmail, String userName, String otpCode) {
        try {
            log.info("Sending OTP to: {}", userEmail);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(userEmail);
            helper.setSubject("🔐 APO Platform — Verification Code");

            String html = """
                <div style="font-family: 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; padding: 32px; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0;">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <img src='cid:logoImage' alt="Amilcar" style="height: 70px; margin-bottom: 8px;" />
                        <h2 style="color: #1a2d5a; margin: 0;">Login Verification</h2>
                    </div>
                    <p style="color: #4a5568;">Hello <strong>%s</strong>,</p>
                    <p style="color: #4a5568;">Your verification code is:</p>
                    <div style="text-align: center; margin: 24px 0;">
                        <div style="display: inline-block; background: #f0f4ff; border: 2px solid #1a2d5a; border-radius: 12px; padding: 16px 32px; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #1a2d5a;">
                            %s
                        </div>
                    </div>
                    <p style="color: #4a5568; font-size: 13px;">This code expires in <strong>5 minutes</strong>. Do not share it with anyone.</p>
                    <p style="color: #4a5568; font-size: 12px; text-align: center; margin-top: 24px;">APO — Industrial Safety Management System</p>
                </div>
                """.formatted(userName, otpCode);

            helper.setText(html, true);
            helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/AMILCAR.png"));
            mailSender.send(message);
            log.info("OTP email sent to: {}", userEmail);
        } catch (Exception e) {
            log.error("Failed to send OTP to {}: {}", userEmail, e.getMessage(), e);
        }
    }

    /**
     * Notify admin that a user has requested a password reset.
     */
    @Async
    public void sendPasswordResetNotification(String adminEmail, String adminName,
                                               String userName, String userEmail) {
        try {
            log.info("Sending password reset notification to admin: {}", adminEmail);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(adminEmail);
            helper.setSubject("🔑 Password Reset Request — " + userName);

            String html = """
                <div style="font-family: 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; padding: 32px; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0;">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <img src='cid:logoImage' alt="Amilcar" style="height: 70px; margin-bottom: 8px;" />
                        <h2 style="color: #1a2d5a; margin: 0;">Password Reset Request</h2>
                    </div>
                    <p style="color: #4a5568;">Hello <strong>%s</strong>,</p>
                    <p style="color: #4a5568;">A user has requested a password reset:</p>
                    <div style="background: #f7fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
                        <p style="margin: 4px 0; color: #2d3748;"><strong>Name:</strong> %s</p>
                        <p style="margin: 4px 0; color: #2d3748;"><strong>Email:</strong> %s</p>
                    </div>
                    <p style="color: #4a5568; font-size: 13px;">A reset token has been sent to the user's email. The token expires in 30 minutes.</p>
                    <p style="color: #4a5568; font-size: 12px; text-align: center; margin-top: 24px;">APO — Industrial Safety Management System</p>
                </div>
                """.formatted(adminName, userName, userEmail);

            helper.setText(html, true);
            helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/AMILCAR.png"));
            mailSender.send(message);
            log.info("Password reset notification sent to admin: {}", adminEmail);
        } catch (Exception e) {
            log.error("Failed to send password reset notification to {}: {}", adminEmail, e.getMessage(), e);
        }
    }
}
