package com.example.safetyproject.dto.checklist;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ChecklistItemRequest {

    @NotBlank
    private String descriptionC;

    private Boolean checked = false;

    @NotNull
    private Integer barrierId;
}
