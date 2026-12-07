package com.ousl.lfs.ousl_lfs_backend.auth.controller;

import com.ousl.lfs.ousl_lfs_backend.auth.dto.*;
import com.ousl.lfs.ousl_lfs_backend.auth.service.AuthService;
import com.ousl.lfs.ousl_lfs_backend.auth.service.LogoutService;
import com.ousl.lfs.ousl_lfs_backend.auth.service.PasswordResetService;
import com.ousl.lfs.ousl_lfs_backend.auth.service.RegistrationService;
import com.ousl.lfs.ousl_lfs_backend.common.util.SimpleRateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String MSG = "message";

    private final RegistrationService registrationService;
    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final SimpleRateLimiter rateLimiter;
    private final LogoutService logoutService;

    public AuthController(
            RegistrationService registrationService,
            AuthService authService,
            PasswordResetService passwordResetService,
            SimpleRateLimiter rateLimiter,
            LogoutService logoutService
    ) {
        this.registrationService = registrationService;
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.rateLimiter = rateLimiter;
        this.logoutService = logoutService;
    }

    // ---------- FR1 ----------
    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(
            @Valid @RequestBody RegisterRequest req,
            HttpServletRequest http
    ) {
        rateLimiter.check("register:" + clientIp(http));
        Long userId = registrationService.register(req);
        return ResponseEntity.ok(Map.of(
                MSG, "Account created successfully. You can now sign in.",
                "userId", String.valueOf(userId)
        ));
    }

    @GetMapping("/verify")
    public ResponseEntity<Map<String, String>> verify(@RequestParam("token") String token) {
        registrationService.verify(token);
        return ResponseEntity.ok(Map.of(MSG, "Email verified. You can now sign in."));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Map<String, String>> resendVerification(
            @Valid @RequestBody ForgotPasswordRequest req,
            HttpServletRequest http
    ) {
        rateLimiter.check("resend:" + clientIp(http));
        registrationService.resendVerification(req.email());
        return ResponseEntity.ok(Map.of(MSG, "If your account is unverified, a new verification link has been sent."));
    }

    // ---------- FR2 ----------
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest http
    ) {
        rateLimiter.check("login:" + clientIp(http));
        return ResponseEntity.ok(authService.login(req));
    }

    // ---------- FR3 ----------
    @PostMapping("/password/forgot")
    public ResponseEntity<Map<String, String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest req,
            HttpServletRequest http
    ) {
        rateLimiter.check("forgot:" + clientIp(http));
        passwordResetService.requestReset(req);
        return ResponseEntity.ok(Map.of(MSG, "If the email exists, a reset link has been sent."));
    }

    @PostMapping("/password/reset")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest req
    ) {
        passwordResetService.resetPassword(req);
        return ResponseEntity.ok(Map.of(MSG, "Password updated successfully."));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            logoutService.logout(token);
        }
        return ResponseEntity.ok(Map.of(MSG, "Logged out successfully."));
    }

    private String clientIp(HttpServletRequest req) {
        String h = req.getHeader("X-Forwarded-For");
        return (h != null && !h.isBlank()) ? h.split(",")[0].trim() : req.getRemoteAddr();
    }
}
