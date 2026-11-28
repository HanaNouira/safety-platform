package com.example.safetyproject.dto.user;

import lombok.Data;

@Data
public class UserResponse {
    private Integer userId;
    private String name;
    private String email;
    private String roleName;
    private String status;
    private Boolean locked;
    private Integer siteId;
    private String siteName;
}
