package com.qingluan.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
 * 用户管理 + 组织架构集成测试（契约 user.yaml / org.yaml 逐点断言）。
 * 独立测试库（userorgtest）：与本套件之外的状态（限流器、口令改动）
 * 完全隔离；套件内按账号分工规避状态串扰。
 * 注意：postJson / putJson / deleteJson 三个助手已返回 MvcResult，
 * 调用处不得再链 .andReturn()。
 */
@SpringBootTest(properties = {
        "admin.password-file=target/admin-password.txt",
        "spring.datasource.url=jdbc:h2:mem:userorgtest;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=true"
})
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class UserOrgIntegrationTest {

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

    /** 登录并把会话 cookie 记到 cookies 表（按用户名索引）。 */
    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andReturn();
        var cookie = result.getResponse().getCookie(COOKIE);
        assertNotNull(cookie);
        cookies.put(username, cookie.getValue());
        return cookie.getValue();
    }

    /** 管理员会话：口令读首启发放文件（顺带 E2E 验证发放通道真实可用）。 */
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
        return mockMvc.perform(delete(url)
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token)))
                .andReturn();
    }

    private String deptId(String name) {
        return jdbc.queryForObject("SELECT id FROM dept WHERE name = ?", String.class, name);
    }

    private String userId(String username) {
        return jdbc.queryForObject("SELECT id FROM users WHERE username = ?", String.class, username);
    }

    /* ① 权限兜底：普通员工（无 page:user）访问列表 → 403；管理员 → 200 */
    @Test
    @Order(1)
    void listRequiresPagePermission() throws Exception {
        String adminToken = admin();
        mockMvc.perform(get("/api/users").cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").isNumber());

        login("zhouyu", DEMO_PASSWORD);
        mockMvc.perform(get("/api/users").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    /* ② 列表筛选：按部门（含下级）与关键词 */
    @Test
    @Order(2)
    void listFiltersByDeptAndKeyword() throws Exception {
        String adminToken = admin();
        mockMvc.perform(get("/api/users").param("deptId", deptId("综合组"))
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.list[0].deptPath").value("一分厂 / 行政部 / 综合组"));

        mockMvc.perform(get("/api/users").param("keyword", "郑")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.list[0].username").value("zhenghaifeng"));
    }

    /* ③ 新增：一次性口令真能登录、首登标记 true；重名拒绝 */
    @Test
    @Order(3)
    void createReturnsWorkingOneTimePassword() throws Exception {
        String adminToken = admin();
        String body = "{\"username\":\"ceshi01\",\"displayName\":\"测试员\",\"deptId\":\""
                + deptId("二组") + "\",\"roleIds\":[]}";
        MvcResult result = postJson("/api/users", adminToken, body);
        assertEquals(201, result.getResponse().getStatus());
        String responseBody = result.getResponse().getContentAsString();
        String initialPassword = responseBody
                .replaceAll(".*\"initialPassword\":\"([^\"]+)\".*", "$1");
        assertFalse(initialPassword.equals(responseBody), "应包含一次性明文口令");

        String token = login("ceshi01", initialPassword);
        assertNotNull(token, "一次性口令应可登录");
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(COOKIE, token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mustChangePassword").value(true));

        MvcResult duplicate = postJson("/api/users", adminToken,
                "{\"username\":\"ceshi01\",\"displayName\":\"重复\",\"deptId\":\""
                        + deptId("二组") + "\",\"roleIds\":[]}");
        assertEquals(400, duplicate.getResponse().getStatus());
        assertTrue(duplicate.getResponse().getContentAsString().contains("USER_USERNAME_TAKEN"));
    }

    /* ④ 停用：会话作废 + 自己不能停自己 + 审计 */
    @Test
    @Order(4)
    void disableRevokesSessionsAndGuardsSelf() throws Exception {
        String adminToken = admin();
        login("wangmian", DEMO_PASSWORD);
        String wangmianId = userId("wangmian");

        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("wangmian"))))
                .andExpect(status().isOk());

        MvcResult selfGuard = putJson("/api/users/u-admin/status", adminToken,
                "{\"status\":\"disabled\"}");
        assertEquals(400, selfGuard.getResponse().getStatus());
        assertTrue(selfGuard.getResponse().getContentAsString().contains("USER_SELF_OPERATION"));

        MvcResult disable = putJson("/api/users/" + wangmianId + "/status", adminToken,
                "{\"status\":\"disabled\"}");
        assertEquals(200, disable.getResponse().getStatus());
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("wangmian"))))
                .andExpect(status().isUnauthorized());

        Integer auditRows = jdbc.queryForObject(
                "SELECT COUNT(*) FROM audit_change WHERE action = '停用账号' AND target LIKE '%wangmian%'",
                Integer.class);
        assertTrue(auditRows != null && auditRows >= 1, "停用应留审计");

        putJson("/api/users/" + wangmianId + "/status", adminToken, "{\"status\":\"enabled\"}");
        login("wangmian", DEMO_PASSWORD);
    }

    /* ⑤ 改角色：会话作废重登后权限点变化 + 审计；自改角色防线（admin 对自己） */
    @Test
    @Order(5)
    void assignRolesChangesPermissions() throws Exception {
        String adminToken = admin();
        login("zhouyu", DEMO_PASSWORD);
        String zhouyuId = userId("zhouyu");
        String auditorRoleId = jdbc.queryForObject(
                "SELECT id FROM role WHERE name = '安全审计员'", String.class);

        MvcResult assign = putJson("/api/users/" + zhouyuId + "/roles", adminToken,
                "{\"roleIds\":[\"" + auditorRoleId + "\"]}");
        assertEquals(200, assign.getResponse().getStatus());

        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isUnauthorized());
        login("zhouyu", DEMO_PASSWORD);
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions").value(
                        org.hamcrest.Matchers.hasItem("page:audit")));

        MvcResult selfGuard = putJson("/api/users/u-admin/roles", adminToken,
                "{\"roleIds\":[]}");
        assertEquals(400, selfGuard.getResponse().getStatus());
        assertTrue(selfGuard.getResponse().getContentAsString().contains("USER_SELF_OPERATION"));

        Integer auditRows = jdbc.queryForObject(
                "SELECT COUNT(*) FROM audit_change WHERE action = '授予角色' AND target LIKE '%zhouyu%'",
                Integer.class);
        assertTrue(auditRows != null && auditRows >= 1);
    }

    /* ⑥ 重置密码：一次性明文、旧会话作废、强制改密标记 */
    @Test
    @Order(6)
    void resetPasswordIssuesNewOneTimeSecret() throws Exception {
        String adminToken = admin();
        login("chenxiao", DEMO_PASSWORD);
        String chenxiaoId = userId("chenxiao");

        MvcResult result = putJson("/api/users/" + chenxiaoId + "/password-reset", adminToken, "{}");
        assertEquals(200, result.getResponse().getStatus());
        String body = result.getResponse().getContentAsString();
        String newPassword = body.replaceAll(".*\"initialPassword\":\"([^\"]+)\".*", "$1");
        assertFalse(newPassword.equals(body));

        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("chenxiao"))))
                .andExpect(status().isUnauthorized());
        String newToken = login("chenxiao", newPassword);
        assertNotNull(newToken);
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(COOKIE, newToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mustChangePassword").value(true));
        cookies.put("chenxiao", newToken);
    }

    /* ⑦ 组织树：三层结构完整（登录即可访问） */
    @Test
    @Order(7)
    void orgTreeHasThreeLevels() throws Exception {
        login("zhouyu", DEMO_PASSWORD);
        MvcResult result = mockMvc.perform(
                        get("/api/org/tree").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isOk())
                .andReturn();
        String body = result.getResponse().getContentAsString();
        assertTrue(body.contains("一分厂"));
        assertTrue(body.contains("软件开发部"));
        assertTrue(body.contains("二组"));
        assertFalse(body.contains("测试一组"), "上轮删除的部门不应复活");
    }

    /* ⑧ 组织 CRUD 防线：超三层拒绝 / 有子级拒绝 / 有人拒绝 / 叶子可删 / 防环 */
    @Test
    @Order(8)
    void orgCrudGuards() throws Exception {
        String adminToken = admin();

        MvcResult tooDeep = postJson("/api/org/depts", adminToken,
                "{\"name\":\"协议组\",\"parentId\":\"" + deptId("二组") + "\"}");
        assertEquals(400, tooDeep.getResponse().getStatus());
        assertTrue(tooDeep.getResponse().getContentAsString().contains("ORG_DEPTH_EXCEEDED"));

        MvcResult created = postJson("/api/org/depts", adminToken,
                "{\"name\":\"测试一组\",\"parentId\":\"" + deptId("软件开发部") + "\"}");
        assertEquals(201, created.getResponse().getStatus());
        String newDeptId = created.getResponse().getContentAsString()
                .replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");
        assertNotEquals(deptId("二组"), newDeptId);

        MvcResult hasChildren = deleteJson("/api/org/depts/" + deptId("一分厂"), adminToken);
        assertEquals(400, hasChildren.getResponse().getStatus());
        assertTrue(hasChildren.getResponse().getContentAsString().contains("ORG_DELETE_HAS_CHILDREN"));

        MvcResult hasUsers = deleteJson("/api/org/depts/" + deptId("综合组"), adminToken);
        assertEquals(400, hasUsers.getResponse().getStatus());
        assertTrue(hasUsers.getResponse().getContentAsString().contains("ORG_DELETE_HAS_USERS"));

        MvcResult deleted = deleteJson("/api/org/depts/" + newDeptId, adminToken);
        assertEquals(204, deleted.getResponse().getStatus());

        MvcResult cycle = putJson("/api/org/depts/" + deptId("一分厂"), adminToken,
                "{\"parentId\":\"" + deptId("综合组") + "\"}");
        assertEquals(400, cycle.getResponse().getStatus());
        assertTrue(cycle.getResponse().getContentAsString().contains("ORG_MOVE_CYCLES"));
    }

    /* ⑨ 编辑用户（挪部门后 deptPath 更新） */
    @Test
    @Order(9)
    void updateUserMovesDept() throws Exception {
        String adminToken = admin();
        MvcResult result = putJson("/api/users/" + userId("wutong"), adminToken,
                "{\"deptId\":\"" + deptId("二组") + "\"}");
        assertEquals(200, result.getResponse().getStatus());
        assertTrue(result.getResponse().getContentAsString()
                .contains("技术中心 / 软件开发部 / 二组"), "部门路径应更新");
    }
}
