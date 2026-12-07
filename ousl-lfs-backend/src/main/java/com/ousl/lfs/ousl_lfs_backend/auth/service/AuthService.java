package com.ousl.lfs.ousl_lfs_backend.auth.service;

import com.ousl.lfs.ousl_lfs_backend.auth.dto.LoginRequest;
import com.ousl.lfs.ousl_lfs_backend.auth.dto.LoginResponse;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.*;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authManager;
    private final UserRepository users;
    private final JwtService jwt;

    @Value("${ulfs.jwt.expMinutes:120}")
    private long expMinutes;

    private static final int MAX_ATTEMPTS = 5;

    public LoginResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();

        var userOpt = users.findByEmail(email);

        if (userOpt.isPresent()) {
            var user = userOpt.get();
            if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
                throw new ResponseStatusException(HttpStatus.LOCKED,
                        "Account locked. Try again later or reset your password.");
            }
        }

        try {
            var token = new UsernamePasswordAuthenticationToken(email, req.password());
            var auth = authManager.authenticate(token);

            var principal = (UserPrincipal) auth.getPrincipal();
            var user = principal.getUser();

            if (req.role() != null && !req.role().isBlank() && !rolesCompatible(user.getRole(), req.role())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Selected role does not match your account role.");
            }

            user.setEnabled(true);
            user.setFailedLoginAttempts(0);
            user.setLockedUntil(null);
            users.save(user);

            String jwtToken = jwt.generateToken(user.getEmail(), user.getRole());
            return new LoginResponse(
                    user.getId(),
                    jwtToken,
                    user.getRole(),
                    user.getFullName(),
                    user.getEmail(),
                    user.getUniversityId(),
                    true,
                    expMinutes * 60
            );

        } catch (LockedException ex) {
            throw new ResponseStatusException(HttpStatus.LOCKED,
                    "Account locked. Try again later or reset your password.");
        } catch (BadCredentialsException ex) {
            if (userOpt.isPresent()) {
                var user = userOpt.get();

                int attempts = user.getFailedLoginAttempts() + 1;
                user.setFailedLoginAttempts(attempts);

                if (attempts >= MAX_ATTEMPTS) {
                    user.setLockedUntil(Instant.now().plus(30, ChronoUnit.MINUTES));
                    users.save(user);
                    throw new ResponseStatusException(HttpStatus.LOCKED,
                            "Account locked after 5 failed attempts. Use password reset or try again in 30 minutes.");
                } else {
                    users.save(user);
                    int remaining = MAX_ATTEMPTS - attempts;
                    throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                            "Invalid credentials. Remaining attempts: " + remaining);
                }
            }

            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials.");
        }
    }

    private boolean rolesCompatible(String actualRole, String requestedRole) {
        String a = actualRole == null ? "" : actualRole.trim().toUpperCase();
        String r = requestedRole.trim().toUpperCase();
        if (a.equals(r)) return true;
        return (a.equals("ADMIN") || a.equals("SYSTEM_ADMIN"))
                && (r.equals("ADMIN") || r.equals("SYSTEM_ADMIN"));
    }
}
