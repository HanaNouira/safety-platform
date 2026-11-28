package com.example.safetyproject.dto.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UserRequest {

    @NotBlank
    private String name;

    @NotBlank
    @Email
    private String email;

    // Optional on update — leave blank to keep current password
    private String password;

    @NotBlank
    private String roleName;

    // Site assignment (optional — null means no site)
    private Integer siteId;
}
