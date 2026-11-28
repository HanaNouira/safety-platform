package com.example.safetyproject;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Security integration tests — verifies that endpoints are properly protected.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityConfigTest {

    @Autowired MockMvc mockMvc;

    // ── Public endpoints should be accessible ─────────────────────────────────

    @Test
    @DisplayName("POST /api/auth/login → accessible without token (200 or 400, not 401)")
    void loginEndpoint_shouldBePublic() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"test@test.com\",\"password\":\"wrong\"}"))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assert status != 401 : "Login endpoint should not require authentication";
                });
    }

    @Test
    @DisplayName("POST /api/auth/register → accessible without token")
    void registerEndpoint_shouldBePublic() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Test\",\"email\":\"new@test.com\",\"password\":\"pass123\"}"))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assert status != 401 : "Register endpoint should not require authentication";
                });
    }

    // ── Protected endpoints should return 401 or 403 without token ───────────────

    @Test
    @DisplayName("GET /api/barriers → should be protected without JWT")
    void getBarriers_withoutToken_shouldBeProtected() throws Exception {
        mockMvc.perform(get("/api/barriers"))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assert status == 401 || status == 403
                        : "Expected 401 or 403 but got " + status;
                });
    }

    @Test
    @DisplayName("GET /api/users → should be protected without JWT")
    void getUsers_withoutToken_shouldBeProtected() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assert status == 401 || status == 403
                        : "Expected 401 or 403 but got " + status;
                });
    }

    @Test
    @DisplayName("GET /api/audit → should be protected without JWT")
    void getAuditLog_withoutToken_shouldBeProtected() throws Exception {
        mockMvc.perform(get("/api/audit"))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assert status == 401 || status == 403
                        : "Expected 401 or 403 but got " + status;
                });
    }

    @Test
    @DisplayName("POST /api/ai/analyze/1 → should be protected without JWT")
    void aiAnalyze_withoutToken_shouldBeProtected() throws Exception {
        mockMvc.perform(post("/api/ai/analyze/1"))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assert status == 401 || status == 403
                        : "Expected 401 or 403 but got " + status;
                });
    }

    @Test
    @DisplayName("POST /api/auth/forgot-password → accessible without token")
    void forgotPassword_shouldBePublic() throws Exception {
        mockMvc.perform(post("/api/auth/forgot-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"test@test.com\"}"))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assert status != 401 : "Forgot password should not require authentication";
                });
    }
}
