package com.bedge.workiq.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "classification_rules")
public class ClassificationRule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "policy_key", nullable = false, unique = true, length = 120)
    private String policyKey;

    @Column(name = "rule_type", nullable = false)
    private String ruleType = "Application";

    @Column(nullable = false, length = 160)
    private String name;

    @Column(name = "target_pattern", nullable = false, length = 190)
    private String targetPattern;

    @Column(nullable = false)
    private String category = "non_work";

    @Column(name = "match_method", nullable = false, length = 80)
    private String matchMethod = "Keyword in name or hostname";

    @Column(name = "alert_threshold_minutes", nullable = false)
    private int alertThresholdMinutes = 5;

    @Column(name = "approved_training_exception", nullable = false)
    private boolean approvedTrainingException = false;

    @Column(nullable = false)
    private int version = 1;

    @Column(name = "saved_at", nullable = false)
    private LocalDateTime savedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public String getPolicyKey() { return policyKey; }
    public void setPolicyKey(String policyKey) { this.policyKey = policyKey; }
    public String getRuleType() { return ruleType; }
    public void setRuleType(String ruleType) { this.ruleType = ruleType; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getTargetPattern() { return targetPattern; }
    public void setTargetPattern(String targetPattern) { this.targetPattern = targetPattern; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getMatchMethod() { return matchMethod; }
    public void setMatchMethod(String matchMethod) { this.matchMethod = matchMethod; }
    public int getAlertThresholdMinutes() { return alertThresholdMinutes; }
    public void setAlertThresholdMinutes(int alertThresholdMinutes) { this.alertThresholdMinutes = alertThresholdMinutes; }
    public boolean isApprovedTrainingException() { return approvedTrainingException; }
    public void setApprovedTrainingException(boolean approvedTrainingException) { this.approvedTrainingException = approvedTrainingException; }
    public int getVersion() { return version; }
    public void setVersion(int version) { this.version = version; }
    public LocalDateTime getSavedAt() { return savedAt; }
    public void setSavedAt(LocalDateTime savedAt) { this.savedAt = savedAt; }
}
