package com.example.safetyproject.repository;

import com.example.safetyproject.entity.CumulativeRiskRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface CumulativeRiskRecordRepository extends JpaRepository<CumulativeRiskRecord, Long> {

    List<CumulativeRiskRecord> findByImportBatch(String importBatch);

    void deleteByImportBatch(String importBatch);

    List<CumulativeRiskRecord> findBySiteId(String siteId);

    @Query("SELECT DISTINCT r.importBatch FROM CumulativeRiskRecord r ORDER BY r.importedAt DESC")
    List<String> findDistinctImportBatches();

    @Query("SELECT r.barrierCode, r.node, COUNT(r) FROM CumulativeRiskRecord r WHERE r.importBatch = ?1 GROUP BY r.barrierCode, r.node")
    List<Object[]> countByBarrierAndNode(String importBatch);

    @Query("SELECT r.barrierCode, r.node, SUM(r.initialRisk), SUM(r.residualRisk) FROM CumulativeRiskRecord r WHERE r.importBatch = ?1 GROUP BY r.barrierCode, r.node")
    List<Object[]> sumRiskByBarrierAndNode(String importBatch);
}
