-- MySQL 8 Schema for bEdge WorkIQ Workforce Management

CREATE TABLE IF NOT EXISTS departments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    code VARCHAR(120) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attendance_policies (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    shift_minutes INT NOT NULL DEFAULT 540,
    allowed_break_minutes INT NOT NULL DEFAULT 30,
    away_threshold_minutes INT NOT NULL DEFAULT 10,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS employees (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_code VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(160) NOT NULL,
    work_email VARCHAR(190) NOT NULL UNIQUE,
    department_id BIGINT NOT NULL,
    account_status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    shift_status ENUM('Working', 'On break', 'Off shift') NOT NULL DEFAULT 'Off shift',
    device_check_in ENUM('Recent', 'Stale', 'Unknown') NOT NULL DEFAULT 'Unknown',
    current_shift_start DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_employee_dept FOREIGN KEY (department_id) REFERENCES departments(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS devices (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    device_name VARCHAR(160) NOT NULL,
    employee_id BIGINT NOT NULL,
    check_in_status ENUM('Recent', 'Stale', 'Unknown') NOT NULL DEFAULT 'Recent',
    pairing_code VARCHAR(16) NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    last_heartbeat DATETIME NULL,
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_device_emp FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attendance_shifts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    policy_name VARCHAR(120) NOT NULL DEFAULT 'Shift Policy',
    start_time DATETIME NOT NULL,
    end_time DATETIME NULL,
    gross_minutes INT NOT NULL DEFAULT 0,
    break_minutes INT NOT NULL DEFAULT 0,
    net_minutes INT NOT NULL DEFAULT 0,
    break_overrun_minutes INT NOT NULL DEFAULT 0,
    away_minutes INT NOT NULL DEFAULT 0,
    approved_away_minutes INT NOT NULL DEFAULT 0,
    status ENUM('Open', 'Completed') NOT NULL DEFAULT 'Completed',
    CONSTRAINT fk_shift_emp FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS shift_breaks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    shift_id BIGINT NOT NULL,
    employee_id BIGINT NOT NULL,
    break_start DATETIME NOT NULL,
    break_end DATETIME NULL,
    duration_minutes INT NOT NULL DEFAULT 0,
    policy_limit_minutes INT NOT NULL DEFAULT 30,
    overrun_minutes INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_break_shift FOREIGN KEY (shift_id) REFERENCES attendance_shifts(id),
    CONSTRAINT fk_break_emp FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS timeline_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    device_name VARCHAR(160) NULL,
    details VARCHAR(255) NULL,
    event_time DATETIME NOT NULL,
    CONSTRAINT fk_timeline_emp FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS activity_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    activity_type ENUM('Application', 'Website') NOT NULL,
    activity_name VARCHAR(190) NOT NULL,
    category ENUM('Work', 'Neutral', 'Non-work', 'Unknown') NOT NULL DEFAULT 'Unknown',
    duration_minutes INT NOT NULL DEFAULT 0,
    recorded_at DATETIME NOT NULL,
    CONSTRAINT fk_activity_emp FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS policy_alerts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    rule_key VARCHAR(120) NOT NULL,
    alert_message VARCHAR(255) NOT NULL,
    non_work_minutes INT NOT NULL DEFAULT 0,
    status ENUM('open', 'acknowledged', 'dismissed', 'resolved') NOT NULL DEFAULT 'open',
    triggered_at DATETIME NOT NULL,
    CONSTRAINT fk_alert_emp FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS away_explanations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    explanation VARCHAR(255) NOT NULL DEFAULT 'Awaiting explanation',
    duration_minutes INT NOT NULL DEFAULT 15,
    recorded_at DATETIME NOT NULL,
    status ENUM('pending', 'approved', 'rejected', 'clarification') NOT NULL DEFAULT 'pending',
    reviewer_notes VARCHAR(255) NULL,
    CONSTRAINT fk_away_emp FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS classification_rules (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    policy_key VARCHAR(120) NOT NULL UNIQUE,
    rule_type ENUM('Application', 'Website') NOT NULL DEFAULT 'Application',
    name VARCHAR(160) NOT NULL,
    target_pattern VARCHAR(190) NOT NULL,
    category ENUM('work', 'neutral', 'non_work', 'unknown') NOT NULL DEFAULT 'non_work',
    match_method VARCHAR(80) NOT NULL DEFAULT 'Keyword in name or hostname',
    alert_threshold_minutes INT NOT NULL DEFAULT 5,
    approved_training_exception BOOLEAN NOT NULL DEFAULT FALSE,
    version INT NOT NULL DEFAULT 1,
    saved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    action VARCHAR(120) NOT NULL,
    target VARCHAR(160) NOT NULL,
    admin_email VARCHAR(190) NOT NULL,
    recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS workspace_settings (
    setting_key VARCHAR(80) PRIMARY KEY,
    setting_value VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS admin_users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(190) NOT NULL UNIQUE,
    role_name VARCHAR(80) NOT NULL DEFAULT 'Management',
    password_hash VARCHAR(255) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
