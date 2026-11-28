package com.example.safetyproject.controller;

import com.example.safetyproject.dto.user.UserRequest;
import com.example.safetyproject.dto.user.UserResponse;
import com.example.safetyproject.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    // GET all users (optionally filtered by site)
    @GetMapping
    public ResponseEntity<List<UserResponse>> getAll(@RequestParam(required = false) Integer siteId) {
        if (siteId != null) {
            return ResponseEntity.ok(userService.getAllBySite(siteId));
        }
        return ResponseEntity.ok(userService.getAll());
    }

    // GET user by ID
    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(userService.getById(id));
    }

    // GET users by role name
    @GetMapping("/role/{roleName}")
    public ResponseEntity<List<UserResponse>> getByRole(@PathVariable String roleName) {
        return ResponseEntity.ok(userService.getByRole(roleName));
    }

    // PATCH change user role — admin grants/changes access
    @PatchMapping("/{id}/role")
    public ResponseEntity<UserResponse> changeRole(@PathVariable Integer id,
                                                    @RequestParam String roleName) {
        return ResponseEntity.ok(userService.changeRole(id, roleName));
    }

    // PATCH unlock user account
    @PatchMapping("/{id}/unlock")
    public ResponseEntity<UserResponse> unlock(@PathVariable Integer id) {
        return ResponseEntity.ok(userService.unlockUser(id));
    }

    // GET pending users — for admin approval (optionally filtered by site)
    @GetMapping("/pending")
    public ResponseEntity<List<UserResponse>> getPending(@RequestParam(required = false) Integer siteId) {
        if (siteId != null) {
            return ResponseEntity.ok(userService.getPendingBySite(siteId));
        }
        return ResponseEntity.ok(userService.getPending());
    }

    // PATCH approve user
    @PatchMapping("/{id}/approve")
    public ResponseEntity<UserResponse> approve(@PathVariable Integer id) {
        return ResponseEntity.ok(userService.approveUser(id));
    }

    // DELETE reject user
    @DeleteMapping("/{id}/reject")
    public ResponseEntity<Void> reject(@PathVariable Integer id) {
        userService.rejectUser(id);
        return ResponseEntity.noContent().build();
    }

    // DELETE user
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        userService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // POST create user
    @PostMapping
    public ResponseEntity<UserResponse> create(@Valid @RequestBody UserRequest request) {
        return ResponseEntity.ok(userService.create(request));
    }

    // PUT update user
    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> update(@PathVariable Integer id,
                                                @Valid @RequestBody UserRequest request) {
        return ResponseEntity.ok(userService.update(id, request));
    }
}
