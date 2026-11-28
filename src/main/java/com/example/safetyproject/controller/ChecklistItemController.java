package com.example.safetyproject.controller;

import com.example.safetyproject.dto.checklist.ChecklistItemRequest;
import com.example.safetyproject.dto.checklist.ChecklistItemResponse;
import com.example.safetyproject.service.ChecklistItemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/checklist")
@RequiredArgsConstructor
public class ChecklistItemController {

    private final ChecklistItemService checklistItemService;

    @GetMapping("/barrier/{barrierId}")
    public ResponseEntity<List<ChecklistItemResponse>> getByBarrier(@PathVariable Integer barrierId) {
        return ResponseEntity.ok(checklistItemService.getByBarrier(barrierId));
    }

    @PostMapping
    public ResponseEntity<ChecklistItemResponse> create(@Valid @RequestBody ChecklistItemRequest request) {
        return ResponseEntity.ok(checklistItemService.create(request));
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<ChecklistItemResponse> toggle(@PathVariable Integer id) {
        return ResponseEntity.ok(checklistItemService.toggleChecked(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ChecklistItemResponse> update(@PathVariable Integer id,
                                                         @Valid @RequestBody ChecklistItemRequest request) {
        return ResponseEntity.ok(checklistItemService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        checklistItemService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
