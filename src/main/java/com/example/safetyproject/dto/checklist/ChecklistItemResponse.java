package com.example.safetyproject.dto.checklist;

import lombok.Data;

@Data
public class ChecklistItemResponse {
    private Integer itemId;
    private String descriptionC;
    private Boolean checked;
    private Integer barrierId;
}
