package com.qingluan.admin.common;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.UUID;

/** 审计出口：授权变更与关键操作走 audit_change；登录事件走 audit_login。
    变更日志记录登录名 + IP（等保可追溯：操作者唯一可辨、来源可查）。
    登录名/IP 写入时快照——账号后续被删/改名，历史记录保留当时原值。 */
@Service
public class AuditService {

    private final JdbcTemplate jdbc;

    public AuditService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void auditChange(String actorId, String actorUsername, String actorName, String ip,
                            String action, String target, String detail) {
        jdbc.update("INSERT INTO audit_change (id, actor_id, actor_username, actor_name, ip, action, target, detail, at) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())",
                UUID.randomUUID().toString(), actorId, actorUsername, actorName, ip, action, target, detail);
    }

    public void auditLogin(String username, String displayName, String userId,
                           String ip, boolean success, String reason) {
        jdbc.update("INSERT INTO audit_login (id, username, display_name, user_id, ip, success, reason, at) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, NOW())",
                UUID.randomUUID().toString(), username, displayName, userId, ip, success, reason);
    }
}
