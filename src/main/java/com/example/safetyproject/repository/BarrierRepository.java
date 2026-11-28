package com.example.safetyproject.repository;

import com.example.safetyproject.entity.Barrier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BarrierRepository extends JpaRepository<Barrier, Integer> {
    List<Barrier> findByType(String type);
    List<Barrier> findByStatus(String status);
    Optional<Barrier> findByName(String name);

    // Site-filtered queries
    List<Barrier> findBySiteSiteId(Integer siteId);
    List<Barrier> findByTypeAndSiteSiteId(String type, Integer siteId);
}
