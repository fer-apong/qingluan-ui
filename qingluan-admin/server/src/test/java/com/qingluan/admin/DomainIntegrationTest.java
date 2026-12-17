package com.qingluan.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

/**
 * 六域集成测试：设置 / 审计 / 个人中心 / 工作台 / 站内信 / 文件。
 * 独立测试库（domaintest）；恢复初始数据测试固定最后跑（它清库）。
 */
@SpringBootTest(properties = {
        "admin.password-file=target/admin-password.txt",
        "spring.datasource.url=jdbc:h2:mem:domaintest;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=true"
})
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class DomainIntegrationTest {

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
        var cookie = result.getResponse().getCookie(COOKIE);
        assertNotNull(cookie);
        cookies.put(username, cookie.getValue());
        return cookie.getValue();
    }

    private String admin() throws Exception {
        // 管理员口令读首启发放文件（E2E 验证发放通道）
        String text = Files.readString(Path.of("target", "admin-password.txt"));
        String password = java.util.Arrays.stream(text.split("\n"))
                .filter(line -> line.contains("：") && line.strip().startsWith("口"))
                .map(line -> line.substring(line.lastIndexOf('：') + 1).trim())
                .findFirst().orElseThrow();
        return login("admin", password);
    }

    private String getBody(String url, String token) throws Exception {
        return mockMvc.perform(get(url).cookie(new jakarta.servlet.http.Cookie(COOKIE, token)))
                .andReturn().getResponse().getContentAsString();
    }

    /* ① 设置：读（含中文标签）、改（即时生效 + 审计）、无权限 403 */
    @Test
    @Order(1)
    void settingsReadUpdateAndGuards() throws Exception {
        String adminToken = admin();

        String body = getBody("/api/settings", adminToken);
        assertTrue(body.contains("captcha_enabled"));
        assertTrue(body.contains("验证码开关"));

        MvcResult update = mockMvc.perform(put("/api/settings")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"session_idle_minutes\":\"45\"}"))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(update.getResponse().getContentAsString().contains("\"45\""));

        Integer changed = jdbc.queryForObject(
                "SELECT setting_value FROM settings WHERE setting_key = 'session_idle_minutes'",
                String.class) == null ? 0 : Integer.parseInt(jdbc.queryForObject(
                "SELECT setting_value FROM settings WHERE setting_key = 'session_idle_minutes'",
                String.class));
        assertEquals(45, changed);
        Integer auditRows = jdbc.queryForObject(
                "SELECT COUNT(*) FROM audit_change WHERE action = '变更参数'", Integer.class);
        assertTrue(auditRows != null && auditRows >= 1);

        // 不存在的参数键 → 400
        MvcResult unknown = mockMvc.perform(put("/api/settings")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"no_such_key\":\"1\"}"))
                .andReturn();
        assertEquals(400, unknown.getResponse().getStatus());
        assertTrue(unknown.getResponse().getContentAsString().contains("SETTING_UNKNOWN"));

        // 普通员工无 page:settings → 403
        login("zhouyu", DEMO_PASSWORD);
        mockMvc.perform(get("/api/settings").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isForbidden());
        // 恢复默认值，别影响后续空闲超时行为
        mockMvc.perform(put("/api/settings")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"session_idle_minutes\":\"30\"}"))
                .andExpect(status().isOk());
    }

    /* ② 审计：两分页 + 导出 CSV + 无权限 403 */
    @Test
    @Order(2)
    void auditPagesAndExport() throws Exception {
        String adminToken = admin();

        mockMvc.perform(get("/api/audit/logins")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").isNumber())
                .andExpect(jsonPath("$.list[0].username").isNotEmpty());

        mockMvc.perform(get("/api/audit/changes")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.list[0].action").isNotEmpty());

        MvcResult export = mockMvc.perform(get("/api/audit/export?type=logins")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andReturn();
        String csv = export.getResponse().getContentAsString();
        assertTrue(csv.contains("时间,用户名,姓名,IP,结果,原因"));
        assertTrue(csv.contains("成功") || csv.contains("失败"));

        login("zhouyu", DEMO_PASSWORD);
        mockMvc.perform(get("/api/audit/logins").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/audit/export?type=logins")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isForbidden());
    }

    /* ③ 个人中心：资料 / 头像 / 偏好持久化 */
    @Test
    @Order(3)
    void profileRoundTrip() throws Exception {
        String token = login("liran", DEMO_PASSWORD);

        mockMvc.perform(put("/api/profile")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"position\":\"行政专员\"}"))
                .andExpect(status().isOk());
        String profile = getBody("/api/profile", token);
        assertTrue(profile.contains("行政专员"));

        // 先上传文件，再设头像
        MvcResult upload = mockMvc.perform(multipart("/api/files")
                        .file(new MockMultipartFile("file", "avatar.png", "image/png",
                                new byte[]{(byte) 0x89, 'P', 'N', 'G', 1, 2, 3}))
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token)))
                .andExpect(status().isCreated())
                .andReturn();
        String uploadBody = upload.getResponse().getContentAsString();
        String fileId = uploadBody.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(put("/api/profile/avatar")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fileId\":\"" + fileId + "\"}"))
                .andExpect(status().isNoContent());
        assertTrue(getBody("/api/profile", token).contains(fileId));

        // 偏好持久化
        mockMvc.perform(put("/api/profile/preference")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"colorMode\":\"dark\",\"primary\":{\"kind\":\"preset\",\"presetId\":\"ink\"}}"))
                .andExpect(status().isNoContent());
        String meBody = getBody("/api/auth/me", token);
        assertTrue(meBody.contains("\"dark\""));
        assertTrue(meBody.contains("preset"));

        // 非法类型拒绝
        MvcResult badExt = mockMvc.perform(multipart("/api/files")
                        .file(new MockMultipartFile("file", "virus.exe", "application/octet-stream",
                                new byte[]{1, 2, 3}))
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, token)))
                .andReturn();
        assertEquals(400, badExt.getResponse().getStatus());
        assertTrue(badExt.getResponse().getContentAsString().contains("FILE_TYPE_NOT_ALLOWED"));
    }

    /* ④ 工作台：计数 + 审计 / 设置块按权限裁剪 */
    @Test
    @Order(4)
    void dashboardTrimsByPermission() throws Exception {
        String adminToken = admin();
        String adminSummary = getBody("/api/dashboard/summary", adminToken);
        assertTrue(adminSummary.contains("\"users\":9"));
        assertTrue(adminSummary.contains("recentLogins"));
        assertTrue(adminSummary.contains("settingsOverview"));

        // 普通员工：无审计块（列表为空）、无参数速览
        login("zhouyu", DEMO_PASSWORD);
        String staffSummary = getBody("/api/dashboard/summary", cookie("zhouyu"));
        assertTrue(staffSummary.contains("recentLogins\":[]"));
        assertTrue(staffSummary.contains("settingsOverview\":{}"));
    }

    /* ⑤ 站内信：发送（权限点）/ 双视角 / 强制回执 / 未读 / 批量已读 / 删除 */
    @Test
    @Order(5)
    void messageFullFlow() throws Exception {
        String adminToken = admin();
        String liranId = userId("liran");
        String chenxiaoId = userId("chenxiao");

        // 无权限者发信 → 403（周雨无 message:send）
        login("zhouyu", DEMO_PASSWORD);
        mockMvc.perform(post("/api/messages")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientIds\":[\"" + liranId + "\"],\"text\":\"hi\"}"))
                .andExpect(status().isForbidden());

        // 管理员发给李冉 + 陈晓
        MvcResult send = mockMvc.perform(post("/api/messages")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientIds\":[\"" + liranId + "\",\"" + chenxiaoId
                                + "\"],\"text\":\"周五下午三点半会议室安全培训，请准时参加。\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        String sendBody = send.getResponse().getContentAsString();
        assertTrue(sendBody.contains("recipientCount\":2"));
        String messageId = sendBody.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");

        // 李冉未读 +1，读信 → 回执写入
        String liranToken = login("liran", DEMO_PASSWORD);
        Integer unreadBefore = jdbc.queryForObject(
                "SELECT COUNT(*) FROM message_recipient WHERE recipient_id = ? AND read_at IS NULL",
                Integer.class, liranId);
        assertTrue(unreadBefore != null && unreadBefore >= 1);

        MvcResult read = mockMvc.perform(get("/api/messages/" + messageId)
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, liranToken)))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(read.getResponse().getContentAsString().contains("安全培训"));

        // 回执名单（发送方）：1 已读（李冉）1 未读（陈晓）；message 块带原文与附件
        mockMvc.perform(get("/api/messages/" + messageId + "/receipts")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read[0].displayName").value("李冉"))
                .andExpect(jsonPath("$.unread[0].displayName").value("陈晓"))
                .andExpect(jsonPath("$.message.text").value(
                        org.hamcrest.Matchers.containsString("安全培训")))
                .andExpect(jsonPath("$.message.attachments").isArray());

        // 周雨（无 message:send）看别人回执 → 403
        mockMvc.perform(get("/api/messages/" + messageId + "/receipts")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isForbidden());

        // 全部已读（陈晓视角）→ 未读归零
        String chenxiaoToken = login("chenxiao", DEMO_PASSWORD);
        mockMvc.perform(put("/api/messages/read")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, chenxiaoToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"all\":true}"))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/messages/unread-count")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, chenxiaoToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(0));

        // 我发送的视角：此时陈晓已全部已读，两收件人均已读
        String sentBody = getBody("/api/messages?box=sent", adminToken);
        assertTrue(sentBody.contains("\"readCount\":2"));

        // 陈晓删除收件行 → 列表不再出现
        mockMvc.perform(delete("/api/messages/" + messageId)
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, chenxiaoToken)))
                .andExpect(status().isNoContent());
        String received = getBody("/api/messages?box=received", chenxiaoToken);
        assertFalse(received.contains("安全培训"));

        // 发信校验：超 5000 字拒绝
        String longText = "长".repeat(5001);
        mockMvc.perform(post("/api/messages")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientIds\":[\"" + liranId + "\"],\"text\":\"" + longText + "\"}"))
                .andExpect(status().isBadRequest());
    }

    /* ⑤b 收件人目录：message:send 可见（与 page:user 解耦），树形含人员；无权限 403 */
    @Test
    @Order(6)
    void recipientDirectoryGatedBySendPermission() throws Exception {
        String adminToken = admin();
        MvcResult dir = mockMvc.perform(get("/api/messages/directory")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isOk())
                .andReturn();
        String body = dir.getResponse().getContentAsString();
        assertTrue(body.contains("displayName"), "目录含人员");
        assertTrue(body.contains("children"), "目录为树形");

        // 无 message:send 的周雨 → 403
        login("zhouyu", DEMO_PASSWORD);
        mockMvc.perform(get("/api/messages/directory")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isForbidden());
    }

    /* ⑥ 恢复初始数据（最后跑）：会话清空、种子重灌、锚点重置、口令重发 */
    @Test
    @Order(20)
    void resetDemoRestoresFreshState() throws Exception {
        String adminToken = admin();
        Integer auditBefore = jdbc.queryForObject(
                "SELECT COUNT(*) FROM audit_login", Integer.class);
        assertTrue(auditBefore != null && auditBefore >= 9);

        mockMvc.perform(post("/api/settings/reset-demo")
                        .header(CSRF, "XMLHttpRequest")
                        .cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isNoContent());

        // 旧会话全部作废
        mockMvc.perform(get("/api/auth/me").cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken)))
                .andExpect(status().isUnauthorized());

        // 种子重灌：演示口令重新可登录；审计清零（种子不含审计登录? 含 9 条——重灌后为种子数）
        String liranToken = login("liran", DEMO_PASSWORD);
        assertNotNull(liranToken);
        String meBody = getBody("/api/auth/me", liranToken);
        assertTrue(meBody.contains("李冉"));

        // 周雨的角色恢复为普通员工（第五轮测试里她被改成审计员——重置应还原）
        login("zhouyu", DEMO_PASSWORD);
        mockMvc.perform(get("/api/audit/logins").cookie(new jakarta.servlet.http.Cookie(COOKIE, cookie("zhouyu"))))
                .andExpect(status().isForbidden());

        // 管理员口令重发：文件重新生成，可用新口令登录
        String adminToken2 = admin();
        mockMvc.perform(get("/api/users").cookie(new jakarta.servlet.http.Cookie(COOKIE, adminToken2)))
                .andExpect(status().isOk());

        // 锚点刷新
        String anchor = jdbc.queryForObject(
                "SELECT meta_value FROM app_meta WHERE meta_key = 'demo_installed_at'", String.class);
        assertNotNull(anchor);
    }

    private String userId(String username) {
        return jdbc.queryForObject("SELECT id FROM users WHERE username = ?", String.class, username);
    }
}
