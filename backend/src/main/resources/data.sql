-- Seed data matching bEdge WorkIQ workspace

INSERT IGNORE INTO departments (id, name, code) VALUES
(1, 'Career Advisor', 'Career-Advisor'),
(2, 'Digital Marketing', 'Digital-Marketing'),
(3, 'Human Resource', 'Human-Resource'),
(4, 'IT & Network', 'IT-Network'),
(5, 'Management', 'MANAGEMENT'),
(6, 'Marketing', 'Marketing'),
(7, 'Software Development', 'Software-Development');

INSERT IGNORE INTO attendance_policies (id, name, shift_minutes, allowed_break_minutes, away_threshold_minutes, is_default) VALUES
(1, 'Shift Policy', 540, 30, 10, TRUE),
(2, 'Executive Flexible Policy', 480, 45, 15, FALSE);

INSERT IGNORE INTO workspace_settings (setting_key, setting_value) VALUES
('activity_collection_enabled', 'false'),
('policy_monitoring_enabled', 'false'),
('timezone', 'Asia/Kolkata');

INSERT IGNORE INTO classification_rules (id, policy_key, rule_type, name, target_pattern, category, match_method, alert_threshold_minutes, approved_training_exception, version, saved_at) VALUES
(1, 'youtube-non-work', 'Application', 'YouTube', 'YouTube', 'non_work', 'Keyword in name or hostname', 5, FALSE, 1, '2026-12-11 02:52:00');
