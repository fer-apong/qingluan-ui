package com.qingluan.admin.dashboard;

import com.qingluan.admin.common.ApiException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 工作台：平台事实速览聚合一条。内容按查看者权限点裁剪（审计/设置块）。 */
@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final JdbcTemplate jdbc;

    public DashboardController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private String currentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    private boolean hasAuthority(String userId, String permission) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM role_permission rp "
                        + "JOIN user_role ur ON ur.role_id = rp.role_id "
                        + "WHERE ur.user_id = ? AND rp.permission = ?", Integer.class,
                userId, permission);
        return count != null && count > 0;
    }

    private List<Map<String, Object>> recentLogins(int limit) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT username, display_name, ip, success, reason, at FROM audit_login "
                        + "ORDER BY at DESC LIMIT ?", limit);
        List<Map<String, Object>> items = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("username", row.get("username"));
            item.put("displayName", row.get("display_name"));
            item.put("ip", row.get("ip"));
            item.put("success", Boolean.TRUE.equals(row.get("success")));
            item.put("reason", row.get("reason"));
            item.put("at", row.get("at") == null ? null : row.get("at").toString());
            items.add(item);
        }
        return items;
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        String userId = currentUserId();

        long users = count("users");
        long roles = count("role");
        long depts = count("dept");

        Map<String, Object> counts = new LinkedHashMap<>();
        counts.put("users", users);
        counts.put("roles", roles);
        counts.put("depts", depts);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("counts", counts);
        // 审计块按权限裁剪：有 page:audit 的角色看全站最近登录，否则不给
        if (hasAuthority(userId, "page:audit")) {
            body.put("recentLogins", recentLogins(5));
        } else {
            body.put("recentLogins", List.of());
        }
        // 参数速览按权限裁剪：有 page:settings 才给
        if (hasAuthority(userId, "page:settings")) {
            Map<String, Object> overview = new LinkedHashMap<>();
            for (Map<String, Object> row : jdbc.queryForList(
                    "SELECT setting_key, setting_value, label FROM settings ORDER BY setting_key")) {
                overview.put(row.get("setting_key") + "",
                        Map.of("value", row.get("setting_value") + "", "label", row.get("label") + ""));
            }
            body.put("settingsOverview", overview);
        } else {
            body.put("settingsOverview", Map.of());
        }
        return body;
    }

    private long count(String table) {
        Long count = jdbc.queryForObject("SELECT COUNT(*) FROM " + table, Long.class);
        return count == null ? 0 : count;
    }
}
