package com.bedge.workiq.repository;

import com.bedge.workiq.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface WorkIqRepositories {
    interface DepartmentRepo extends JpaRepository<Department, Long> {
        Optional<Department> findByCode(String code);
    }

    interface EmployeeRepo extends JpaRepository<Employee, Long> {
        @Query("SELECT e FROM Employee e WHERE (:q IS NULL OR LOWER(e.name) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(e.workEmail) LIKE LOWER(CONCAT('%', :q, '%'))) AND (:deptId IS NULL OR e.department.id = :deptId) AND (:status IS NULL OR e.shiftStatus = :status)")
        List<Employee> searchLive(@Param("q") String q, @Param("deptId") Long deptId, @Param("status") String status);
    }

    interface DeviceRepo extends JpaRepository<Device, Long> {
        List<Device> findByRevokedFalseOrderByLastHeartbeatDesc();
    }

    interface ShiftRepo extends JpaRepository<AttendanceShift, Long> {
        @Query("SELECT s FROM AttendanceShift s WHERE (:empId IS NULL OR s.employee.id = :empId) AND (:deptId IS NULL OR s.employee.department.id = :deptId) AND (:from IS NULL OR s.startTime >= :from) AND (:to IS NULL OR s.startTime <= :to) ORDER BY s.startTime ASC")
        List<AttendanceShift> searchShifts(@Param("empId") Long empId, @Param("deptId") Long deptId, @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
    }

    interface AwayRepo extends JpaRepository<AwayExplanation, Long> {
        List<AwayExplanation> findAllByOrderByRecordedAtAsc();
    }

    interface RuleRepo extends JpaRepository<ClassificationRule, Long> {
        Optional<ClassificationRule> findByPolicyKey(String policyKey);
        List<ClassificationRule> findByRuleTypeOrderBySavedAtDesc(String ruleType);
    }

    interface AuditRepo extends JpaRepository<AuditLog, Long> {
        List<AuditLog> findTop100ByOrderByRecordedAtDesc();
    }

    interface AdminRepo extends JpaRepository<AdminUser, Long> {
        Optional<AdminUser> findByEmailIgnoreCase(String email);
    }
}
