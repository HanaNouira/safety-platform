package com.example.safetyproject;

import com.example.safetyproject.service.CumulativeRiskService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class CumulativeRiskServiceTest {

    @Autowired
    private CumulativeRiskService cumulativeRiskService;

    @Test
    @DisplayName("Swiss Cheese with no records returns error")
    void swissCheese_noRecords_returnsError() {
        Map<String, Object> result = cumulativeRiskService.calculateSwissCheese("nonexistent", null, null);
        assertThat(result).containsKey("error");
    }

    @Test
    @DisplayName("Get systems returns list")
    void getSystems_returnsListOrEmpty() {
        List<String> systems = cumulativeRiskService.getSystems(null);
        assertThat(systems).isNotNull();
    }

    @Test
    @DisplayName("Get import history returns list")
    void getHistory_returnsListOrEmpty() {
        // This test uses site-filtered path which works with H2
        List<String> history = cumulativeRiskService.getImportHistory(1);
        assertThat(history).isNotNull();
    }
}
