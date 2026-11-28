package com.example.safetyproject.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "checklist_item")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChecklistItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "item_id")
    private Integer itemId;

    @Column(name = "description_C", columnDefinition = "TEXT")
    private String descriptionC;

    @Column(name = "checked")
    private Boolean checked;

    // JsonIgnore prevents circular: ChecklistItem → Barrier → checklistItems → ChecklistItem...
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "barrier_id")
    private Barrier barrier;
}
