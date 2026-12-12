package com.qingluan.admin.common;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.UUID;

/** 审计出口：授权变更与关键操作走 audit_change；登录事件走 audit_login。 */
@Service
public class AuditService {

    private final JdbcTemplate jdbc;

    public AuditService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void auditChange(String actorId, String actorName, String action,
                            String target, String detail) {
        jdbc.update("INSERT INTO audit_change (id, actor_id, actor_name, action, target, detail, at) "
                + "VALUES (?, ?, ?, ?, ?, ?, NOW())",
                UUID.randomUUID().toString(), actorId, actorName, action, target, detail);
    }

    public void auditLogin(String username, String displayName, String userId,
                           String ip, boolean success, String reason) {
        jdbc.update("INSERT INTO audit_login (id, username, display_name, user_id, ip, success, reason, at) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, NOW())",
                UUID.randomUUID().toString(), username, displayName, userId, ip, success, reason);
    }
}
