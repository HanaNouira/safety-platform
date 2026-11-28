package com.example.safetyproject.controller;

import com.example.safetyproject.service.CumulativeRiskService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cumulative-risk")
@RequiredArgsConstructor
public class CumulativeRiskController {

    private final CumulativeRiskService cumulativeRiskService;

    /**
     * Upload Excel file and import cumulative risk data.
     * Associates imported data with the user's site.
     */
    @PostMapping("/import")
    public ResponseEntity<Map<String, Object>> importExcel(
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) Integer siteId) {
        try {
            if (!file.getOriginalFilename().endsWith(".xlsx")) {
                return ResponseEntity.badRequest().body(Map.of("error", "Only .xlsx files are supported"));
            }
            Map<String, Object> result = cumulativeRiskService.importExcel(file, siteId);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Calculate Swiss Cheese Model from imported data, filtered by site and/or system.
     */
    @GetMapping("/swiss-cheese")
    public ResponseEntity<Map<String, Object>> getSwissCheese(
            @RequestParam(required = false) String batchId,
            @RequestParam(required = false) Integer siteId,
            @RequestParam(required = false) String system) {
        Map<String, Object> result = cumulativeRiskService.calculateSwissCheese(batchId, siteId, system);
        return ResponseEntity.ok(result);
    }

    /**
     * Get import history (list of batch IDs), filtered by site.
     */
    @GetMapping("/history")
    public ResponseEntity<List<String>> getHistory(@RequestParam(required = false) Integer siteId) {
        return ResponseEntity.ok(cumulativeRiskService.getImportHistory(siteId));
    }

    /**
     * Get unique systems from imported data.
     */
    @GetMapping("/systems")
    public ResponseEntity<List<String>> getSystems(@RequestParam(required = false) Integer siteId) {
        return ResponseEntity.ok(cumulativeRiskService.getSystems(siteId));
    }

    /**
     * Get summary for all sites (for dashboard overview).
     */
    @GetMapping("/sites-summary")
    public ResponseEntity<List<Map<String, Object>>> getSitesSummary() {
        return ResponseEntity.ok(cumulativeRiskService.getAllSitesSummary());
    }

    /**
     * Delete an imported batch.
     */
    @DeleteMapping("/batch/{batchId}")
    public ResponseEntity<Map<String, Object>> deleteBatch(@PathVariable String batchId) {
        try {
            cumulativeRiskService.deleteBatch(batchId);
            return ResponseEntity.ok(Map.of("message", "Batch " + batchId + " deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Delete ALL cumulative risk records for a site.
     */
    @DeleteMapping("/all")
    public ResponseEntity<Map<String, Object>> deleteAll(@RequestParam(required = false) Integer siteId) {
        try {
            cumulativeRiskService.deleteAll(siteId);
            return ResponseEntity.ok(Map.of("message", "All cumulative risk data deleted"));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
