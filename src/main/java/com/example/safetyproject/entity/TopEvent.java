package com.example.safetyproject.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

/**
 * Represents the top event (LOPC - Loss Of Primary Containment) in the Bow-Tie model.
 */
@Entity
@Table(name = "top_event")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TopEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "event_id")
    private Integer eventId;

    @Column(name = "name", length = 100)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @OneToMany(mappedBy = "topEvent", cascade = CascadeType.ALL)
    @Builder.Default
    private List<RiskAssessment> riskAssessments = new ArrayList<>();
}
