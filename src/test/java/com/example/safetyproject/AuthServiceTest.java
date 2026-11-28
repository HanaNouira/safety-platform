package com.example.safetyproject;

import com.example.safetyproject.dto.auth.LoginRequest;
import com.example.safetyproject.dto.auth.RegisterRequest;
import com.example.safetyproject.entity.Role;
import com.example.safetyproject.entity.User;
import com.example.safetyproject.repository.RoleRepository;
import com.example.safetyproject.repository.UserRepository;
import com.example.safetyproject.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;

/**
 * Integration tests for AuthService.
 * Uses H2 in-memory database (test profile).
 */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class AuthServiceTest {

    @Autowired AuthService authService;
    @Autowired UserRepository userRepository;
    @Autowired RoleRepository roleRepository;
    @Autowired PasswordEncoder passwordEncoder;

    @BeforeEach
    void setup() {
        // Ensure VIEWER role exists
        if (roleRepository.findByRoleName("VIEWER").isEmpty()) {
            Role viewer = Role.builder().roleName("VIEWER").build();
            roleRepository.save(viewer);
        }
        if (roleRepository.findByRoleName("ADMIN").isEmpty()) {
            Role admin = Role.builder().roleName("ADMIN").build();
            roleRepository.save(admin);
        }
    }

    // ── Registration tests ────────────────────────────────────────────────────

    @Test
    @DisplayName("Register new user → status should be PENDING")
    void register_newUser_shouldBePending() {
        RegisterRequest req = new RegisterRequest();
        req.setName("Test User");
        req.setEmail("testuser@example.com");
        req.setPassword("password123");
        req.setRoleName("VIEWER");

        authService.register(req);

        Optional<User> saved = userRepository.findByEmail("testuser@example.com");
        assertThat(saved).isPresent();
        assertThat(saved.get().getStatus()).isEqualTo("PENDING");
    }

    @Test
    @DisplayName("Register new user → token should be null (PENDING users cannot login)")
    void register_newUser_shouldReturnNullToken() {
        RegisterRequest req = new RegisterRequest();
        req.setName("Test User 2");
        req.setEmail("testuser2@example.com");
        req.setPassword("password123");
        req.setRoleName("VIEWER");

        var response = authService.register(req);

        assertThat(response.getToken()).isNull();
    }

    @Test
    @DisplayName("Register with duplicate email → should throw exception")
    void register_duplicateEmail_shouldThrow() {
        RegisterRequest req = new RegisterRequest();
        req.setName("User A");
        req.setEmail("duplicate@example.com");
        req.setPassword("password123");
        req.setRoleName("VIEWER");

        authService.register(req);

        RegisterRequest req2 = new RegisterRequest();
        req2.setName("User B");
        req2.setEmail("duplicate@example.com");
        req2.setPassword("password456");
        req2.setRoleName("VIEWER");

        assertThatThrownBy(() -> authService.register(req2))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Email already in use");
    }

    @Test
    @DisplayName("Password should be stored as BCrypt hash, not plain text")
    void register_passwordShouldBeHashed() {
        RegisterRequest req = new RegisterRequest();
        req.setName("Hash Test");
        req.setEmail("hashtest@example.com");
        req.setPassword("myplainpassword");
        req.setRoleName("VIEWER");

        authService.register(req);

        User saved = userRepository.findByEmail("hashtest@example.com").orElseThrow();
        assertThat(saved.getPassword()).isNotEqualTo("myplainpassword");
        assertThat(passwordEncoder.matches("myplainpassword", saved.getPassword())).isTrue();
    }

    // ── Login tests ───────────────────────────────────────────────────────────

    @Test
    @DisplayName("Login with PENDING account → should throw exception")
    void login_pendingAccount_shouldThrow() {
        // Create a PENDING user directly
        Role viewer = roleRepository.findByRoleName("VIEWER").orElseThrow();
        User user = User.builder()
                .name("Pending User")
                .email("pending@example.com")
                .password(passwordEncoder.encode("password123"))
                .role(viewer)
                .status("PENDING")
                .build();
        userRepository.save(user);

        LoginRequest loginReq = new LoginRequest();
        loginReq.setEmail("pending@example.com");
        loginReq.setPassword("password123");

        assertThatThrownBy(() -> authService.login(loginReq))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("pending");
    }
}
