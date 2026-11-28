package com.example.safetyproject.repository;

import com.example.safetyproject.entity.TopEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TopEventRepository extends JpaRepository<TopEvent, Integer> {
    Optional<TopEvent> findByName(String name);
}
