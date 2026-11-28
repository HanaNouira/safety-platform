package com.example.safetyproject.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "risk_assessment")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RiskAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "assessment_id")
    private Integer assessmentId;

    @Column(name = "global_risk")
    private Float globalRisk;

    @Column(name = "recommendation", columnDefinition = "TEXT")
    private String recommendation;

    // Links to the top event (LOPC)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id")
    private TopEvent topEvent;

    // Links to the specific barrier being assessed
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "barrier_id")
    private Barrier barrier;
}
