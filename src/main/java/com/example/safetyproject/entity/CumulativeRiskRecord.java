package com.example.safetyproject.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "cumulative_risk_record")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CumulativeRiskRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String leadCraft;
    private String woNumber;
    private String woDescription;
    private String location;
    private String locationDescription;

    @Column(name = "`system`")
    private String system;

    // Node: HF, DF, PS, OP
    private String node;

    // Barrier code: SI, PC, IC, DS, PS, SS, ER, LS
    private String barrierCode;

    private Integer initialRisk;
    private Integer residualRisk;

    @Column(name = "`status`")
    private String status;

    @Column(name = "`type`")
    private String type;
    private Integer estDur;
    private String cfw;
    private String siteId;
    private LocalDate fnltDate;

    // Import metadata
    private String importBatch;
    private LocalDateTime importedAt;
}
