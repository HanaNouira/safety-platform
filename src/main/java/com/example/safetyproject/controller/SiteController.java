package com.example.safetyproject.controller;

import com.example.safetyproject.entity.Site;
import com.example.safetyproject.repository.SiteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sites")
@RequiredArgsConstructor
public class SiteController {

    private final SiteRepository siteRepository;

    @GetMapping
    public ResponseEntity<List<Site>> getAll() {
        return ResponseEntity.ok(siteRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Site> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(siteRepository.findById(id).orElseThrow());
    }
}
