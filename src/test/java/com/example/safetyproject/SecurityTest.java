package com.example.safetyproject;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityTest {

    @Autowired
    private MockMvc mockMvc;

    // ══════════════════════════════════════════════════════════════════════════
    // PUBLIC ENDPOINTS — should be accessible without token
    // ══════════════════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Login endpoint is public")
    void login_isPublic() throws Exception {
        int status = mockMvc.perform(post("/api/auth/login")
                .contentType("application/json")
                .content("{\"email\":\"test@test.com\",\"password\":\"test\"}"))
                .andReturn().getResponse().getStatus();
        assertThat(status).isNotEqualTo(401);
    }

    @Test
    @DisplayName("Register endpoint is public")
    void register_isPublic() throws Exception {
        int status = mockMvc.perform(post("/api/auth/register")
                .contentType("application/json")
                .content("{\"name\":\"Test\",\"email\":\"new@test.com\",\"password\":\"Test@123!\"}"))
                .andReturn().getResponse().getStatus();
        assertThat(status).isNotEqualTo(401);
    }

    @Test
    @DisplayName("Forgot password endpoint is public")
    void forgotPassword_isPublic() throws Exception {
        int status = mockMvc.perform(post("/api/auth/forgot-password")
                .contentType("application/json")
                .content("{\"email\":\"test@test.com\"}"))
                .andReturn().getResponse().getStatus();
        assertThat(status).isNotEqualTo(401);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // PROTECTED ENDPOINTS — should return 401 without token
    // ══════════════════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Barriers endpoint requires auth")
    void barriers_requiresAuth() throws Exception {
        mockMvc.perform(get("/api/barriers"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Users endpoint requires auth")
    void users_requiresAuth() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Audit endpoint requires auth")
    void audit_requiresAuth() throws Exception {
        mockMvc.perform(get("/api/audit"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("AI analyze endpoint requires auth")
    void aiAnalyze_requiresAuth() throws Exception {
        mockMvc.perform(post("/api/ai/analyze/1"))
                .andExpect(status().isForbidden());
    }

    // ══════════════════════════════════════════════════════════════════════════
    // INVALID TOKEN — should return 403 (Spring Security default)
    // ══════════════════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Invalid JWT token returns 403")
    void invalidToken_returns403() throws Exception {
        mockMvc.perform(get("/api/barriers")
                .header("Authorization", "Bearer invalid.token.here"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Expired JWT token returns 403")
    void expiredToken_returns403() throws Exception {
        mockMvc.perform(get("/api/barriers")
                .header("Authorization", "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0QHRlc3QuY29tIiwiZXhwIjoxMDAwMDAwMDAwfQ.invalid"))
                .andExpect(status().isForbidden());
    }
}
