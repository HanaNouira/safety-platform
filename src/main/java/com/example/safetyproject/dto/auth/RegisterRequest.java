package com.example.safetyproject.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Email must contain @ and be valid (e.g. user@example.com)")
    private String email;

    @NotBlank(message = "Password is required")
    @Pattern(
        regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$",
        message = "Password must be at least 8 characters and contain: uppercase, lowercase, number, and special character (e.g. Password123!)"
    )
    private String password;

    // Optional — if not provided, defaults to VIEWER
    private String roleName;

    // Site assignment (required for registration)
    private Integer siteId;
}
