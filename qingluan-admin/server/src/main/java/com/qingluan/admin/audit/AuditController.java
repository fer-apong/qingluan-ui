package com.qingluan.admin.audit;

import com.qingluan.admin.common.ApiException;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 审计接口（契约 audit.yaml）：等保最小闭环的查看与导出。不可删改 = 应用层无删改接口。 */
@RestController
@RequestMapping("/api/audit")
public class AuditController {

    private final JdbcTemplate jdbc;

    public AuditController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private long page(String page) {
        try {
            long p = Long.parseLong(page == null ? "1" : page);
            return Math.max(1, p);
        } catch (NumberFormatException e) {
            return 1;
        }
    }

    private long size(String size) {
        try {
            long s = Long.parseLong(size == null ? "20" : size);
            return Math.min(200, Math.max(1, s));
        } catch (NumberFormatException e) {
            return 20;
        }
    }

    /** 时间档（days）：只返回最近 N 天。缺省/非法/非正 = 不限时间。
        截止时间在 Java 侧算好以参数下发——SQL 里不写 NOW() 变体，
        H2（演示）与生产库方言无关。 */
    private java.util.List<Object> daysFilter(String days, java.util.List<Object> where,
                                              StringBuilder sql) {
        if (days == null || days.isBlank()) {
            return where;
        }
        try {
            long d = Long.parseLong(days);
            if (d <= 0) {
                return where;
            }
            java.sql.Timestamp cutoff = java.sql.Timestamp.valueOf(
                    java.time.LocalDateTime.now().minusDays(d));
            sql.append(" AND at >= ? ");
            where.add(cutoff);
        } catch (NumberFormatException e) {
            /* 非法 days 静默忽略 = 不限时间（与 page/size 的容错同口径） */
        }
        return where;
    }

