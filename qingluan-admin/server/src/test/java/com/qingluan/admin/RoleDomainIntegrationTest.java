package com.qingluan.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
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

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

/**
 * 角色域集成测试（契约 role.yaml 五条 + 内置保护 + 审计入账）。
 * 实现轮漏了本域、测试也没覆盖——本类是那次缺口的补账；⑤详情
 * 随角色权限配置页（2026-12-14）补入。
 */
@SpringBootTest(properties = {
        "admin.password-file=target/admin-password.txt",
        "spring.datasource.url=jdbc:h2:mem:roletest;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=true"
})
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class RoleDomainIntegrationTest {

    private static final String CSRF = TokenAuthFilter.CSRF_HEADER;
    private static final String COOKIE = TokenAuthFilter.COOKIE_NAME;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private final Map<String, String> cookies = new HashMap<>();

    private String login(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .header(CSRF, "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andReturn();
        var cookie = result.getResponse().getCookie(COOKIE);
        org.junit.jupiter.api.Assertions.assertNotNull(cookie);
        cookies.put(username, cookie.getValue());
        return cookie.getValue();
    }

    private String admin() throws Exception {
        String text = Files.readString(Path.of("target", "admin-password.txt"));
        String password = java.util.Arrays.stream(text.split("\n"))
                .filter(line -> line.contains("：") && line.strip().startsWith("口"))
                .map(line -> line.substring(line.lastIndexOf('：') + 1).trim())
                .findFirst().orElseThrow();
        return login("admin", password);
    }

    private String token() throws Exception {
        String cached = cookies.get("admin");
        return cached != null ? cached : admin();
    }

    private String getBody(String url, String token) throws Exception {
        return mockMvc.perform(get(url).cookie(new jakarta.servlet.http.Cookie(COOKIE, token)))
                .andReturn().getResponse().getContentAsString();
    }

    /* ① 列表：种子五角色、含权限点与成员数（权限点集合不保序，只断成员） */
    @Test
    @Order(1)
    void listSeededRoles() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/roles").cookie(new jakarta.servlet.http.Cookie(COOKIE, token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == 'r-admin')].builtin").value(true))
                .andExpect(jsonPath("$[?(@.id == 'r-admin')].userCount").value(1))
                .andReturn();
        String body = result.getResponse().getContentAsString();
        String auditorBlock = body.substring(body.indexOf("r-auditor"));
        assertTrue(auditorBlock.contains("page:audit"));
        assertTrue(auditorBlock.contains("audit:export"));
    }

    /* ② 新增：201、权限点写入；重复名 400；未知权限点 400 */
    @Test
    @Order(2)
    void createValidateAndDuplicateName() throws Exception {
        MvcResult created = mockMvc.perform(post("/api/roles")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"质检员\",\"description\":\"抽检产线\",\"permissions\":[\"page:user\",\"user:edit\"]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("质检员"))
                .andReturn();
        String id = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.id");

        Integer perms = jdbc.queryForObject(
                "SELECT COUNT(*) FROM role_permission WHERE role_id = ?", Integer.class, id);
        assertEquals(2, perms);

        mockMvc.perform(post("/api/roles")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"质检员\",\"permissions\":[]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ROLE_NAME_TAKEN"));

        mockMvc.perform(post("/api/roles")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"越权员\",\"permissions\":[\"page:everything\"]}"))
                .andExpect(status().isBadRequest());
    }

    /* ③ 编辑：改名 + 换权限点（关联重建） */
    @Test
    @Order(3)
    void updateRebuildsPermissions() throws Exception {
        String id = jdbc.queryForObject("SELECT id FROM role WHERE name = '质检员'", String.class);
        mockMvc.perform(put("/api/roles/" + id)
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"质检组长\",\"description\":\"抽检产线并带班\",\"permissions\":[\"page:user\",\"user:edit\",\"user:toggle\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("质检组长"))
                .andExpect(jsonPath("$.permissions.length()").value(3));
    }

    /* ④ 内置保护：删系统管理员 400；删自建角色 204 且成员关联被摘 */
    @Test
    @Order(4)
    void deleteGuardsAndMembershipCleanup() throws Exception {
        mockMvc.perform(delete("/api/roles/r-admin")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ROLE_BUILTIN"));

        String id = jdbc.queryForObject("SELECT id FROM role WHERE name = '质检组长'", String.class);
        /* 把陈晓挂进质检组长，验证删除时成员关联被摘 */
        String chenxiao = jdbc.queryForObject("SELECT id FROM users WHERE username = 'chenxiao'", String.class);
        jdbc.update("INSERT INTO user_role (user_id, role_id) VALUES (?, ?)", chenxiao, id);

        mockMvc.perform(delete("/api/roles/" + id)
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token())))
                .andExpect(status().isNoContent());

        Integer link = jdbc.queryForObject(
                "SELECT COUNT(*) FROM user_role WHERE role_id = ?", Integer.class, id);
        assertEquals(0, link);
        Integer gone = jdbc.queryForObject("SELECT COUNT(*) FROM role WHERE id = ?", Integer.class, id);
        assertEquals(0, gone);

        /* 审计入账：删除动作进变更日志 */
        String body = getBody("/api/audit/changes?keyword=删除角色", token());
        assertTrue(body.contains("删除角色"));
        assertFalse(body.contains("质检组长\"},\"detail\":null},\"nothing\""));
    }

    /* ⑤ 详情：角色权限配置页的数据源——200 带权限点；不存在的 id 404 */
    @Test
    @Order(5)
    void detailReturnsRoleAndMissingGone() throws Exception {
        mockMvc.perform(get("/api/roles/r-auditor").cookie(new jakarta.servlet.http.Cookie(COOKIE, token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("r-auditor"))
                .andExpect(jsonPath("$.name").value("安全审计员"))
                .andExpect(jsonPath("$.permissions.length()").value(2));

        mockMvc.perform(get("/api/roles/r-missing").cookie(new jakarta.servlet.http.Cookie(COOKIE, token())))
                .andExpect(status().isNotFound());
    }
}
