package com.example.safetyproject.controller;

import com.example.safetyproject.dto.barrier.BarrierRequest;
import com.example.safetyproject.dto.barrier.BarrierResponse;
import com.example.safetyproject.service.BarrierService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/barriers")
@RequiredArgsConstructor
public class BarrierController {

    private final BarrierService barrierService;

    @GetMapping
    public ResponseEntity<List<BarrierResponse>> getAll(@RequestParam(required = false) Integer siteId) {
        if (siteId != null) {
            return ResponseEntity.ok(barrierService.getAllBySite(siteId));
        }
        return ResponseEntity.ok(barrierService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<BarrierResponse> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(barrierService.getById(id));
    }

    @GetMapping("/type/{type}")
    public ResponseEntity<List<BarrierResponse>> getByType(@PathVariable String type) {
        return ResponseEntity.ok(barrierService.getByType(type));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN') or hasAuthority('ROLE_RESPONSIBLE')")
    public ResponseEntity<BarrierResponse> create(@Valid @RequestBody BarrierRequest request) {
        return ResponseEntity.ok(barrierService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN') or hasAuthority('ROLE_RESPONSIBLE')")
    public ResponseEntity<BarrierResponse> update(@PathVariable Integer id,
                                                   @Valid @RequestBody BarrierRequest request) {
        return ResponseEntity.ok(barrierService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        barrierService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
