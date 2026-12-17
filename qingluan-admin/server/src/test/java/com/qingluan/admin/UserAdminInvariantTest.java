package com.qingluan.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

/**
 * 用户域本批增量集成测试：系统账号治理（isSystem / 只可删除交棒）+
 * 自救账号不变式（LAST_ADMIN 四路径）+ 批量启停 + roleIds 过滤。
 * 独立测试库（admininvtest）——删除 admin 是破坏性操作，不能与
 * UserOrgIntegrationTest 共库。套件内按序执行，前序步骤为后序造场。
 */
@SpringBootTest(properties = {
        "admin.password-file=target/admin-password.txt",
        "spring.datasource.url=jdbc:h2:mem:admininvtest;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=true"
})
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class UserAdminInvariantTest {

    private static final String DEMO_PASSWORD = "Ql@Demo#2026";
    private static final String CSRF = TokenAuthFilter.CSRF_HEADER;
    private static final String COOKIE = TokenAuthFilter.COOKIE_NAME;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private final Map<String, String> cookies = new HashMap<>();

    private String cookie(String username) {
        return cookies.get(username);
    }

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andReturn();
        var sessionCookie = result.getResponse().getCookie(COOKIE);
        assertNotNull(sessionCookie);
        cookies.put(username, sessionCookie.getValue());
        return sessionCookie.getValue();
    }

    private String admin() throws Exception {
        String text = java.nio.file.Files.readString(Path.of("target", "admin-password.txt"));
        String password = java.util.Arrays.stream(text.split("\n"))
                .filter(line -> line.contains("：") && line.strip().startsWith("口"))
                .map(line -> line.substring(line.lastIndexOf('：') + 1).trim())
                .findFirst().orElseThrow();
        return login("admin", password);
    }

    private MvcResult postJson(String url, String token, String body) throws Exception {
        return mockMvc.perform(post(url)
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn();
    }

    private MvcResult putJson(String url, String token, String body) throws Exception {
        return mockMvc.perform(put(url)
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn();
    }

    private MvcResult deleteJson(String url, String token) throws Exception {
        return mockMvc.perform(deleteJson0(url, token)).andReturn();
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder deleteJson0(
            String url, String token) {
        return org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .delete(url)
                .header(CSRF, "XMLHttpRequest")
                .cookie(new jakarta.servlet.http.Cookie(COOKIE, token));
    }

    private String deptId(String name) {
        return jdbc.queryForObject("SELECT id FROM dept WHERE name = ?", String.class, name);
    }

    private String userId(String username) {
        return jdbc.queryForObject("SELECT id FROM users WHERE username = ?", String.class, username);
    }

    /* ① isSystem 标记：admin 列表与详情均为 true，普通用户 false */
    @Test
    @Order(1)
    void isSystemFlagVisible() throws Exception {
        Boolean dbFlag = jdbc.queryForObject(
                "SELECT is_system FROM users WHERE username = 'admin'", Boolean.class);
        System.out.println("DIAG is_system(db)=" + dbFlag);
        String adminToken = admin();
        mockMvc.perform(get("/api/users").param("keyword", "admin")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.list[0].isSystem").value(true));
        mockMvc.perform(get("/api/users/" + userId("liran"))
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isSystem").value(false));
    }

    /* ② roleIds 过滤：单角色精确命中；多角色 OR 并集 */
    @Test
    @Order(2)
    void listFiltersByRoleIds() throws Exception {
        String adminToken = admin();
        mockMvc.perform(get("/api/users").param("roleIds", "r-messenger")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.list[0].username").value("zhenghaifeng"));

        // r-staff 6 人 ∪ r-messenger 1 人（郑海峰两角重叠只计一次）
        mockMvc.perform(get("/api/users").param("roleIds", "r-staff,r-messenger")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(6));
    }

    /* ③ 系统账号保护：admin 不可停用（USER_SYSTEM_PROTECTED）。
        操作者用人事专员——admin 自己停自己会先撞自锁（400 USER_SELF_OPERATION），
        测不到系统账号保护这一层。 */
    @Test
    @Order(3)
    void systemAccountCannotBeDisabled() throws Exception {
        login("wangzhiyuan", DEMO_PASSWORD);
        MvcResult result = putJson("/api/users/" + userId("admin") + "/status",
                cookie("wangzhiyuan"), "{\"status\":\"disabled\"}");
        assertEquals(409, result.getResponse().getStatus());
        assertTrue(result.getResponse().getContentAsString().contains("USER_SYSTEM_PROTECTED"));
    }

    /* ④ 业务用户物理删除拒绝（USER_DELETE_FORBIDDEN——无物理删除裁定不变） */
    @Test
    @Order(4)
    void businessUserDeleteForbidden() throws Exception {
        String adminToken = admin();
        MvcResult result = mockMvc.perform(deleteJson0("/api/users/" + userId("liran"), adminToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("USER_DELETE_FORBIDDEN"))
                .andReturn();
        assertNotNull(result);
    }

    /* ⑤ LAST_ADMIN · 删除路径：唯一管理员删自己（未交棒）→ 409。
        先摘 r-hr 的 page:user（种子人事专员也带它）——admin 才是唯一幸存者。 */
    @Test
    @Order(5)
    void deleteLastAdminRejected() throws Exception {
        jdbc.update("DELETE FROM role_permission WHERE role_id = 'r-hr' AND permission = 'page:user'");
        String adminToken = admin();
        mockMvc.perform(deleteJson0("/api/users/" + userId("admin"), adminToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LAST_ADMIN"));
    }

    /* ⑥ 批量启停：正常批量 updated=2 且逐用户审计；含自己 400；含系统账号 409 */
    @Test
    @Order(6)
    void batchStatusSemantics() throws Exception {
        String adminToken = admin();
        String body = "{\"ids\":[\"" + userId("wangmian") + "\",\"" + userId("zhouyu") + "\"],"
                + "\"status\":\"disabled\"}";
        mockMvc.perform(post("/api/users/batch-status")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updated").value(2));

        Integer auditRows = jdbc.queryForObject(
                "SELECT COUNT(*) FROM audit_change WHERE action = '停用账号' AND detail = '批量操作'",
                Integer.class);
        assertEquals(2, auditRows, "批量停用应逐用户各记一条审计");
        Integer disabledCount = jdbc.queryForObject(
                "SELECT COUNT(*) FROM users WHERE username IN ('wangmian','zhouyu') AND status = 'disabled'",
                Integer.class);
        assertEquals(2, disabledCount);

        // 自锁优先：admin 批量包含自己 → 400 USER_SELF_OPERATION
        MvcResult self = postJson("/api/users/batch-status", adminToken,
                "{\"ids\":[\"" + userId("admin") + "\"],\"status\":\"disabled\"}");
        assertEquals(400, self.getResponse().getStatus());

        // 系统账号保护：人事专员批量包含 admin → 409 USER_SYSTEM_PROTECTED（整批拒绝）
        login("wangzhiyuan", DEMO_PASSWORD);
        MvcResult withSystem = postJson("/api/users/batch-status", cookie("wangzhiyuan"),
                "{\"ids\":[\"" + userId("liran") + "\",\"" + userId("admin") + "\"],\"status\":\"disabled\"}");
        assertEquals(409, withSystem.getResponse().getStatus());
        assertTrue(withSystem.getResponse().getContentAsString().contains("USER_SYSTEM_PROTECTED"));
    }

    /* ⑦ 交棒：郑海峰授系统管理员 → 旧会话作废重登 → 删 admin 204 → 登录名释放 */
    @Test
    @Order(7)
    void handoverThenDeleteAdmin() throws Exception {
        String adminToken = admin();
        MvcResult assign = putJson("/api/users/" + userId("zhenghaifeng") + "/roles", adminToken,
                "{\"roleIds\":[\"r-admin\",\"r-staff\",\"r-messenger\"]}");
        assertEquals(200, assign.getResponse().getStatus());

        // 授角色即作废郑海峰会话（裁定三规则）——用已知口令重登
        String zhfToken = login("zhenghaifeng", DEMO_PASSWORD);
        assertNotNull(zhfToken);

        mockMvc.perform(deleteJson0("/api/users/" + userId("admin"), adminToken))
                .andExpect(status().isNoContent());
        Integer adminGone = jdbc.queryForObject(
                "SELECT COUNT(*) FROM users WHERE username = 'admin'", Integer.class);
        assertEquals(0, adminGone, "admin 应物理删除");

        // 登录名释放：新建 username=admin 可成功（201）
        MvcResult recreate = postJson("/api/users", zhfToken, "{\"username\":\"admin\","
                + "\"displayName\":\"新管理员\",\"deptId\":\"" + deptId("二组") + "\",\"roleIds\":[\"r-admin\"]}");
        assertEquals(201, recreate.getResponse().getStatus(), "删除后 admin 登录名应释放");
    }

    /* ⑧ LAST_ADMIN · 角色路径：摘掉 r-admin 的 page:user（唯一挂靠来源）→ 409。
        种子里 r-hr 也带 page:user——先摘掉它，构造「page:user 只挂 r-admin」，
        此时交棒后的郑海峰（r-admin 在身）改 r-admin 去掉 page:user = 全系统锁死。 */
    @Test
    @Order(8)
    void roleEditCannotRemoveLastPageUser() throws Exception {
        jdbc.update("DELETE FROM role_permission WHERE role_id = 'r-hr' AND permission = 'page:user'");

        String zhfToken = login("zhenghaifeng", DEMO_PASSWORD);
        assertNotNull(zhfToken);

        // 拒绝路径：新权限集合不含 page:user
        MvcResult rejected = putJson("/api/roles/r-admin", zhfToken,
                "{\"permissions\":[\"page:role\",\"page:audit\",\"user:add\",\"role:edit\",\"settings:edit\",\"audit:export\",\"message:send\"]}");
        assertEquals(409, rejected.getResponse().getStatus());
        assertTrue(rejected.getResponse().getContentAsString().contains("LAST_ADMIN"));

        // 放行路径：权限集合保留 page:user 时照常可改
        MvcResult allowed = putJson("/api/roles/r-admin", zhfToken,
                "{\"permissions\":[\"page:user\",\"page:role\",\"page:audit\",\"user:add\",\"role:edit\",\"settings:edit\",\"audit:export\",\"message:send\"]}");
        assertEquals(200, allowed.getResponse().getStatus());
    }
}
