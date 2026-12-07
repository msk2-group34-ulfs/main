package com.ousl.lfs.ousl_lfs_backend.auth.service;

import com.ousl.lfs.ousl_lfs_backend.auth.dto.RegisterRequest;
import com.ousl.lfs.ousl_lfs_backend.common.util.PasswordPolicy;
import com.ousl.lfs.ousl_lfs_backend.common.util.UniversityDomainChecker;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.model.VerificationToken;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import com.ousl.lfs.ousl_lfs_backend.user.repo.VerificationTokenRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RegistrationService {
    private static final Set<String> SELF_REGISTER_ROLES = Set.of("STUDENT", "STAFF");

    private final UserRepository users;
    private final VerificationTokenRepository tokens;
    private final PasswordEncoder passwordEncoder;
    private final UniversityDomainChecker domainChecker;
    private final PasswordPolicy passwordPolicy;
    private final MailService mail;

    @Value("${ulfs.auth.tokenTtlMinutes:60}")
    long ttlMinutes;

    @Transactional
    public Long register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        domainChecker.assertAllowed(email);

        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Account with this email already exists");
        }

        String normalizedRole = resolveSelfRegisterRole(req.role(), req.universityId(), email);

        passwordPolicy.validate(req.password());

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setUniversityId(req.universityId() == null || req.universityId().isBlank()
                ? null : req.universityId().trim());
        user.setRole(normalizedRole);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setEnabled(true);
        user.setEmailNotifications(true);
        user = users.save(user);

        return user.getId();
    }

    private String resolveSelfRegisterRole(String roleRaw, String universityId, String email) {
        if (roleRaw != null && !roleRaw.isBlank()) {
            String normalized = roleRaw.trim().toUpperCase();
            if (!SELF_REGISTER_ROLES.contains(normalized)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role must be STUDENT or STAFF");
            }
            return normalized;
        }
        String uid = universityId == null ? "" : universityId.trim().toLowerCase();
        if (uid.startsWith("staff") || uid.startsWith("emp") || email.endsWith("@ou.ac.lk")) {
            return "STAFF";
        }
        return "STUDENT";
    }

    @Transactional
    public void resendVerification(String rawEmail) {
        if (rawEmail == null || rawEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email is required");
        }
        String email = rawEmail.trim().toLowerCase();
        users.findByEmail(email).ifPresent(user -> {
            if (!user.isEnabled()) {
                createAndSendToken(user);
            }
        });
    }

    @Transactional
    public void verify(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification token is required");
        }
        VerificationToken vt = tokens.findByToken(rawToken.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid verification link"));
        if (vt.isUsed() || vt.getExpiresAt().isBefore(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification link expired or already used");
        }
        User u = vt.getUser();
        u.setEnabled(true);
        vt.setUsed(true);
        users.save(u);
        tokens.save(vt);
    }

    private void createAndSendToken(User user) {
        VerificationToken vt = new VerificationToken();
        vt.setToken(UUID.randomUUID().toString());
        vt.setUser(user);
        vt.setExpiresAt(Instant.now().plus(ttlMinutes, ChronoUnit.MINUTES));
        tokens.save(vt);

        mail.sendVerificationEmail(user.getEmail(), vt.getToken());
    }
}
