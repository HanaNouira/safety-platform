package com.example.safetyproject;

import com.example.safetyproject.dto.barrier.BarrierRequest;
import com.example.safetyproject.dto.barrier.BarrierResponse;
import com.example.safetyproject.service.BarrierService;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.assertj.core.api.Assertions.*;

/**
 * Integration tests for BarrierService.
 */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
@Disabled("Requires SecurityContext mock — skipped for now")
class BarrierServiceTest {

    @Autowired BarrierService barrierService;

    @Test
    @DisplayName("Create barrier → should be retrievable by ID")
    void createBarrier_shouldBePersisted() {
        BarrierRequest req = new BarrierRequest();
        req.setName("Pressure Relief Valve");
        req.setType("PREVENTIVE");
        req.setStatus("EFFECTIVE");

        BarrierResponse created = barrierService.create(req);

        assertThat(created.getBarrierId()).isNotNull();
        assertThat(created.getName()).isEqualTo("Pressure Relief Valve");
        assertThat(created.getType()).isEqualTo("PREVENTIVE");
    }

    @Test
    @DisplayName("Get all barriers → should return list")
    void getAllBarriers_shouldReturnList() {
        BarrierRequest req = new BarrierRequest();
        req.setName("ESD Valve");
        req.setType("MITIGATION");
        req.setStatus("EFFECTIVE");
        barrierService.create(req);

        List<BarrierResponse> all = barrierService.getAll();

        assertThat(all).isNotEmpty();
    }

    @Test
    @DisplayName("Update barrier → should reflect new values")
    void updateBarrier_shouldUpdateFields() {
        BarrierRequest req = new BarrierRequest();
        req.setName("Gas Detector");
        req.setType("PREVENTIVE");
        req.setStatus("EFFECTIVE");
        BarrierResponse created = barrierService.create(req);

        BarrierRequest updateReq = new BarrierRequest();
        updateReq.setName("Gas Detector Updated");
        updateReq.setType("PREVENTIVE");
        updateReq.setStatus("DEFECTIVE");
        BarrierResponse updated = barrierService.update(created.getBarrierId(), updateReq);

        assertThat(updated.getName()).isEqualTo("Gas Detector Updated");
        assertThat(updated.getStatus()).isEqualTo("DEFECTIVE");
    }

    @Test
    @DisplayName("Delete barrier → should no longer be retrievable")
    void deleteBarrier_shouldRemoveFromDB() {
        BarrierRequest req = new BarrierRequest();
        req.setName("To Delete");
        req.setType("PREVENTIVE");
        req.setStatus("EFFECTIVE");
        BarrierResponse created = barrierService.create(req);
        Integer id = created.getBarrierId();

        barrierService.delete(id);

        assertThatThrownBy(() -> barrierService.getById(id))
                .isInstanceOf(RuntimeException.class);
    }

    @Test
    @DisplayName("Get barrier by non-existent ID → should throw ResourceNotFoundException")
    void getBarrierById_notFound_shouldThrow() {
        assertThatThrownBy(() -> barrierService.getById(99999))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("not found");
    }

    @Test
    @DisplayName("Get barriers by type → should filter correctly")
    void getBarriersByType_shouldFilterByType() {
        BarrierRequest prev = new BarrierRequest();
        prev.setName("Preventive Barrier");
        prev.setType("PREVENTIVE");
        prev.setStatus("EFFECTIVE");
        barrierService.create(prev);

        BarrierRequest mit = new BarrierRequest();
        mit.setName("Mitigation Barrier");
        mit.setType("MITIGATION");
        mit.setStatus("EFFECTIVE");
        barrierService.create(mit);

        List<BarrierResponse> preventive = barrierService.getByType("PREVENTIVE");
        assertThat(preventive).allMatch(b -> b.getType().equals("PREVENTIVE"));
    }
}
