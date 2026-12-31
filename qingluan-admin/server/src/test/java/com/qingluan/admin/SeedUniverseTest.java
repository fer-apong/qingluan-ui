package com.qingluan.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * 演示种子验证（机器保证，不靠人眼）：种子 SQL 真能在 H2 上执行、
 * 各表条数与宇宙设定一致。种子内容调整时同步更新这里的期望值。
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:seedtest;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        /* 口令文件隔离：bootstrap 发放写在 target/，不污染 demo 服务器的 data/ ——
           漏配的测试类会把 mem 库的随机口令写进 data/admin-password.txt（二次咬人实录） */
        "admin.password-file=target/admin-password.txt",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=true"
})
class SeedUniverseTest {

    @Autowired
    private JdbcTemplate jdbc;

    private int count(String table) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM " + table, Integer.class);
        return n == null ? -1 : n;
    }

    @Test
    void demoSeedMatchesUniverse() {
        assertEquals(9, count("users"), "用户：admin + 八位演示人物");
        assertEquals(5, count("role"), "角色：系统管理员/人事专员/安全审计员/普通员工/消息发布员");
        assertEquals(12, count("dept"), "组织树：两个一级单位 + 五部门 + 五小组");
        assertEquals(7, count("message"), "站内信样本（含 admin 收件两封 + 巡检报告附件一封）");
        assertEquals(10, count("message_recipient"), "收件行（含已读回执状态）");
        assertEquals(9, count("audit_login"), "登录审计：八成功 + 一失败（限流演示）");
        assertEquals(1, count("audit_change"), "授权变更：王志远获授人事专员");
        assertEquals(6, count("settings"), "业务参数六项（含单位名称 org_name）");
        assertEquals(1, count("file"), "附件文件：巡检报告 PDF");
        assertEquals(1, count("message_attachment"), "消息附件引用：巡检报告挂 m-07");
    }
}
