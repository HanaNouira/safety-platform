package com.example.safetyproject.dto.role;

import lombok.Data;

import java.util.List;

@Data
public class RoleResponse {
    private Integer roleId;
    private String roleName;
    private List<String> permissions;
}
