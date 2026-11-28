package com.example.safetyproject.service;

import com.example.safetyproject.entity.CumulativeRiskRecord;
import com.example.safetyproject.repository.BarrierRepository;
import com.example.safetyproject.repository.CumulativeRiskRecordRepository;
import com.example.safetyproject.repository.SiteRepository;
import com.example.safetyproject.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CumulativeRiskService {

    private final CumulativeRiskRecordRepository repository;
    private final SiteRepository siteRepository;
    private final BarrierRepository barrierRepository;
    private final AuditLogService auditLogService;
    private final UserRepository userRepository;

    // ── Barrier mapping ──────────────────────────────────────────────────────
    private static final Map<String, String> BARRIER_CODE_TO_NAME = Map.of(
        "SI", "Structural Integrity",
        "PC", "Process Containment",
        "IC", "Ignition Control",
        "DS", "Detection Systems",
        "PS", "Protection Systems",
        "SS", "Shutdown Systems",
        "ER", "Emergency Response",
        "LS", "Life Saving"
    );

    // ── RAG Thresholds (for individual record classification) ──────────────
    // Records with risk > RED_THRESHOLD are RED, > AMBER_THRESHOLD are AMBER
    private static final int RECORD_AMBER_THRESHOLD = 3;   // risk > 3 = AMBER
    private static final int RECORD_RED_THRESHOLD = 10;    // risk > 10 = RED

    // ── Excel Import ─────────────────────────────────────────────────────────

    public Map<String, Object> importExcel(MultipartFile file, Integer siteId) throws Exception {
        String batchId = UUID.randomUUID().toString().substring(0, 8);
        List<CumulativeRiskRecord> records = new ArrayList<>();
        String siteIdStr = siteId != null ? String.valueOf(siteId) : null;

        try (Workbook workbook = new XSSFWorkbook(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            int lastRow = sheet.getLastRowNum();

            for (int i = 1; i <= lastRow; i++) { // skip header
                Row row = sheet.getRow(i);
                if (row == null) continue;

                String node = getCellString(row, 6);      // Node column
                String barrierCode = getCellString(row, 7); // Barrier column
                if (node == null || node.isBlank() || barrierCode == null || barrierCode.isBlank()) continue;

                CumulativeRiskRecord record = CumulativeRiskRecord.builder()
                    .leadCraft(getCellString(row, 0))
                    .woNumber(getCellString(row, 1))
                    .woDescription(getCellString(row, 2))
                    .location(getCellString(row, 3))
                    .locationDescription(getCellString(row, 4))
                    .system(getCellString(row, 5))
                    .node(node.toUpperCase().trim())
                    .barrierCode(barrierCode.toUpperCase().trim())
                    .initialRisk(getCellInt(row, 8))
                    .residualRisk(getCellInt(row, 9))
                    .status(getCellString(row, 10))
                    .type(getCellString(row, 11))
                    .estDur(getCellInt(row, 12))
                    .cfw(getCellString(row, 13))
                    .siteId(siteIdStr)
                    .fnltDate(getCellDate(row, 15))
                    .importBatch(batchId)
                    .importedAt(LocalDateTime.now())
                    .build();

                records.add(record);
            }
        }

        repository.saveAll(records);
        log.info("[cumulative] Imported {} records in batch {}", records.size(), batchId);

        // Audit log
        logAction("CREATE", "Cumulative Risk", "Imported Excel: " + records.size() + " records (batch " + batchId + ")");

        return Map.of(
            "batchId", batchId,
            "recordsImported", records.size(),
            "importedAt", LocalDateTime.now().toString()
        );
    }

    // ── Calculate Swiss Cheese Model ─────────────────────────────────────────

    public Map<String, Object> calculateSwissCheese(String batchId, Integer siteId, String systemFilter) {
        List<CumulativeRiskRecord> records;
        String siteIdStr = siteId != null ? String.valueOf(siteId) : null;

        if (batchId != null && !batchId.isBlank()) {
            records = repository.findByImportBatch(batchId);
        } else if (siteIdStr != null) {
            records = repository.findBySiteId(siteIdStr);
        } else {
            records = repository.findAll();
        }

        // Apply system filter if specified
        if (systemFilter != null && !systemFilter.isBlank()) {
            records = records.stream()
                .filter(r -> systemFilter.equals(r.getSystem()))
                .collect(Collectors.toList());
        }

        if (records.isEmpty()) {
            return Map.of("error", "No records found");
        }

        // Group by barrier and node
        Map<String, Map<String, List<CumulativeRiskRecord>>> grouped = records.stream()
            .collect(Collectors.groupingBy(
                CumulativeRiskRecord::getBarrierCode,
                Collectors.groupingBy(CumulativeRiskRecord::getNode)
            ));

        // Calculate each barrier
        List<Map<String, Object>> barriers = new ArrayList<>();
        int siteAmberInitial = 0, siteRedInitial = 0;
        int siteAmberResidual = 0, siteRedResidual = 0;

        for (String barrierCode : List.of("SI", "PC", "IC", "DS", "PS", "SS", "ER", "LS")) {
            Map<String, List<CumulativeRiskRecord>> nodeMap = grouped.getOrDefault(barrierCode, Map.of());

            Map<String, Object> barrierResult = new HashMap<>();
            barrierResult.put("code", barrierCode);
            barrierResult.put("name", BARRIER_CODE_TO_NAME.getOrDefault(barrierCode, barrierCode));
            barrierResult.put("totalRecords", nodeMap.values().stream().mapToInt(List::size).sum());

            // Calculate nodes
            List<Map<String, Object>> nodes = new ArrayList<>();
            int nodeAmberInitial = 0, nodeRedInitial = 0;
            int nodeAmberResidual = 0, nodeRedResidual = 0;

            for (String nodeCode : List.of("HF", "DF", "PS", "OP")) {
                List<CumulativeRiskRecord> nodeRecords = nodeMap.getOrDefault(nodeCode, List.of());

                // Classify each record individually by its risk value
                int initialAmber = 0, initialRed = 0;
                int residualAmber = 0, residualRed = 0;

                for (CumulativeRiskRecord r : nodeRecords) {
                    int ir = r.getInitialRisk() != null ? r.getInitialRisk() : 0;
                    int rr = r.getResidualRisk() != null ? r.getResidualRisk() : 0;

                    if (ir > RECORD_RED_THRESHOLD) initialRed++;
                    else if (ir > RECORD_AMBER_THRESHOLD) initialAmber++;

                    if (rr > RECORD_RED_THRESHOLD) residualRed++;
                    else if (rr > RECORD_AMBER_THRESHOLD) residualAmber++;
                }

                // Node color based on count of amber/red records
                String initialColor = calculateNodeColor(initialRed, initialAmber);
                String residualColor = calculateNodeColor(residualRed, residualAmber);

                if ("RED".equals(initialColor)) nodeRedInitial++;
                else if ("AMBER".equals(initialColor)) nodeAmberInitial++;
                if ("RED".equals(residualColor)) nodeRedResidual++;
                else if ("AMBER".equals(residualColor)) nodeAmberResidual++;

                // Group records by their initial risk value and residual risk value
                Map<Integer, Long> initialGroups = nodeRecords.stream()
                    .collect(java.util.stream.Collectors.groupingBy(
                        r -> r.getInitialRisk() != null ? r.getInitialRisk() : 0,
                        java.util.stream.Collectors.counting()
                    ));
                Map<Integer, Long> residualGroups = nodeRecords.stream()
                    .collect(java.util.stream.Collectors.groupingBy(
                        r -> r.getResidualRisk() != null ? r.getResidualRisk() : 0,
                        java.util.stream.Collectors.counting()
                    ));

                // Format as "count–riskValue" strings (exclude risk=0)
                List<String> initialBreakdown = initialGroups.entrySet().stream()
                    .filter(e -> e.getKey() > 0)
                    .sorted(Map.Entry.<Integer, Long>comparingByKey().reversed())
                    .map(e -> e.getValue() + "–" + e.getKey())
                    .toList();
                List<String> residualBreakdown = residualGroups.entrySet().stream()
                    .filter(e -> e.getKey() > 0)
                    .sorted(Map.Entry.<Integer, Long>comparingByKey().reversed())
                    .map(e -> e.getValue() + "–" + e.getKey())
                    .toList();

                Map<String, Object> nodeData = new HashMap<>();
                nodeData.put("node", nodeCode);
                nodeData.put("count", nodeRecords.size());
                nodeData.put("initialBreakdown", initialBreakdown);
                nodeData.put("residualBreakdown", residualBreakdown);
                nodeData.put("initialColor", initialColor);
                nodeData.put("residualColor", residualColor);
                nodes.add(nodeData);
            }

            // Barrier-level color
            String barrierInitialColor = calculateBarrierColor(nodeRedInitial, nodeAmberInitial);
            String barrierResidualColor = calculateBarrierColor(nodeRedResidual, nodeAmberResidual);

            if ("RED".equals(barrierInitialColor)) siteRedInitial++;
            else if ("AMBER".equals(barrierInitialColor)) siteAmberInitial++;
            if ("RED".equals(barrierResidualColor)) siteRedResidual++;
            else if ("AMBER".equals(barrierResidualColor)) siteAmberResidual++;

            barrierResult.put("nodes", nodes);
            barrierResult.put("initialColor", barrierInitialColor);
            barrierResult.put("residualColor", barrierResidualColor);
            barriers.add(barrierResult);
        }

        // Site-level RAG
        String siteInitialColor = calculateSiteColor(siteAmberInitial, siteRedInitial, true);
        String siteResidualColor = calculateSiteColor(siteAmberResidual, siteRedResidual, false);

        return Map.of(
            "barriers", barriers,
            "siteInitialColor", siteInitialColor,
            "siteResidualColor", siteResidualColor,
            "totalRecords", records.size(),
            "batchId", batchId != null ? batchId : "all"
        );
    }

    // ── Get unique systems ──────────────────────────────────────────────────

    public List<String> getSystems(Integer siteId) {
        List<CumulativeRiskRecord> records;
        if (siteId != null) {
            records = repository.findBySiteId(String.valueOf(siteId));
        } else {
            records = repository.findAll();
        }
        return records.stream()
            .map(CumulativeRiskRecord::getSystem)
            .filter(s -> s != null && !s.isBlank())
            .distinct()
            .sorted()
            .toList();
    }

    // ── Get all sites summary for dashboard ──────────────────────────────────

    public List<Map<String, Object>> getAllSitesSummary() {
        List<Map<String, Object>> summaries = new ArrayList<>();
        // Get all sites from the site repository
        List<com.example.safetyproject.entity.Site> sites =
            siteRepository.findAll();

        for (com.example.safetyproject.entity.Site site : sites) {
            Map<String, Object> summary = new HashMap<>();
            summary.put("siteId", site.getSiteId());
            summary.put("siteName", site.getName());

            // Get barriers for this site
            List<com.example.safetyproject.entity.Barrier> barriers =
                barrierRepository.findBySiteSiteId(site.getSiteId());
            int effectiveCount = (int) barriers.stream()
                .filter(b -> "EFFECTIVE".equals(b.getStatus()))
                .count();
            summary.put("totalBarriers", barriers.size());
            summary.put("effectiveBarriers", effectiveCount);

            // Calculate global risk % from barriers
            double globalRisk = 0.0;
            if (!barriers.isEmpty()) {
                globalRisk = barriers.stream()
                    .mapToDouble(b -> b.getRiskPercentage() != null ? b.getRiskPercentage() : 0.0)
                    .average()
                    .orElse(0.0);
            }
            summary.put("globalRisk", Math.round(globalRisk * 10.0) / 10.0);

            // Get cumulative risk for this site
            String siteIdStr = String.valueOf(site.getSiteId());
            List<CumulativeRiskRecord> records = repository.findBySiteId(siteIdStr);
            summary.put("totalRecords", records.size());

            if (!records.isEmpty()) {
                // Run the same calculation engine
                Map<String, Object> swissCheese = calculateSwissCheese(null, site.getSiteId(), null);
                summary.put("initialColor", swissCheese.getOrDefault("siteInitialColor", "GREEN"));
                summary.put("residualColor", swissCheese.getOrDefault("siteResidualColor", "GREEN"));
                summary.put("hasData", true);
                // Add mini swiss cheese barrier colors
                Object barriersObj = swissCheese.get("barriers");
                if (barriersObj instanceof List) {
                    List<Map<String, Object>> barriersList = (List<Map<String, Object>>) barriersObj;
                    List<String> initialColors = barriersList.stream()
                        .map(b -> (String) b.getOrDefault("initialColor", "GREEN"))
                        .toList();
                    List<String> residualColors = barriersList.stream()
                        .map(b -> (String) b.getOrDefault("residualColor", "GREEN"))
                        .toList();
                    summary.put("barrierColors", initialColors);
                    summary.put("residualBarrierColors", residualColors);
                }
            } else {
                summary.put("initialColor", "GREEN");
                summary.put("residualColor", "GREEN");
                summary.put("hasData", false);
                summary.put("barrierColors", List.of());
            }

            summaries.add(summary);
        }
        return summaries;
    }

    // ── Get import history ───────────────────────────────────────────────────

    public List<String> getImportHistory(Integer siteId) {
        if (siteId != null) {
            String siteIdStr = String.valueOf(siteId);
            return repository.findBySiteId(siteIdStr).stream()
                .map(CumulativeRiskRecord::getImportBatch)
                .distinct()
                .toList();
        }
        return repository.findDistinctImportBatches();
    }

    // ── Delete a batch ───────────────────────────────────────────────────────

    @org.springframework.transaction.annotation.Transactional
    public void deleteBatch(String batchId) {
        repository.deleteByImportBatch(batchId);
        log.info("[cumulative] Deleted batch {}", batchId);
        logAction("DELETE", "Cumulative Risk", "Deleted batch: " + batchId);
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteAll(Integer siteId) {
        if (siteId != null) {
            String siteIdStr = String.valueOf(siteId);
            List<CumulativeRiskRecord> records = repository.findBySiteId(siteIdStr);
            repository.deleteAll(records);
            log.info("[cumulative] Deleted {} records for site {}", records.size(), siteId);
            logAction("DELETE", "Cumulative Risk", "Deleted all data for site " + siteId + " (" + records.size() + " records)");
        } else {
            repository.deleteAll();
            log.info("[cumulative] Deleted ALL cumulative risk records");
            logAction("DELETE", "Cumulative Risk", "Deleted ALL cumulative risk records");
        }
    }

    // ── Rule Engine ──────────────────────────────────────────────────────────

    /**
     * Node color based on individual record classifications:
     * - RED: if any red record OR ≥4 amber records
     * - AMBER: if >1 amber records
     * - GREEN: default (0-1 amber, 0 red)
     */
    private String calculateNodeColor(int redCount, int amberCount) {
        if (redCount >= 1 || amberCount >= 4) return "RED";
        if (amberCount > 1) return "AMBER";
        return "GREEN";
    }

    /**
     * Barrier (centre node) color:
     * - RED: if ≥1 red node OR ≥4 amber nodes
     * - AMBER: if ≥1 amber node
     * - GREEN: default
     */
    private String calculateBarrierColor(int redNodes, int amberNodes) {
        if (redNodes >= 1 || amberNodes >= 4) return "RED";
        if (amberNodes >= 1) return "AMBER";
        return "GREEN";
    }

    /**
     * Site level RAG:
     * Initial Score:
     *   GREEN: ≤1 amber barrier
     *   AMBER: 2-3 amber barriers
     *   RED: ≥4 amber OR any red barriers
     * Residual Score:
     *   GREEN: ≤2 amber barriers
     *   AMBER: 3 amber barriers
     *   RED: ≥4 amber OR any red barriers
     */
    private String calculateSiteColor(int amberBarriers, int redBarriers, boolean isInitial) {
        if (redBarriers >= 1 || amberBarriers >= 4) return "RED";
        if (isInitial) {
            if (amberBarriers >= 2) return "AMBER";
        } else {
            if (amberBarriers >= 3) return "AMBER";
        }
        return "GREEN";
    }

    // ── Excel helpers ────────────────────────────────────────────────────────

    private String getCellString(Row row, int col) {
        Cell cell = row.getCell(col);
        if (cell == null) return null;
        cell.setCellType(CellType.STRING);
        return cell.getStringCellValue().trim();
    }

    private Integer getCellInt(Row row, int col) {
        Cell cell = row.getCell(col);
        if (cell == null) return 0;
        try {
            if (cell.getCellType() == CellType.NUMERIC) return (int) cell.getNumericCellValue();
            return Integer.parseInt(cell.getStringCellValue().trim());
        } catch (Exception e) { return 0; }
    }

    private LocalDate getCellDate(Row row, int col) {
        Cell cell = row.getCell(col);
        if (cell == null) return null;
        try {
            if (cell.getCellType() == CellType.NUMERIC) return cell.getLocalDateTimeCellValue().toLocalDate();
            return null;
        } catch (Exception e) { return null; }
    }

    private void logAction(String actionType, String entityType, String description) {
        try {
            String email = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
            userRepository.findByEmail(email).ifPresent(u ->
                auditLogService.log(u.getName(), u.getEmail(),
                        u.getRole() != null ? u.getRole().getRoleName() : "UNKNOWN",
                        actionType, entityType, description)
            );
        } catch (Exception ignored) {}
    }
}
