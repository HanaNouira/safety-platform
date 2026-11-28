package com.example.safetyproject;

import com.example.safetyproject.dto.user.UserResponse;
import com.example.safetyproject.service.UserService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class UserServiceTest {

    @Autowired
    private UserService userService;

    @Test
    @DisplayName("Get all users returns list")
    void getAll_returnsList() {
        List<UserResponse> users = userService.getAll();
        assertThat(users).isNotNull();
    }

    @Test
    @DisplayName("Get pending users returns list")
    void getPending_returnsList() {
        List<UserResponse> pending = userService.getPending();
        assertThat(pending).isNotNull();
    }

    @Test
    @DisplayName("Get pending by site filters correctly")
    void getPendingBySite_filters() {
        List<UserResponse> pending = userService.getPendingBySite(999);
        assertThat(pending).isEmpty(); // No users for non-existent site
    }

    @Test
    @DisplayName("Get user by invalid ID throws exception")
    void getById_invalidId_throws() {
        assertThatThrownBy(() -> userService.getById(99999))
                .isInstanceOf(Exception.class);
    }
}
