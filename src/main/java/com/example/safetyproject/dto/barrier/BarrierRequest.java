package com.example.safetyproject.dto.barrier;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class BarrierRequest {

    @NotBlank
    private String name;

    @NotBlank
    private String type;   // PREVENTIVE or MITIGATION

    @NotBlank
    private String status; // EFFECTIVE, PARTIALLY FUNCTIONAL, DEFECTIVE

    @NotNull
    private Float riskPercentage;

    @NotBlank
    private String colorCode; // GREEN, YELLOW, RED
}
