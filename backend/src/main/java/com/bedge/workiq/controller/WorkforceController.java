package com.bedge.workiq.controller;

import com.bedge.workiq.entity.*;
import com.bedge.workiq.repository.WorkIqRepositories.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class WorkforceController {
    private final DepartmentRepo departmentRepo;
    private final EmployeeRepo employeeRepo;
    private final DeviceRepo deviceRepo;
    private final ShiftRepo shiftRepo;
    private final AwayRepo awayRepo;
    private final RuleRepo ruleRepo;
    private final AuditRepo auditRepo;
    private final SecureRandom random = new SecureRandom();

    public WorkforceController(
            DepartmentRepo departmentRepo,
            EmployeeRepo employeeRepo,
            DeviceRepo deviceRepo,
            ShiftRepo shiftRepo,
            AwayRepo awayRepo,
            RuleRepo ruleRepo,
            AuditRepo auditRepo) {
        this.departmentRepo = departmentRepo;
        this.employeeRepo = employeeRepo;
        this.deviceRepo = deviceRepo;
        this.shiftRepo = shiftRepo;
        this.awayRepo = awayRepo;
        this.ruleRepo = ruleRepo;
        this.auditRepo = auditRepo;
    }

    private void recordAudit(String action, String target, Authentication auth) {
        AuditLog log = new AuditLog();
        log.setAction(action);
        log.setTarget(target);
        log.setAdminEmail(auth != null ? auth.getName() : "system");
        auditRepo.save(log);
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        List<Employee> activeEmployees = employeeRepo.findAll().stream()
                .filter(e -> "Active".equals(e.getAccountStatus()))
                .toList();
        long working = activeEmployees.stream().filter(e -> "Working".equals(e.getShiftStatus())).count();
        long onBreak = activeEmployees.stream().filter(e -> "On break".equals(e.getShiftStatus())).count();
        long offShift = activeEmployees.stream().filter(e -> "Off shift".equals(e.getShiftStatus())).count();
        return Map.of(
                "totalEmployees", activeEmployees.size(),
                "working", working,
                "onBreak", onBreak,
                "offShift", offShift,
                "updatedAt", LocalDateTime.now().toString());
    }

    @GetMapping("/employees")
    public List<Employee> listEmployees(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String status) {
        return employeeRepo.searchLive(
                (q != null && !q.isBlank()) ? q.trim() : null,
                departmentId,
                (status != null && !status.isBlank()) ? status : null);
    }

    @PostMapping("/employees")
    public ResponseEntity<Employee> createEmployee(@RequestBody Map<String, Object> body, Authentication auth) {
        Department dept = departmentRepo.findById(Long.valueOf(body.get("departmentId").toString()))
                .orElseThrow();
        Employee emp = new Employee();
        emp.setName(body.get("name").toString().trim());
        emp.setEmployeeCode(body.get("employeeCode").toString().trim());
        emp.setWorkEmail(body.get("workEmail").toString().trim().toLowerCase());
        emp.setDepartment(dept);
        Employee saved = employeeRepo.save(emp);
        recordAudit("employee created", "employee #" + saved.getId(), auth);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/departments")
    public List<Department> listDepartments() {
        return departmentRepo.findAll();
    }

    @PostMapping("/departments")
    public Department createDepartment(@RequestBody Map<String, String> body, Authentication auth) {
        Department dept = new Department();
        dept.setName(body.get("name").trim());
        dept.setCode(body.get("code").trim());
        Department saved = departmentRepo.save(dept);
        recordAudit("department created", "department", auth);
        return saved;
    }

    @PutMapping("/departments/{id}")
    public Department renameDepartment(@PathVariable Long id, @RequestBody Map<String, String> body, Authentication auth) {
        Department dept = departmentRepo.findById(id).orElseThrow();
        dept.setName(body.get("name").trim());
        if (body.containsKey("code")) {
            dept.setCode(body.get("code").trim());
        }
        Department saved = departmentRepo.save(dept);
        recordAudit("department renamed", "department #" + saved.getId(), auth);
        return saved;
    }

    @GetMapping("/devices")
    public List<Device> listDevices() {
        return deviceRepo.findByRevokedFalseOrderByLastHeartbeatDesc();
    }

    @PostMapping("/devices/enroll")
    public Device enrollDevice(@RequestBody Map<String, Object> body, Authentication auth) {
        Employee emp = employeeRepo.findById(Long.valueOf(body.get("employeeId").toString())).orElseThrow();
        Device device = new Device();
        device.setEmployee(emp);
        device.setDeviceName(body.get("deviceName").toString().trim());
        device.setCheckInStatus("Recent");
        device.setLastHeartbeat(LocalDateTime.now());
        device.setPairingCode(String.format("%06d", random.nextInt(1_000_000)));
        Device saved = deviceRepo.save(device);
        recordAudit("device enrollment issued", "employee #" + emp.getId(), auth);
        return saved;
    }

    @PostMapping("/devices/{id}/revoke")
    public ResponseEntity<?> revokeDevice(@PathVariable Long id, Authentication auth) {
        Device device = deviceRepo.findById(id).orElseThrow();
        device.setRevoked(true);
        deviceRepo.save(device);
        recordAudit("device revoked", "device #" + id, auth);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @GetMapping("/attendance")
    public List<AttendanceShift> attendance(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) Long departmentId) {
        return shiftRepo.searchShifts(employeeId, departmentId, null, null);
    }

    @GetMapping("/away-reviews")
    public List<AwayExplanation> awayReviews() {
        return awayRepo.findAllByOrderByRecordedAtAsc();
    }

    @PutMapping("/away-reviews/{id}")
    public AwayExplanation updateAwayReview(@PathVariable Long id, @RequestBody Map<String, String> body, Authentication auth) {
        AwayExplanation item = awayRepo.findById(id).orElseThrow();
        if (body.containsKey("status")) item.setStatus(body.get("status"));
        if (body.containsKey("explanation")) item.setExplanation(body.get("explanation"));
        if (body.containsKey("reviewerNotes")) item.setReviewerNotes(body.get("reviewerNotes"));
        AwayExplanation saved = awayRepo.save(item);
        recordAudit("away explanation reviewed", "away #" + id, auth);
        return saved;
    }

    @GetMapping("/policies")
    public List<ClassificationRule> listPolicies(@RequestParam(defaultValue = "Application") String ruleType) {
        return ruleRepo.findByRuleTypeOrderBySavedAtDesc(ruleType);
    }

    @GetMapping("/audit-logs")
    public List<AuditLog> listAuditLogs() {
        return auditRepo.findTop100ByOrderByRecordedAtDesc();
    }
}
