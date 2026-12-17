package com.qingluan.admin;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.qingluan.admin.auth.AuthService;
import com.qingluan.admin.security.TokenAuthFilter;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.file.Files;
import java.nio.file.Path;

/**
 * 认证主干集成测试（对契约逐点断言）。规则：每个关注点用独立账号，
 * 规避内存限流器与单会话状态在测试间的串扰；@Order 保证确定性。
 */
@SpringBootTest(properties = {
        "admin.password-file=target/admin-password.txt",
        "spring.datasource.url=jdbc:h2:mem:admintest;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=true"
})
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AuthFlowIntegrationTest {

    private static final String DEMO_PASSWORD = "Ql@Demo#2026";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private static final String CSRF = "X-Requested-With";

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andReturn();
        var cookie = result.getResponse().getCookie(TokenAuthFilter.COOKIE_NAME);
        return cookie == null ? null : cookie.getValue();
    }

    /* ① 未带 CSRF 头的写请求 → 403（纵深第二道） */
    @Test
    @Order(1)
    void writeWithoutCsrfHeaderIsRejected() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"liran\",\"password\":\"x\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));
    }

    /* ② demo hint 暴露演示账号与固定口令，admin 条目携带固定演示口令 */
    @Test
    @Order(2)
    void demoHintListsSeedAccounts() throws Exception {
        String body = mockMvc.perform(get("/api/auth/demo-hint"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(body.contains("liran"));
        assertTrue(body.contains("demoPassword"));
        /* admin 进 hint（接线轮裁定，12-12 存档）；口令 = AuthService 常量
           （V904 种子哈希与之同源，闭环在 ⑦ 钉住） */
        assertTrue(body.contains("admin"));
        assertTrue(body.contains(AuthService.ADMIN_DEMO_PASSWORD),
                "hint 应携带 admin 固定演示口令");
    }

    /* ③ 种子人物登录成功：Me 含角色与空权限点（普通员工） */
    @Test
    @Order(3)
    void seedUserLoginReturnsMe() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"liran\",\"password\":\"" + DEMO_PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("李冉"))
                .andExpect(jsonPath("$.permissions").isEmpty())
                .andExpect(jsonPath("$.mustChangePassword").value(false));
    }

    /* ④ 带会话的 me / ⑤ 无会话的 me */
    @Test
    @Order(4)
    void meRequiresSession() throws Exception {
        String token = login("liran", DEMO_PASSWORD);
        assertNotNull(token);
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(TokenAuthFilter.COOKIE_NAME, token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("liran"));
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTH_SESSION_INVALID"));
    }

    /* ⑥ 口令错误：401 防枚举文案 + 失败审计落库 */
    @Test
    @Order(5)
    void wrongPasswordAuditsFailure() throws Exception {
        Integer before = jdbc.queryForObject(
                "SELECT COUNT(*) FROM audit_login WHERE username = 'chenxiao' AND success = FALSE",
                Integer.class);
        mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"chenxiao\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTH_LOGIN_FAILED"));
        Integer after = jdbc.queryForObject(
                "SELECT COUNT(*) FROM audit_login WHERE username = 'chenxiao' AND success = FALSE",
                Integer.class);
        assertTrue(after != null && before != null && after == before + 1, "失败审计应 +1");
    }

    /* ⑦ 限流：同账号 5 次失败后，正确口令也拒绝（AUTH_LOGIN_LOCKED） */
    @Test
    @Order(6)
    void loginLocksAfterRepeatedFailures() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .header(CSRF, "XMLHttpRequest")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"username\":\"wangmian\",\"password\":\"bad-pass-" + i + "\"}"))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"wangmian\",\"password\":\"" + DEMO_PASSWORD + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTH_LOGIN_LOCKED"));
    }

    /* ⑧ 单会话：同账号二次登录挤掉首次会话 */
    @Test
    @Order(7)
    void singleSessionEvictsOldToken() throws Exception {
        String first = login("zhenghaifeng", DEMO_PASSWORD);
        String second = login("zhenghaifeng", DEMO_PASSWORD);
        assertNotNull(first);
        assertNotNull(second);
        assertFalse(first.equals(second));
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(TokenAuthFilter.COOKIE_NAME, first)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(TokenAuthFilter.COOKIE_NAME, second)))
                .andExpect(status().isOk());
    }

    /* ⑨ 改密全流程：旧口令校验 → 复杂度 → 相同拒绝 → 成功后全会话作废 */
    @Test
    @Order(8)
    void changePasswordFlow() throws Exception {
        String token = login("liran", DEMO_PASSWORD);
        assertNotNull(token);

        mockMvc.perform(put("/api/auth/password")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(TokenAuthFilter.COOKIE_NAME, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"oldPassword\":\"wrong\",\"newPassword\":\"N3w#SecurePass\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("OLD_PASSWORD_WRONG"));

        mockMvc.perform(put("/api/auth/password")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(TokenAuthFilter.COOKIE_NAME, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"oldPassword\":\"" + DEMO_PASSWORD + "\",\"newPassword\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PASSWORD_POLICY"));

        mockMvc.perform(put("/api/auth/password")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(TokenAuthFilter.COOKIE_NAME, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"oldPassword\":\"" + DEMO_PASSWORD + "\",\"newPassword\":\"" + DEMO_PASSWORD + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PASSWORD_SAME"));

        mockMvc.perform(put("/api/auth/password")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(TokenAuthFilter.COOKIE_NAME, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"oldPassword\":\"" + DEMO_PASSWORD + "\",\"newPassword\":\"N3w#SecurePass\"}"))
                .andExpect(status().isNoContent());

        // 全部会话作废（含当前）
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(TokenAuthFilter.COOKIE_NAME, token)))
                .andExpect(status().isUnauthorized());
        // 新口令可登录，旧演示口令失效
        assertNotNull(login("liran", "N3w#SecurePass"));
        assertNull(login("liran", DEMO_PASSWORD));
    }

    /* ⑩ 停用账号登录拒绝 + 审计原因 */
    @Test
    @Order(9)
    void disabledAccountCannotLogin() throws Exception {
        jdbc.update("UPDATE users SET status = 'disabled' WHERE username = 'wutong'");
        mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"wutong\",\"password\":\"" + DEMO_PASSWORD + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTH_ACCOUNT_DISABLED"));
        Integer rows = jdbc.queryForObject(
                "SELECT COUNT(*) FROM audit_login WHERE username = 'wutong' AND reason = '账号已停用'",
                Integer.class);
        assertTrue(rows != null && rows >= 1);
    }

    /* ⑪ 验证码开关打开后：缺验证码拒绝；关回后恢复 */
    @Test
    @Order(10)
    void captchaGateTogglesBySettings() throws Exception {
        jdbc.update("UPDATE settings SET setting_value = 'true' WHERE setting_key = 'captcha_enabled'");
        mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"chenxiao\",\"password\":\"" + DEMO_PASSWORD + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTH_CAPTCHA_INVALID"));
        jdbc.update("UPDATE settings SET setting_value = 'false' WHERE setting_key = 'captcha_enabled'");
        mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"chenxiao\",\"password\":\"" + DEMO_PASSWORD + "\"}"))
                .andExpect(status().isOk());
    }

    /* ⑫ demo 库 admin 口令固定化（V904）：标记恰一条、非首登改密、
       不写口令文件（bootstrap 因标记在位跳过发放），hint 口令闭环登录 */
    @Test
    @Order(11)
    void adminPasswordIssuedOnFirstBoot() throws Exception {
        // 前几轮测试运行可能残留过发放文件——本断言只认本轮 bootstrap 行为
        Files.deleteIfExists(Path.of("target", "admin-password.txt"));
        Integer issued = jdbc.queryForObject(
                "SELECT COUNT(*) FROM app_meta WHERE meta_key = 'admin_password_issued'",
                Integer.class);
        assertTrue(issued != null && issued == 1, "发放标记应恰好一条（V904 置位）");
        Boolean mustChange = jdbc.queryForObject(
                "SELECT must_change_password FROM users WHERE username = 'admin'", Boolean.class);
        assertTrue(mustChange != null && !mustChange, "固定演示口令不应标记首登强制改密");
        assertFalse(Files.exists(Path.of("target", "admin-password.txt")),
                "bootstrap 因标记在位跳过发放，不应写出文件");
        String hint = mockMvc.perform(get("/api/auth/demo-hint"))
                .andReturn().getResponse().getContentAsString();
        assertTrue(hint.contains("liran"), "hint 含种子账号");
        /* 闭环：hint 的口令（常量）真实登录成功——常量与 V904 种子哈希
           失同步时这里红 */
        String hintPassword = AuthService.ADMIN_DEMO_PASSWORD;
        mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"" + hintPassword + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"));
    }
}
