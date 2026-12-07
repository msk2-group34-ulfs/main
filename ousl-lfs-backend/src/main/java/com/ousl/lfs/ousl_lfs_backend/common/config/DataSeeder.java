package com.ousl.lfs.ousl_lfs_backend.common.config;

import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    @Value("${ulfs.admin.seedEmail:admin@ousl.lk}")
    private String adminEmail;

    @Value("${ulfs.admin.seedPassword:Admin@12345}")
    private String adminPassword;

    @Value("${ulfs.admin.seedName:System Administrator}")
    private String adminName;

    @Override
    public void run(String... args) {
        widenEnumColumnsIfNeeded();

        String email = adminEmail.toLowerCase();
        if (!userRepository.existsByEmail(email)) {
            User admin = new User();
            admin.setFullName(adminName);
            admin.setEmail(email);
            admin.setUniversityId("STAFF-ADMIN-001");
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole("ADMIN");
            admin.setEnabled(true);
            admin.setEmailNotifications(true);
            userRepository.save(admin);
            log.info("Seeded default ADMIN user: {}", email);
        }
    }

    private void widenEnumColumnsIfNeeded() {
        String[] statements = {
                "ALTER TABLE lost_item_reports MODIFY COLUMN category VARCHAR(64) NOT NULL",
                "ALTER TABLE lost_item_reports MODIFY COLUMN status VARCHAR(32) NOT NULL",
                "ALTER TABLE found_item_reports MODIFY COLUMN category VARCHAR(64) NOT NULL",
                "ALTER TABLE found_item_reports MODIFY COLUMN status VARCHAR(32) NOT NULL",
                "ALTER TABLE found_item_reports MODIFY COLUMN possession_status VARCHAR(32) NULL",
                "ALTER TABLE found_item_reports MODIFY COLUMN preferred_contact_method VARCHAR(32) NULL",
                "ALTER TABLE item_claims MODIFY COLUMN status VARCHAR(32) NOT NULL",
                "UPDATE users SET enabled = 1 WHERE enabled = 0"
        };
        for (String sql : statements) {
            try {
                jdbcTemplate.execute(sql);
            } catch (Exception ignored) {
                // Safe no-op if table doesn't exist yet or DB dialect differs
            }
        }
    }
}
