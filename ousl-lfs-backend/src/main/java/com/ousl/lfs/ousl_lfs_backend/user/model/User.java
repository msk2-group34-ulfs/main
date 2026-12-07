package com.ousl.lfs.ousl_lfs_backend.user.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

@Entity
@Table(name="users", uniqueConstraints = {
        @UniqueConstraint(name="uk_users_email", columnNames="email"),
})
@Getter @Setter
public class User {
    @Id
    @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;

    @Column(nullable=false) private String fullName;
    @Column(nullable=false) private String email;
    @Column(length = 64) private String universityId;
    @Column(nullable=false) private String passwordHash;
    @Column(nullable=false) private String role;
    @Column(nullable=false) private boolean enabled = false;

    @Column(length = 40)
    private String phone;

    @Column(nullable = false)
    private boolean emailNotifications = true;

    @Column(nullable = false)
    private boolean smsNotifications = false;

    @Column(length = 20, nullable = false)
    private String notificationFrequency = "IMMEDIATE"; // IMMEDIATE, DAILY, WEEKLY

    @Column(length = 10)
    private String quietHoursStart = "22:00";

    @Column(length = 10)
    private String quietHoursEnd = "07:00";

    @Column(nullable = false)
    private boolean mutedTemporarily = false;

    @Column(nullable = false) private int failedLoginAttempts = 0;

    private Instant lockedUntil;

    @CreationTimestamp
    private Instant createdAt;
}
