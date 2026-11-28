package com.example.safetyproject.dto.barrier;

import lombok.Data;

@Data
public class BarrierResponse {
    private Integer barrierId;
    private String name;
    private String type;
    private String status;
    private Float riskPercentage;
    private String colorCode;
}
