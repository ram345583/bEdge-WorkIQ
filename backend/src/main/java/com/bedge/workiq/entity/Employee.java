package com.bedge.workiq.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "employees")
public class Employee {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_code", nullable = false, unique = true, length = 32)
    private String employeeCode;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(name = "work_email", nullable = false, unique = true, length = 190)
    private String workEmail;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @Column(name = "account_status", nullable = false)
    private String accountStatus = "Active";

    @Column(name = "shift_status", nullable = false)
    private String shiftStatus = "Off shift";

    @Column(name = "device_check_in", nullable = false)
    private String deviceCheckIn = "Unknown";

    @Column(name = "current_shift_start")
    private LocalDateTime currentShiftStart;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEmployeeCode() { return employeeCode; }
    public void setEmployeeCode(String employeeCode) { this.employeeCode = employeeCode; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getWorkEmail() { return workEmail; }
    public void setWorkEmail(String workEmail) { this.workEmail = workEmail; }
    public Department getDepartment() { return department; }
    public void setDepartment(Department department) { this.department = department; }
    public String getAccountStatus() { return accountStatus; }
    public void setAccountStatus(String accountStatus) { this.accountStatus = accountStatus; }
    public String getShiftStatus() { return shiftStatus; }
    public void setShiftStatus(String shiftStatus) { this.shiftStatus = shiftStatus; }
    public String getDeviceCheckIn() { return deviceCheckIn; }
    public void setDeviceCheckIn(String deviceCheckIn) { this.deviceCheckIn = deviceCheckIn; }
    public LocalDateTime getCurrentShiftStart() { return currentShiftStart; }
    public void setCurrentShiftStart(LocalDateTime currentShiftStart) { this.currentShiftStart = currentShiftStart; }
}
