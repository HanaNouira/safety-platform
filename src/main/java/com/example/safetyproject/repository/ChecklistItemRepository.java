package com.example.safetyproject.repository;

import com.example.safetyproject.entity.ChecklistItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChecklistItemRepository extends JpaRepository<ChecklistItem, Integer> {

    // Eagerly fetch barrier to avoid lazy loading issues
    @Query("SELECT c FROM ChecklistItem c LEFT JOIN FETCH c.barrier WHERE c.barrier.barrierId = :barrierId")
    List<ChecklistItem> findByBarrierBarrierId(Integer barrierId);

    List<ChecklistItem> findByChecked(Boolean checked);
}
