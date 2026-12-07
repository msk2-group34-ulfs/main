package com.ousl.lfs.ousl_lfs_backend.user.controller;

import com.ousl.lfs.ousl_lfs_backend.auth.service.MailService;
import com.ousl.lfs.ousl_lfs_backend.common.util.PasswordPolicy;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordPolicy passwordPolicy;
    private final MailService mailService;

    public record UserProfileResponse(
            Long id,
            String email,
            String fullName,
            String universityId,
            String role,
            String phone,
            boolean emailNotifications,
            boolean verified,
            Instant createdAt
    ) {
        static UserProfileResponse from(User u) {
            return new UserProfileResponse(
                    u.getId(),
                    u.getEmail(),
                    u.getFullName(),
                    u.getUniversityId(),
                    u.getRole(),
                    u.getPhone(),
                    u.isEmailNotifications(),
                    u.isEnabled(),
                    u.getCreatedAt()
            );
        }
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @Size(max = 40) String phone,
            Boolean emailNotifications
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required") String newPassword
    ) {}

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> me(Authentication auth) {
        User u = requireUser(auth);
        return ResponseEntity.ok(UserProfileResponse.from(u));
    }

    @PutMapping("/me")
    public ResponseEntity<UserProfileResponse> updateProfile(
            Authentication auth,
            @Valid @RequestBody UpdateProfileRequest req
    ) {
        User u = requireUser(auth);
        u.setFullName(req.fullName().trim());
        u.setPhone(req.phone() == null || req.phone().isBlank() ? null : req.phone().trim());
        if (req.emailNotifications() != null) {
            u.setEmailNotifications(req.emailNotifications());
        }
        userRepository.save(u);
        return ResponseEntity.ok(UserProfileResponse.from(u));
    }

    @PutMapping("/me/password")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication auth,
            @Valid @RequestBody ChangePasswordRequest req
    ) {
        User u = requireUser(auth);
        if (!passwordEncoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }
        passwordPolicy.validate(req.newPassword());
        u.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(u);
        mailService.sendPasswordChangeConfirmation(u.getEmail());
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    private User requireUser(Authentication auth) {
        String email = auth.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
