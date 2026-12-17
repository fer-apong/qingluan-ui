package com.qingluan.admin.bootstrap;

import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;

/**
 * 初始管理员口令首启发放（无默认口令裁定，机器保证）：
 *
 * <ol>
 *   <li>app_meta 里没有发放标记时：SecureRandom 生成 12 位四类字符口令；</li>
 *   <li>bcrypt 哈希写回 admin 账号，标记首登强制改密；</li>
 *   <li>口令写入 data/admin-password.txt（本地文件）；</li>
 *   <li>启动窗口打印同一口令（体验层双通道）；</li>
 *   <li>app_meta 打发放标记——此后重启不再发放（口令改坏可用离线
 *       重置命令救援，随交付档落地）。</li>
 * </ol>
 */
@Component
@Order(20)
public class AdminBootstrap implements ApplicationRunner {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;

    /** 口令文件路径可配置：测试 JVM 用临时目录，避免覆写正式 demo 服务器的文件。 */
    @org.springframework.beans.factory.annotation.Value("${admin.password-file:data/admin-password.txt}")
    private String passwordFile;

    public AdminBootstrap(JdbcTemplate jdbc, PasswordEncoder passwordEncoder) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        issueIfNeeded();
    }

    /** 无发放标记才发放（首启与恢复初始共用）；发放后写文件 + 打印双通道。 */
    public void issueIfNeeded() throws Exception {
        Integer issued = jdbc.queryForObject(
                "SELECT COUNT(*) FROM app_meta WHERE meta_key = 'admin_password_issued'",
                Integer.class);
        if (issued != null && issued > 0) {
            return;
        }

        String password = com.qingluan.admin.common.RandomPasswords.generate();
        jdbc.update("UPDATE users SET password_hash = ?, must_change_password = TRUE, "
                        + "is_system = TRUE WHERE username = 'admin'",
                passwordEncoder.encode(password));

        Files.createDirectories(Path.of(passwordFile).getParent());
        Files.writeString(Path.of(passwordFile), """
                青鸾Admin 初始管理员口令
                ========================
                生成时间：%s
                用户名：admin
                口　令：%s

                这是随机生成的口令，登录后系统会要求修改。
                修改口令后本文件即失效；请妥善保管或直接删除本文件。
                """.formatted(Instant.now().toString(), password));

        jdbc.update("INSERT INTO app_meta (meta_key, meta_value) VALUES ('admin_password_issued', ?)",
                Instant.now().toString());

        System.out.println("----------------------------------------------");
        System.out.println(" 初始管理员账号：admin");
        System.out.println(" 初始管理员口令：" + password);
        System.out.println(" （同一口令已写入 server/data/admin-password.txt）");
        System.out.println(" 首次登录将要求修改口令。");
        System.out.println("----------------------------------------------");
    }
}
