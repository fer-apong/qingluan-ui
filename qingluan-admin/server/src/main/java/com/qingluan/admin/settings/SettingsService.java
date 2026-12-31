package com.qingluan.admin.settings;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

import static com.qingluan.admin.common.ApiException.badRequest;

/** 业务参数档：读 / 改（后台改、即时生效、存库——切换三档第一档）。 */
@Service
public class SettingsService {

    private final JdbcTemplate jdbc;

    public SettingsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** {key: {value, label, description}} */
    public Map<String, Object> all() {
        Map<String, Object> result = new LinkedHashMap<>();
        for (Map<String, Object> row : jdbc.queryForList(
                "SELECT setting_key, setting_value, label, description FROM settings "
                        + "ORDER BY setting_key")) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("value", row.get("setting_value"));
            item.put("label", row.get("label"));
            item.put("description", row.get("description"));
            result.put((String) row.get("setting_key"), item);
        }
        return result;
    }

    public String value(String key) {
        return jdbc.queryForObject(
                "SELECT setting_value FROM settings WHERE setting_key = ?", String.class, key);
    }

    @Transactional
    public void update(Map<String, String> changes, String actorId, String actorName) {
        for (Map.Entry<String, String> entry : changes.entrySet()) {
            Integer exists = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM settings WHERE setting_key = ?", Integer.class,
                    entry.getKey());
            if (exists == null || exists == 0) {
                throw badRequest("SETTING_UNKNOWN", "参数 " + entry.getKey() + " 不存在，请刷新页面");
            }
            if ("org_name".equals(entry.getKey())) {
                String v = entry.getValue() == null ? "" : entry.getValue().trim();
                if (v.length() > 60) {
                    throw badRequest("VALIDATION_FAILED", "单位名称最长 60 字");
                }
                entry.setValue(v);
            }
            jdbc.update("UPDATE settings SET setting_value = ?, updated_at = NOW(), "
                    + "updated_by = ? WHERE setting_key = ?",
                    entry.getValue(), actorId, entry.getKey());
        }
        auditSettings(actorId, actorName, changes.keySet());
    }

    private void auditSettings(String actorId, String actorName, Iterable<String> keys) {
        StringBuilder detail = new StringBuilder();
        for (String key : keys) {
            if (detail.length() > 0) {
                detail.append("、");
            }
            detail.append(key);
        }
        jdbc.update("INSERT INTO audit_change (id, actor_id, actor_name, action, target, detail, at) "
                        + "VALUES (?, ?, ?, ?, ?, ?, NOW())",
                java.util.UUID.randomUUID().toString(), actorId, actorName,
                "变更参数", detail.toString(), null);
    }
}
