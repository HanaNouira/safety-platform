package com.example.safetyproject.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;


@Entity
@Table(name = "barrier")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Barrier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "barrier_id")
    private Integer barrierId;

    @Column(name = "name", length = 100)
    private String name;

    @Column(name = "type", length = 50)
    private String type;

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "risk_percentage")
    private Float riskPercentage;

    @Column(name = "color_code", length = 20)
    private String colorCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "site_id")
    @JsonIgnore
    private Site site;

    // Ignore these to prevent circular reference during JSON serialization
    @JsonIgnore
    @OneToMany(mappedBy = "barrier", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ChecklistItem> checklistItems = new ArrayList<>();

    @JsonIgnore
    @OneToOne(mappedBy = "barrier", cascade = CascadeType.ALL, orphanRemoval = true)
    private RiskAssessment riskAssessment;
}
