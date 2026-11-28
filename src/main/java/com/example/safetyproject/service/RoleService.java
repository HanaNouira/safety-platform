package com.example.safetyproject.service;

import com.example.safetyproject.dto.role.RoleResponse;
import com.example.safetyproject.entity.Role;
import com.example.safetyproject.exception.ResourceNotFoundException;
import com.example.safetyproject.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RoleService {

    private final RoleRepository roleRepository;

    public List<RoleResponse> getAll() {
        return roleRepository.findAll().stream().map(this::toResponse).toList();
    }

    public RoleResponse getById(Integer id) {
        return toResponse(roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + id)));
    }

    private RoleResponse toResponse(Role r) {
        RoleResponse response = new RoleResponse();
        response.setRoleId(r.getRoleId());
        response.setRoleName(r.getRoleName());
        response.setPermissions(
                r.getPermissions().stream()
                        .map(p -> p.getPermissionName())
                        .toList()
        );
        return response;
    }
}
