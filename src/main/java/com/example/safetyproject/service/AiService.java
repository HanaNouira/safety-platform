package com.example.safetyproject.service;

import com.example.safetyproject.entity.ChecklistItem;
import com.example.safetyproject.entity.RiskAssessment;
import com.example.safetyproject.entity.Barrier;
import com.example.safetyproject.repository.BarrierRepository;
import com.example.safetyproject.repository.ChecklistItemRepository;
import com.example.safetyproject.repository.RiskAssessmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiService {

    private final BarrierRepository barrierRepository;
    private final ChecklistItemRepository checklistItemRepository;
    private final RiskAssessmentRepository riskAssessmentRepository;
    private final RestTemplate restTemplate;

    @Value("${app.ai.service.url}")
    private String aiServiceUrl;

    /**
     * Analyze a barrier's risk using AI.
     * Fetches checklist + deviations from DB, sends to Python AI service.
     */
    public Map<String, Object> analyzeBarrier(Integer barrierId) {
        Barrier barrier = barrierRepository.findById(barrierId)
                .orElseThrow(() -> new RuntimeException("Barrier not found: " + barrierId));

        // Get checklist items
        List<ChecklistItem> items = checklistItemRepository.findByBarrierBarrierId(barrierId);

        // Build request body
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("barrierId", barrierId);
        requestBody.put("barrierName", barrier.getName());
        requestBody.put("barrierType", barrier.getType() != null ? barrier.getType() : "PREVENTIVE");

        // Checklist items
        List<Map<String, Object>> checklistData = new ArrayList<>();
        for (ChecklistItem item : items) {
            Map<String, Object> itemMap = new HashMap<>();
            itemMap.put("itemId", item.getItemId());
            itemMap.put("descriptionC", item.getDescriptionC());
            itemMap.put("checked", Boolean.TRUE.equals(item.getChecked()));
            checklistData.add(itemMap);
        }
        requestBody.put("checklistItems", checklistData);

        // No deviations — feature removed
        requestBody.put("deviations", List.of());

        // All barriers context — so AI can reason about Bowtie interdependencies
        List<Barrier> allBarriers = barrierRepository.findAll();
        List<Map<String, Object>> allBarriersData = new ArrayList<>();
        for (Barrier b : allBarriers) {
            if (b.getBarrierId().equals(barrierId)) continue; // skip current barrier
            Map<String, Object> bMap = new HashMap<>();
            bMap.put("barrierId", b.getBarrierId());
            bMap.put("name", b.getName());
            bMap.put("type", b.getType() != null ? b.getType() : "PREVENTIVE");
            bMap.put("status", b.getStatus() != null ? b.getStatus() : "EFFECTIVE");
            bMap.put("riskPercentage", b.getRiskPercentage() != null ? b.getRiskPercentage() : 0);
            bMap.put("colorCode", b.getColorCode() != null ? b.getColorCode() : "GREEN");
            allBarriersData.add(bMap);
        }
        requestBody.put("allBarriers", allBarriersData);

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                    aiServiceUrl + "/api/ai/analyze-barrier",
                    entity,
                    Map.class
            );

            Map<String, Object> result = response.getBody();

            // Save result to risk_assessment table
            if (result != null) {
                saveRiskAssessment(barrier, result);
                // Update barrier color and risk percentage
                updateBarrier(barrier, result);
            }

            return result;

        } catch (Exception e) {
            log.error("Failed to call AI service for barrier {}: {}", barrierId, e.getMessage());
            throw new RuntimeException("AI service unavailable: " + e.getMessage());
        }
    }

    /**
     * Calculate global risk from all barriers.
     */
    public Map<String, Object> calculateGlobalRisk() {
        List<Barrier> barriers = barrierRepository.findAll();

        List<Map<String, Object>> barrierList = new ArrayList<>();
        for (Barrier b : barriers) {
            Map<String, Object> bMap = new HashMap<>();
            bMap.put("barrierId", b.getBarrierId());
            bMap.put("barrierName", b.getName());
            bMap.put("barrierType", b.getType() != null ? b.getType() : "PREVENTIVE");
            bMap.put("riskPercentage", b.getRiskPercentage() != null ? b.getRiskPercentage() : 50.0);
            bMap.put("colorCode", b.getColorCode() != null ? b.getColorCode() : "AMBER");
            barrierList.add(bMap);
        }

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("barriers", barrierList);

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                    aiServiceUrl + "/api/ai/global-risk",
                    entity,
                    Map.class
            );

            return response.getBody();

        } catch (Exception e) {
            log.error("Failed to calculate global risk: {}", e.getMessage());
            throw new RuntimeException("AI service unavailable: " + e.getMessage());
        }
    }

    /**
     * Chat with AI assistant — forwards all context fields to Python.
     */
    public String chat(String message, String barrierName, String context,
                       Object checklistItems, Object conversationHistory,
                       Object safetyContext, Object deviations) {
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("message", message);
        if (barrierName != null) requestBody.put("barrierName", barrierName);
        if (context != null) requestBody.put("context", context);
        if (checklistItems != null) requestBody.put("checklistItems", checklistItems);
        if (conversationHistory != null) requestBody.put("conversationHistory", conversationHistory);
        if (safetyContext != null) requestBody.put("safetyContext", safetyContext);
        if (deviations != null) requestBody.put("deviations", deviations);

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                    aiServiceUrl + "/api/ai/chat",
                    entity,
                    Map.class
            );

            Map body = response.getBody();
            return body != null ? (String) body.get("response") : "No response from AI.";

        } catch (Exception e) {
            log.error("Failed to chat with AI: {}", e.getMessage());
            return "AI assistant is currently unavailable. Please try again later.";
        }
    }

    /**
     * Get AI usage stats from Python service.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> getUsage() {
        try {
            ResponseEntity<Map> response = restTemplate.getForEntity(
                aiServiceUrl + "/api/ai/usage", Map.class);
            return response.getBody() != null ? response.getBody() :
                Map.of("used_today", 0, "daily_limit", 1000, "remaining", 1000, "percentage", 0.0);
        } catch (Exception e) {
            log.warn("Could not fetch AI usage: {}", e.getMessage());
            return Map.of("used_today", 0, "daily_limit", 1000, "remaining", 1000, "percentage", 0.0);
        }
    }

    /**
     * Upload a document to the Python AI service for RAG indexing.
     */
    public Map<String, Object> uploadDocument(org.springframework.web.multipart.MultipartFile file) {
        try {
            org.springframework.core.io.ByteArrayResource resource =
                new org.springframework.core.io.ByteArrayResource(file.getBytes()) {
                    @Override public String getFilename() { return file.getOriginalFilename(); }
                };

            org.springframework.util.LinkedMultiValueMap<String, Object> body = new org.springframework.util.LinkedMultiValueMap<>();
            body.add("file", resource);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(org.springframework.http.MediaType.MULTIPART_FORM_DATA);
            HttpEntity<org.springframework.util.MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                aiServiceUrl + "/api/ai/upload-document", entity, Map.class);
            return response.getBody() != null ? response.getBody() : Map.of("message", "Uploaded");
        } catch (Exception e) {
            log.error("Failed to upload document: {}", e.getMessage());
            throw new RuntimeException("Document upload failed: " + e.getMessage());
        }
    }

    /**
     * List indexed documents from the Python AI service.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> listDocuments() {
        try {
            ResponseEntity<Map> response = restTemplate.getForEntity(
                aiServiceUrl + "/api/ai/documents", Map.class);
            return response.getBody() != null ? response.getBody() : Map.of("documents", java.util.List.of());
        } catch (Exception e) {
            log.error("Failed to list documents: {}", e.getMessage());
            return Map.of("documents", java.util.List.of());
        }
    }

    /**
     * Delete an indexed document from the Python AI service.
     */
    public Map<String, Object> deleteDocument(String docId) {
        try {
            restTemplate.delete(aiServiceUrl + "/api/ai/documents/" + docId);
            return Map.of("message", "Document deleted.");
        } catch (Exception e) {
            log.error("Failed to delete document: {}", e.getMessage());
            throw new RuntimeException("Delete failed: " + e.getMessage());
        }
    }

    private void saveRiskAssessment(Barrier barrier, Map<String, Object> result) {
        try {
            // Find existing or create new
            RiskAssessment assessment = riskAssessmentRepository
                    .findByBarrierBarrierId(barrier.getBarrierId())
                    .orElse(new RiskAssessment());

            assessment.setBarrier(barrier);
            assessment.setGlobalRisk(((Number) result.getOrDefault("riskPercentage", 50)).floatValue());
            assessment.setRecommendation(buildRecommendationText(result));
            riskAssessmentRepository.save(assessment);
        } catch (Exception e) {
            log.warn("Could not save risk assessment for barrier {}: {}", barrier.getBarrierId(), e.getMessage());
        }
    }

    private void updateBarrier(Barrier barrier, Map<String, Object> result) {
        try {
            barrier.setRiskPercentage(((Number) result.getOrDefault("riskPercentage", 50)).floatValue());
            String colorCode = (String) result.getOrDefault("colorCode", "AMBER");
            barrier.setColorCode(colorCode);

            // Sync status with AI color result
            switch (colorCode.toUpperCase()) {
                case "GREEN" -> barrier.setStatus("EFFECTIVE");
                case "AMBER" -> barrier.setStatus("PARTIALLY FUNCTIONAL");
                case "RED"   -> barrier.setStatus("DEFECTIVE");
            }

            barrierRepository.save(barrier);
        } catch (Exception e) {
            log.error("Failed to update barrier: {}", e.getMessage());
        }
    }

    @SuppressWarnings("unchecked")
    private String buildRecommendationText(Map<String, Object> result) {
        StringBuilder sb = new StringBuilder();
        String explanation = (String) result.get("explanation");
        if (explanation != null) sb.append(explanation).append("\n\n");

        List<String> recommendations = (List<String>) result.get("recommendations");
        if (recommendations != null) {
            sb.append("Recommendations:\n");
            for (int i = 0; i < recommendations.size(); i++) {
                sb.append(i + 1).append(". ").append(recommendations.get(i)).append("\n");
            }
        }
        return sb.toString();
    }
}