    private Map<String, Object> pageResult(List<Map<String, Object>> list,
                                           long total, long page, long size) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("list", list);
        body.put("total", total);
        body.put("page", page);
        body.put("size", size);
        return body;
    }

    private long total(String sql, Object... args) {
        Long count = jdbc.queryForObject(sql, Long.class, args);
        return count == null ? 0 : count;
    }

    @GetMapping("/logins")
    @PreAuthorize("hasAuthority('page:audit')")
    public Map<String, Object> logins(@RequestParam(defaultValue = "1") String page,
                                      @RequestParam(defaultValue = "20") String size,
                                      @RequestParam(required = false) Boolean success,
                                      @RequestParam(required = false) String keyword,
                                      @RequestParam(required = false) String days) {
        long p = page(page);
        long s = size(size);

        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        java.util.List<Object> args = new java.util.ArrayList<>();
        if (success != null) {
            where.append(" AND success = ? ");
            args.add(success);
        }
        if (keyword != null && !keyword.isBlank()) {
            where.append(" AND (username LIKE ? OR display_name LIKE ?) ");
            args.add("%" + keyword + "%");
            args.add("%" + keyword + "%");
        }
        daysFilter(days, args, where);

        long total = total("SELECT COUNT(*) FROM audit_login" + where, args.toArray());
        List<Object> queryArgs = new java.util.ArrayList<>(args);
        queryArgs.add(s);
        queryArgs.add((p - 1) * s);
        List<Map<String, Object>> list = jdbc.queryForList(
                "SELECT id, username, display_name, ip, success, reason, at FROM audit_login"
                        + where + " ORDER BY at DESC LIMIT ? OFFSET ?", queryArgs.toArray());

        List<Map<String, Object>> items = list.stream().map(row -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", row.get("id"));
            item.put("username", row.get("username"));
            item.put("displayName", row.get("display_name"));
            item.put("ip", row.get("ip"));
            item.put("success", Boolean.TRUE.equals(row.get("success")));
            item.put("reason", row.get("reason"));
            item.put("at", row.get("at") == null ? null : row.get("at").toString());
            return item;
        }).toList();
        return pageResult(items, total, p, s);
    }

    @GetMapping("/changes")
    @PreAuthorize("hasAuthority('page:audit')")
    public Map<String, Object> changes(@RequestParam(defaultValue = "1") String page,
                                       @RequestParam(defaultValue = "20") String size,
                                       @RequestParam(required = false) String keyword,
                                       @RequestParam(required = false) String days) {
        long p = page(page);
        long s = size(size);

        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        java.util.List<Object> args = new java.util.ArrayList<>();
        if (keyword != null && !keyword.isBlank()) {
            where.append(" AND (actor_name LIKE ? OR target LIKE ? OR action LIKE ?) ");
            args.add("%" + keyword + "%");
            args.add("%" + keyword + "%");
            args.add("%" + keyword + "%");
        }
        daysFilter(days, args, where);

        long total = total("SELECT COUNT(*) FROM audit_change" + where, args.toArray());
        List<Object> queryArgs = new java.util.ArrayList<>(args);
        queryArgs.add(s);
        queryArgs.add((p - 1) * s);
        List<Map<String, Object>> list = jdbc.queryForList(
                "SELECT id, actor_id, actor_username, actor_name, ip, action, target, detail, at FROM audit_change"
                        + where + " ORDER BY at DESC LIMIT ? OFFSET ?", queryArgs.toArray());

        List<Map<String, Object>> items = list.stream().map(row -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", row.get("id"));
            item.put("actor", Map.of(
                    "id", row.get("actor_id") == null ? "" : row.get("actor_id").toString(),
                    "displayName", row.get("actor_name") == null ? "" : row.get("actor_name").toString()));
            item.put("actorUsername", row.get("actor_username"));
            item.put("ip", row.get("ip"));
            item.put("action", row.get("action"));
            item.put("target", row.get("target"));
            item.put("detail", row.get("detail"));
            item.put("at", row.get("at") == null ? null : row.get("at").toString());
            return item;
        }).toList();
        return pageResult(items, total, p, s);
    }

    /** CSV 导出（等保「支持导出备份」）：UTF-8 带 BOM，Excel 直开不乱码。
        跟随前端当前筛选（关键词/结果/时间档）——筛了 30 天失败记录却导出
        全量历史，导出与所见不一致在审计场景是硬伤。 */
    @GetMapping("/export")
    @PreAuthorize("hasAuthority('audit:export')")
    public void export(@RequestParam String type,
                       @RequestParam(required = false) String days,
                       @RequestParam(required = false) String keyword,
                       @RequestParam(required = false) Boolean success,
                       HttpServletResponse response) throws Exception {
        if (!"logins".equals(type) && !"changes".equals(type)) {
            throw ApiException.badRequest("VALIDATION_FAILED", "导出类型只支持 logins 或 changes");
        }
        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        java.util.List<Object> args = new java.util.ArrayList<>();
        daysFilter(days, args, where);
        if (success != null) {
            where.append(" AND success = ? ");
            args.add(success);
        }
        if (keyword != null && !keyword.isBlank()) {
            where.append(" AND (username LIKE ? OR display_name LIKE ? OR actor_name LIKE ? OR target LIKE ? OR action LIKE ?) ");
            args.add("%" + keyword + "%");
            args.add("%" + keyword + "%");
            args.add("%" + keyword + "%");
            args.add("%" + keyword + "%");
            args.add("%" + keyword + "%");
        }
        String loginSql = "SELECT at, username, display_name, ip, success, reason FROM audit_login" + where + " ORDER BY at ASC";
        String changeSql = "SELECT at, actor_username, actor_name, ip, action, target, detail FROM audit_change" + where + " ORDER BY at ASC";

        response.setContentType("text/csv;charset=UTF-8");
        response.setHeader("Content-Disposition",
                "attachment; filename=audit-" + type + "-" + java.time.LocalDate.now() + ".csv");
        try (var writer = new java.io.PrintWriter(
                new java.io.OutputStreamWriter(response.getOutputStream(), java.nio.charset.StandardCharsets.UTF_8))) {
            writer.write('\ufeff');
            if ("logins".equals(type)) {
                writer.println("时间,用户名,姓名,IP,结果,原因");
                for (Map<String, Object> row : jdbc.queryForList(loginSql, args.toArray())) {
                    writer.println(csvLine(csv(row.get("at") == null ? "" : row.get("at").toString()),
                            csv(row.get("username")), csv(row.get("display_name")),
                            csv(row.get("ip")), Boolean.TRUE.equals(row.get("success")) ? "成功" : "失败",
                            csv(row.get("reason"))));
                }
            } else {
                writer.println("时间,登录名,操作人,IP,动作,对象,详情");
                for (Map<String, Object> row : jdbc.queryForList(changeSql, args.toArray())) {
                    writer.println(csvLine(csv(row.get("at") == null ? "" : row.get("at").toString()),
                            csv(row.get("actor_username")), csv(row.get("actor_name")), csv(row.get("ip")), csv(row.get("action")),
                            csv(row.get("target")), csv(row.get("detail"))));
                }
            }
            writer.flush();
        }
    }

    private String csvLine(String... cells) {
        return String.join(",", cells);
    }

    /** CSV 单元格转义：含逗号 / 引号 / 换行时加引号并翻倍内部引号。 */
    private String csv(Object value) {
        String text = value == null ? "" : value.toString();
        if (text.contains(",") || text.contains("\"") || text.contains("\n")) {
            return "\"" + text.replace("\"", "\"\"") + "\"";
        }
        return text;
    }
}
