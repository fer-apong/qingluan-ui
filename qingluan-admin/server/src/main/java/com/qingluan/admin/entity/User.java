package com.qingluan.admin.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;

import java.time.LocalDateTime;

/** 用户实体（表 users）。偏好内联四列、岗位名片字段无权限语义。 */
@TableName("users")
public class User {

    @TableId
    private String id;
    private String username;
    private String displayName;
    private String passwordHash;
    private Boolean mustChangePassword;
    private String deptId;
    private String position;
    /** enabled / disabled */
    private String status;
    private String avatarFileId;
    private String prefColorMode;
    private String prefPrimaryKind;
    private String prefPresetId;
    private String prefCustomColor;
    private LocalDateTime createdAt;
    private LocalDateTime lastLoginAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Boolean getMustChangePassword() { return mustChangePassword; }
    public void setMustChangePassword(Boolean mustChangePassword) { this.mustChangePassword = mustChangePassword; }
    public String getDeptId() { return deptId; }
    public void setDeptId(String deptId) { this.deptId = deptId; }
    public String getPosition() { return position; }
    public void setPosition(String position) { this.position = position; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getAvatarFileId() { return avatarFileId; }
    public void setAvatarFileId(String avatarFileId) { this.avatarFileId = avatarFileId; }
    public String getPrefColorMode() { return prefColorMode; }
    public void setPrefColorMode(String prefColorMode) { this.prefColorMode = prefColorMode; }
    public String getPrefPrimaryKind() { return prefPrimaryKind; }
    public void setPrefPrimaryKind(String prefPrimaryKind) { this.prefPrimaryKind = prefPrimaryKind; }
    public String getPrefPresetId() { return prefPresetId; }
    public void setPrefPresetId(String prefPresetId) { this.prefPresetId = prefPresetId; }
    public String getPrefCustomColor() { return prefCustomColor; }
    public void setPrefCustomColor(String prefCustomColor) { this.prefCustomColor = prefCustomColor; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(LocalDateTime lastLoginAt) { this.lastLoginAt = lastLoginAt; }
}
