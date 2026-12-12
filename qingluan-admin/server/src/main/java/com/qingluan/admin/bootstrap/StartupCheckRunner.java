package com.qingluan.admin.bootstrap;

import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.sql.Connection;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * 启动自检（骨架）。
 *
 * <p>承诺：体验层从「装好 JDK」到见到登录页在一分钟内；报错用中文、
 * 直接给原因与修法。自检项随实现轮扩充（数据库、端口、初始账号与
 * 随机口令文件）。
 */
@Component
@Order(10)
public class StartupCheckRunner implements ApplicationRunner {

    private final DataSource dataSource;
    private final Environment env;

    @Value("${spring.profiles.active:demo}")
    private String activeProfile;

    public StartupCheckRunner(DataSource dataSource, Environment env) {
        this.dataSource = dataSource;
        this.env = env;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        String port = env.getProperty("server.port", "8080");

        System.out.println("==============================================");
        System.out.println(" 青鸾Admin 正在启动自检…");
        System.out.println(" 运行模式：" + ("demo".equals(activeProfile) ? "演示（内置演示数据）" : activeProfile));

        // ① 数据库可连接
        try (Connection conn = dataSource.getConnection()) {
            System.out.println(" 数据库：连接成功（" + conn.getMetaData().getDatabaseProductName() + "）");
        } catch (Exception e) {
            System.err.println(" 数据库：连接失败 —— " + e.getMessage());
            System.err.println(" 修法：检查 application-"
                    + activeProfile + ".yml 里的数据源配置，或确认数据目录可写。");
            throw e;
        }

        // ② 数据目录可写（内置库与上传文件的落点）
        Path dataDir = Path.of("data");
        try {
            Files.createDirectories(dataDir);
            Path probe = dataDir.resolve("self-check.tmp");
            Files.writeString(probe, "ok");
            Files.deleteIfExists(probe);
            System.out.println(" 数据目录：可写（" + dataDir.toAbsolutePath() + "）");
        } catch (Exception e) {
            System.err.println(" 数据目录：不可写 —— " + e.getMessage());
            System.err.println(" 修法：确认运行目录有写入权限，或调整部署位置。");
            throw e;
        }

        System.out.println(" 自检通过：http://localhost:" + port);
        System.out.println("==============================================");
    }
}
