package com.example.safetyproject.dto.auth;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private String name;
    private String email;
    private String role;
    private Integer siteId;
    private String siteName;

    // Backward-compatible constructor (for register where site is not yet assigned)
    public AuthResponse(String token, String name, String email, String role) {
        this.token = token;
        this.name = name;
        this.email = email;
        this.role = role;
        this.siteId = null;
        this.siteName = null;
    }
}
