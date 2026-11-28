package com.example.safetyproject.config;

import com.example.safetyproject.entity.Permission;
import com.example.safetyproject.entity.Role;
import com.example.safetyproject.entity.Site;
import com.example.safetyproject.entity.TopEvent;
import com.example.safetyproject.entity.User;
import com.example.safetyproject.repository.BarrierRepository;
import com.example.safetyproject.repository.PermissionRepository;
import com.example.safetyproject.repository.RoleRepository;
import com.example.safetyproject.repository.SiteRepository;
import com.example.safetyproject.repository.TopEventRepository;
import com.example.safetyproject.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

/**
 * Seeds the database with default data on first startup.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final TopEventRepository topEventRepository;
    private final SiteRepository siteRepository;
    private final BarrierRepository barrierRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        seedPermissions();
        seedRoles();
        seedTopEvent();
        seedSites();
        seedSuperAdmin();
        log.info("Data initialization complete.");
    }

    private void seedPermissions() {
        List.of("DENY", "READ_ONLY", "READ_WRITE").forEach(name -> {
            if (permissionRepository.findByPermissionName(name).isEmpty()) {
                permissionRepository.save(Permission.builder().permissionName(name).build());
                log.info("Created permission: {}", name);
            }
        });
    }

    private void seedRoles() {
        Permission readWrite = permissionRepository.findByPermissionName("READ_WRITE").orElseThrow();
        Permission readOnly  = permissionRepository.findByPermissionName("READ_ONLY").orElseThrow();

        createRoleIfAbsent("SUPER_ADMIN", Set.of(readWrite));
        createRoleIfAbsent("ADMIN",       Set.of(readWrite));
        createRoleIfAbsent("RESPONSIBLE", Set.of(readWrite));
        createRoleIfAbsent("VIEWER",      Set.of(readOnly));
    }

    private void createRoleIfAbsent(String name, Set<Permission> permissions) {
        if (roleRepository.findByRoleName(name).isEmpty()) {
            roleRepository.save(Role.builder()
                    .roleName(name)
                    .permissions(permissions)
                    .build());
            log.info("Created role: {}", name);
        }
    }

    private void seedTopEvent() {
        if (topEventRepository.findByName("LOPC").isEmpty()) {
            topEventRepository.save(TopEvent.builder()
                    .name("LOPC")
                    .description("Loss Of Primary Containment - Central top event of the Bow-Tie analysis")
                    .build());
            log.info("Created top event: LOPC");
        }
    }

    private void seedSites() {
        List.of(
            new String[]{"HANNIBAL TERMINAL", "Hannibal Gas Terminal - Main processing facility"},
            new String[]{"HASDRUBAL PLATFORM", "Hasdrubal Offshore Platform - Gas & condensate production"},
            new String[]{"HASDRUBAL TERMINAL", "Hasdrubal Onshore Terminal - Gas processing & export"},
            new String[]{"GABES LPG STORAGE", "Gabes LPG Storage Facility - Liquefied petroleum gas storage"},
            new String[]{"MISKAR PLATFORM", "Miskar Offshore Platform - Gas production"}
        ).forEach(site -> {
            if (siteRepository.findByName(site[0]).isEmpty()) {
                siteRepository.save(Site.builder()
                        .name(site[0])
                        .description(site[1])
                        .build());
                log.info("Created site: {}", site[0]);
            }
        });

        // Assign existing barriers without a site to HANNIBAL TERMINAL
        assignOrphanBarriersToDefaultSite();
        // Duplicate barriers for other sites
        duplicateBarriersForAllSites();
    }

    private void assignOrphanBarriersToDefaultSite() {
        siteRepository.findByName("HANNIBAL TERMINAL").ifPresent(defaultSite -> {
            // Assign barriers without site
            List<com.example.safetyproject.entity.Barrier> orphanBarriers =
                barrierRepository.findAll().stream()
                    .filter(b -> b.getSite() == null)
                    .toList();
            for (com.example.safetyproject.entity.Barrier b : orphanBarriers) {
                b.setSite(defaultSite);
                barrierRepository.save(b);
            }
            if (!orphanBarriers.isEmpty()) {
                log.info("Assigned {} orphan barriers to HANNIBAL TERMINAL", orphanBarriers.size());
            }

            // Fix barrier names that don't match standard names
            barrierRepository.findBySiteSiteId(defaultSite.getSiteId()).forEach(b -> {
                String original = b.getName();
                String trimmed = original != null ? original.trim() : "";
                // Fix trailing/leading spaces
                if (!trimmed.equals(original)) {
                    b.setName(trimmed);
                    barrierRepository.save(b);
                    log.info("Trimmed barrier name: '{}' → '{}'", original, trimmed);
                }
                // Fix "Civil Structures" → "Civil Structure"
                if (trimmed.equalsIgnoreCase("Civil Structures")) {
                    b.setName("Civil Structure");
                    barrierRepository.save(b);
                    log.info("Fixed barrier name: 'Civil Structures' → 'Civil Structure'");
                }
            });

            // Assign users without site
            List<com.example.safetyproject.entity.User> orphanUsers =
                userRepository.findAll().stream()
                    .filter(u -> u.getSite() == null)
                    .toList();
            for (com.example.safetyproject.entity.User u : orphanUsers) {
                u.setSite(defaultSite);
                userRepository.save(u);
            }
            if (!orphanUsers.isEmpty()) {
                log.info("Assigned {} orphan users to HANNIBAL TERMINAL", orphanUsers.size());
            }
        });
    }

    private void duplicateBarriersForAllSites() {
        // The 27 standard barriers that every site should have
        String[][] STANDARD_BARRIERS = {
            // {name, type}
            {"Alarm and Operator Intervention", "PREVENTIVE"},
            {"Trip Systems", "PREVENTIVE"},
            {"Emergency Response", "MITIGATION"},
            {"Seals On Rotating Equipment", "PREVENTIVE"},
            {"CUI External Corrosion", "PREVENTIVE"},
            {"Inspection Internal Corrosion", "PREVENTIVE"},
            {"Management Of Change(Mechanical)", "PREVENTIVE"},
            {"Isolation Of Equipment", "PREVENTIVE"},
            {"Permit To Work", "PREVENTIVE"},
            {"Panel Monitoring & Intervention", "PREVENTIVE"},
            {"Inerting Equipment", "PREVENTIVE"},
            {"Preventive Maintenance", "PREVENTIVE"},
            {"Maintenance triggered by inspection", "PREVENTIVE"},
            {"Control Loops", "PREVENTIVE"},
            {"Use Of Procedure", "PREVENTIVE"},
            {"Pipe Fitting", "PREVENTIVE"},
            {"CR alarm-Operating Window design", "PREVENTIVE"},
            {"Leak testing at start-up", "PREVENTIVE"},
            {"Relief Valves", "PREVENTIVE"},
            {"Operator round for leak detection", "MITIGATION"},
            {"Fire & Gas Detection", "MITIGATION"},
            {"Shutdown Systems", "MITIGATION"},
            {"Earthing Of Equipment", "MITIGATION"},
            {"Control of Ignition Sources", "MITIGATION"},
            {"Fire Fighting", "MITIGATION"},
            {"Civil Structure", "MITIGATION"},
            {"Facility Siting", "MITIGATION"},
        };

        List<String> otherSites = List.of(
            "HASDRUBAL PLATFORM", "HASDRUBAL TERMINAL", "GABES LPG STORAGE", "MISKAR PLATFORM"
        );

        for (String siteName : otherSites) {
            siteRepository.findByName(siteName).ifPresent(site -> {
                // Check if this site already has barriers
                List<com.example.safetyproject.entity.Barrier> existing =
                    barrierRepository.findBySiteSiteId(site.getSiteId());
                if (!existing.isEmpty()) return; // Already has barriers

                for (String[] b : STANDARD_BARRIERS) {
                    barrierRepository.save(com.example.safetyproject.entity.Barrier.builder()
                        .name(b[0])
                        .type(b[1])
                        .status("EFFECTIVE")
                        .riskPercentage(0f)
                        .colorCode("GREEN")
                        .site(site)
                        .build());
                }
                log.info("Created {} barriers for site: {}", STANDARD_BARRIERS.length, siteName);
            });
        }
    }

    /**
     * Create the default SUPER_ADMIN account if it doesn't exist.
     * Credentials are read from environment variables so they are never
     * committed to the repository:
     *   SUPER_ADMIN_EMAIL    (default: admin@localhost)
     *   SUPER_ADMIN_PASSWORD (default: ChangeMe@123 — must be changed after first login)
     */
    private void seedSuperAdmin() {
        String superAdminEmail = System.getenv().getOrDefault("SUPER_ADMIN_EMAIL", "admin@localhost");
        String superAdminPassword = System.getenv().getOrDefault("SUPER_ADMIN_PASSWORD", "ChangeMe@123");
        if (userRepository.findByEmail(superAdminEmail).isPresent()) {
            return; // Already exists
        }

        Role superAdminRole = roleRepository.findByRoleName("SUPER_ADMIN")
                .orElseThrow(() -> new RuntimeException("SUPER_ADMIN role not found"));

        Site hannibal = siteRepository.findByName("HANNIBAL TERMINAL").orElse(null);

        User superAdmin = User.builder()
                .name("Super Admin")
                .email(superAdminEmail)
                .password(passwordEncoder.encode(superAdminPassword))
                .role(superAdminRole)
                .site(hannibal)
                .status("ACTIVE")
                .locked(false)
                .failedLoginAttempts(0)
                .build();

        userRepository.save(superAdmin);
        log.info("Created SUPER_ADMIN account: {}", superAdminEmail);
    }
}
