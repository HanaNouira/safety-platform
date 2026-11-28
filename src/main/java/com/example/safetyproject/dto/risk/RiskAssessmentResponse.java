package com.example.safetyproject.dto.risk;

import lombok.Data;

@Data
public class RiskAssessmentResponse {
    private Integer assessmentId;
    private Float globalRisk;
    private String recommendation;
    private Integer barrierId;
    private String barrierName;
    private Integer eventId;
    private String topEventName;
}
