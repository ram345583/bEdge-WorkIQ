package com.bedge.workiq.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "attendance_shifts")
public class AttendanceShift {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "policy_name", nullable = false)
    private String policyName = "Shift Policy";

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time")
    private LocalDateTime endTime;

    @Column(name = "gross_minutes", nullable = false)
    private int grossMinutes;

    @Column(name = "break_minutes", nullable = false)
    private int breakMinutes;

    @Column(name = "net_minutes", nullable = false)
    private int netMinutes;

    @Column(name = "break_overrun_minutes", nullable = false)
    private int breakOverrunMinutes;

    @Column(name = "away_minutes", nullable = false)
    private int awayMinutes;

    @Column(name = "approved_away_minutes", nullable = false)
    private int approvedAwayMinutes;

    @Column(nullable = false)
    private String status = "Completed";

    public Long getId() { return id; }
    public Employee getEmployee() { return employee; }
    public void setEmployee(Employee employee) { this.employee = employee; }
    public String getPolicyName() { return policyName; }
    public void setPolicyName(String policyName) { this.policyName = policyName; }
    public LocalDateTime getStartTime() { return startTime; }
    public void setStartTime(LocalDateTime startTime) { this.startTime = startTime; }
    public LocalDateTime getEndTime() { return endTime; }
    public void setEndTime(LocalDateTime endTime) { this.endTime = endTime; }
    public int getGrossMinutes() { return grossMinutes; }
    public void setGrossMinutes(int grossMinutes) { this.grossMinutes = grossMinutes; }
    public int getBreakMinutes() { return breakMinutes; }
    public void setBreakMinutes(int breakMinutes) { this.breakMinutes = breakMinutes; }
    public int getNetMinutes() { return netMinutes; }
    public void setNetMinutes(int netMinutes) { this.netMinutes = netMinutes; }
    public int getBreakOverrunMinutes() { return breakOverrunMinutes; }
    public void setBreakOverrunMinutes(int breakOverrunMinutes) { this.breakOverrunMinutes = breakOverrunMinutes; }
    public int getAwayMinutes() { return awayMinutes; }
    public void setAwayMinutes(int awayMinutes) { this.awayMinutes = awayMinutes; }
    public int getApprovedAwayMinutes() { return approvedAwayMinutes; }
    public void setApprovedAwayMinutes(int approvedAwayMinutes) { this.approvedAwayMinutes = approvedAwayMinutes; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
