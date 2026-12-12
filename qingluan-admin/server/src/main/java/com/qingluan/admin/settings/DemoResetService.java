package com.qingluan.admin.settings;

import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;

/**
 * 恢复初始数据（仅 demo；交付版此服务对应的路由不存在）。
 *
 * <p>裁定口径：一键回到「刚装完」的状态——
 * <ol>
 *   <li>作废全部会话（所有人重新登录）；</li>
 *   <li>清空业务表（FK 顺序从子到父），重跑 V900 种子脚本
 *       （日期函数相对 NOW()，锚点自然重置为恢复当天）；</li>
 *   <li>清空演示期上传的文件（data/uploads）；</li>
 *   <li>重发初始管理员口令（种子把 admin 行灌回占位哈希，发放标记
 *       已随 app_meta 清空 → AdminBootstrap.issueIfNeeded 重新生成
 *       并写文件打印——「软重装」语义）。</li>
 * </ol>
 */
@Service
public class DemoResetService {

    private final JdbcTemplate jdbc;
    private final com.qingluan.admin.bootstrap.AdminBootstrap bootstrap;

    public DemoResetService(JdbcTemplate jdbc,
                            com.qingluan.admin.bootstrap.AdminBootstrap bootstrap) {
        this.jdbc = jdbc;
        this.bootstrap = bootstrap;
    }

    /** FK 安全顺序：从子表到父表。 */
    private static final String[] CLEAN_ORDER = {
            "message_attachment", "message_recipient", "message", "file",
            "audit_login", "audit_change",
            "user_role", "role_permission", "role",
            "users", "settings", "dept", "app_meta",
    };

    @Order(0)
    @Transactional
    public void reset() throws Exception {
        for (String table : CLEAN_ORDER) {
            jdbc.update("DELETE FROM " + table);
        }
        executeSeedScript();
        cleanUploads();
        // 种子把发放标记清掉了——这里重发 admin 口令（软重装语义）
        bootstrap.issueIfNeeded();
    }

    /** 重跑 V900 种子：语句级执行（脚本无语句内分号，naive split 安全）。classpath 加载——jar 内同样可用。 */
    private void executeSeedScript() throws Exception {
        String script;
        try (var in = new org.springframework.core.io.ClassPathResource(
                "db/demo/V900__demo_seed.sql").getInputStream()) {
            script = new String(in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
        }
        for (String statement : script.split(";")) {
            String trimmed = statement.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            // 去掉纯注释语句块
            String withoutComments = trimmed.lines()
                    .filter(line -> !line.strip().startsWith("--"))
                    .reduce((a, b) -> a + "\n" + b)
                    .orElse("");
            if (!withoutComments.isBlank()) {
                jdbc.execute(withoutComments);
            }
        }
    }

    private void cleanUploads() throws Exception {
        Path uploads = Path.of("data", "uploads");
        if (!Files.exists(uploads)) {
            return;
        }
        try (var walk = Files.walk(uploads)) {
            walk.sorted(Comparator.reverseOrder())
                    .filter(path -> !path.equals(uploads))
                    .forEach(path -> {
                        try {
                            Files.deleteIfExists(path);
                        } catch (Exception ignored) {
                            // 清理尽力而为，失败不阻断重置
                        }
                    });
        }
    }
}
