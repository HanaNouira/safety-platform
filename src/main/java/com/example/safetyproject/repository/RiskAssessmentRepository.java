package com.example.safetyproject.repository;

import com.example.safetyproject.entity.RiskAssessment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RiskAssessmentRepository extends JpaRepository<RiskAssessment, Integer> {
    Optional<RiskAssessment> findByBarrierBarrierId(Integer barrierId);
    List<RiskAssessment> findByTopEventEventId(Integer eventId);
}
