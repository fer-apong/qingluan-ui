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
 *   <li>admin 口令随 V904 回到演示固定值（登录页 hint 可见）；
 *       issueIfNeeded 兜底保留——万一未来迁移未置发放标记，仍有
 *       随机发放兜底不锁死。</li>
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
        // 种子（V904）已把 admin 固定为演示口令并置发放标记——
        // issueIfNeeded 看到标记即跳过，这里仅作「未置标记时兜底发放」的保险
        bootstrap.issueIfNeeded();
    }

    /** 重跑 db/demo 全部迁移（V900 起按文件名序）：V901+ 的治理增量
        （page:org 清退 / user:delete 授予 / is_system 置位 / admin 固定
        口令）必须随软重装一起回来——只跑 V900 会把治理打回原形。 */
    private void executeSeedScript() throws Exception {
        var resolver = new org.springframework.core.io.support.PathMatchingResourcePatternResolver();
        org.springframework.core.io.Resource[] scripts = resolver
                .getResources("classpath:db/demo/V9*.sql");
        java.util.Arrays.sort(scripts,
                java.util.Comparator.comparing(r -> r.getFilename() == null ? "" : r.getFilename()));
        for (org.springframework.core.io.Resource resource : scripts) {
            executeSeedFile(resource);
        }
    }

    /** 单个种子文件语句级执行（脚本无语句内分号，naive split 安全）。classpath 加载——jar 内同样可用。 */
    private void executeSeedFile(org.springframework.core.io.Resource resource) throws Exception {
        String script;
        try (var in = resource.getInputStream()) {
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
