package com.example.safetyproject.controller;

import com.example.safetyproject.service.AiService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    /**
     * Analyze a specific barrier's risk using AI.
     * POST /api/ai/analyze/{barrierId}
     */
    @PostMapping("/analyze/{barrierId}")
    public ResponseEntity<Map<String, Object>> analyzeBarrier(@PathVariable Integer barrierId) {
        Map<String, Object> result = aiService.analyzeBarrier(barrierId);
        return ResponseEntity.ok(result);
    }

    /**
     * Calculate global LOPC risk from all barriers.
     * GET /api/ai/global-risk
     */
    @GetMapping("/global-risk")
    public ResponseEntity<Map<String, Object>> globalRisk() {
        Map<String, Object> result = aiService.calculateGlobalRisk();
        return ResponseEntity.ok(result);
    }

    /**
     * Get AI usage stats for today.
     * GET /api/ai/usage
     */
    @GetMapping("/usage")
    public ResponseEntity<Map<String, Object>> getUsage() {
        Map<String, Object> result = aiService.getUsage();
        return ResponseEntity.ok(result);
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, String>> chat(@RequestBody Map<String, Object> request) {
        String message = (String) request.get("message");
        String barrierName = (String) request.get("barrierName");
        String context = (String) request.get("context");
        Object checklistItems = request.get("checklistItems");
        Object conversationHistory = request.get("conversationHistory");
        Object safetyContext = request.get("safetyContext");
        Object deviations = request.get("deviations");

        String response = aiService.chat(message, barrierName, context, checklistItems,
                conversationHistory, safetyContext, deviations);
        return ResponseEntity.ok(Map.of("response", response));
    }

    @PostMapping("/upload-document")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> uploadDocument(
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        Map<String, Object> result = aiService.uploadDocument(file);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/documents")
    public ResponseEntity<Map<String, Object>> listDocuments() {
        Map<String, Object> result = aiService.listDocuments();
        return ResponseEntity.ok(result);
    }

    @DeleteMapping("/documents/{docId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN')")
    public ResponseEntity<Map<String, Object>> deleteDocument(@PathVariable String docId) {
        Map<String, Object> result = aiService.deleteDocument(docId);
        return ResponseEntity.ok(result);
    }
}
