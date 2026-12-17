package com.bedge.workiq.controller;

import com.bedge.workiq.entity.AdminUser;
import com.bedge.workiq.entity.AuditLog;
import com.bedge.workiq.repository.WorkIqRepositories.*;
import com.bedge.workiq.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AdminRepo adminRepo;
    private final AuditRepo auditRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final String defaultEmail;
    private final String initialPasscode;

    public AuthController(
            AdminRepo adminRepo,
            AuditRepo auditRepo,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            @Value("${workiq.admin.default-email:vinod.mishra@bedgetechinc.com}") String defaultEmail,
            @Value("${workiq.admin.initial-passcode:}") String initialPasscode) {
        this.adminRepo = adminRepo;
        this.auditRepo = auditRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.defaultEmail = defaultEmail;
        this.initialPasscode = initialPasscode;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        boolean hasAdmin = adminRepo.count() > 0 || (initialPasscode != null && !initialPasscode.isBlank());
        return Map.of("needsSetup", !hasAdmin, "defaultEmail", defaultEmail);
    }

    @PostMapping("/setup")
    public ResponseEntity<?> setup(@RequestBody Map<String, String> body) {
        if (adminRepo.count() > 0 || (initialPasscode != null && !initialPasscode.isBlank())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Workspace admin is already configured"));
        }
        String email = body.getOrDefault("email", defaultEmail).trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        if (password.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters"));
        }
        AdminUser admin = new AdminUser();
        admin.setEmail(email);
        admin.setRoleName("Management");
        admin.setPasswordHash(passwordEncoder.encode(password));
        adminRepo.save(admin);

        String token = jwtService.generateToken(admin.getEmail(), admin.getRoleName());
        return ResponseEntity.ok(Map.of(
                "token", token,
                "user", Map.of("email", admin.getEmail(), "role", admin.getRoleName())));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        var existing = adminRepo.findByEmailIgnoreCase(email);
        if (existing.isPresent() && passwordEncoder.matches(password, existing.get().getPasswordHash())) {
            AdminUser admin = existing.get();
            String token = jwtService.generateToken(admin.getEmail(), admin.getRoleName());
            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "user", Map.of("email", admin.getEmail(), "role", admin.getRoleName())));
        }
        if (initialPasscode != null && !initialPasscode.isBlank()
                && email.equalsIgnoreCase(defaultEmail) && initialPasscode.equals(password)) {
            String token = jwtService.generateToken(defaultEmail, "Management");
            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "user", Map.of("email", defaultEmail, "role", "Management")));
        }
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid work email or password"));
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> body, Authentication auth) {
        String currentPassword = body.getOrDefault("currentPassword", "");
        String newPassword = body.getOrDefault("newPassword", "");
        if (newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "New password must be at least 6 characters"));
        }
        String email = auth.getName();
        AdminUser admin = adminRepo.findByEmailIgnoreCase(email).orElse(null);
        if (admin == null || !passwordEncoder.matches(currentPassword, admin.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Current password is incorrect"));
        }
        admin.setPasswordHash(passwordEncoder.encode(newPassword));
        adminRepo.save(admin);

        AuditLog log = new AuditLog();
        log.setAction("password updated");
        log.setTarget("account");
        log.setAdminEmail(email);
        auditRepo.save(log);

        return ResponseEntity.ok(Map.of("ok", true));
    }
}
