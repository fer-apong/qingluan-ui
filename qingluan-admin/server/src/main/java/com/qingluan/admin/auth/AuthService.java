package com.qingluan.admin.auth;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.qingluan.admin.common.AuditService;
import com.qingluan.admin.entity.Role;
import com.qingluan.admin.entity.User;
import com.qingluan.admin.mapper.RoleMapper;
import com.qingluan.admin.mapper.RolePermissionMapper;
import com.qingluan.admin.mapper.UserMapper;
import com.qingluan.admin.security.SessionStore;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import static com.qingluan.admin.common.ApiException.badRequest;
import static com.qingluan.admin.common.ApiException.unauthorized;

/**
 * 认证业务：登录（限流 + 验证码 + 审计 + 单会话发放）、登出、me、
 * 改密（含首登强制改密清标记 + 全会话作废）、demo hint。
 * 用户查询走 MyBatis-Plus（用户管理轮迁移）；join 聚合留在 SQL 注解。
 */
@Service
public class AuthService {

    /** 口令文件路径（与 AdminBootstrap 同一属性：测试指临时目录，与 demo 分流）。 */
    @org.springframework.beans.factory.annotation.Value("${admin.password-file:data/admin-password.txt}")
    private String adminPasswordFile;

    /** 种子账号的固定演示口令（demo 专属，随 V900 种子入库的哈希对应）。 */
    public static final String DEMO_PASSWORD = "Ql@Demo#2026";

    private final UserMapper userMapper;
    private final RoleMapper roleMapper;
    private final RolePermissionMapper rolePermissionMapper;
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final SessionStore sessionStore;
    private final LoginRateLimiter rateLimiter;
    private final CaptchaService captchaService;
    private final AuditService auditService;

    public AuthService(UserMapper userMapper, RoleMapper roleMapper,
                       RolePermissionMapper rolePermissionMapper, JdbcTemplate jdbc,
                       PasswordEncoder passwordEncoder, SessionStore sessionStore,
                       LoginRateLimiter rateLimiter, CaptchaService captchaService,
                       AuditService auditService) {
        this.userMapper = userMapper;
        this.roleMapper = roleMapper;
        this.rolePermissionMapper = rolePermissionMapper;
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.sessionStore = sessionStore;
        this.rateLimiter = rateLimiter;
        this.captchaService = captchaService;
        this.auditService = auditService;
    }

    private User findUserByUsername(String username) {
        return userMapper.selectOne(new LambdaQueryWrapper<User>()
                .eq(User::getUsername, username));
    }

    private User findUserById(String id) {
        return userMapper.selectById(id);
    }

    private Map<String, Object> buildMe(User user) {
        List<Map<String, Object>> roles = new ArrayList<>();
        for (Role role : roleMapper.selectRolesOfUser(user.getId())) {
            Map<String, Object> roleMap = new LinkedHashMap<>();
            roleMap.put("id", role.getId());
            roleMap.put("name", role.getName());
            roles.add(roleMap);
        }

        Map<String, Object> primary = new LinkedHashMap<>();
        primary.put("kind", user.getPrefPrimaryKind());
        if (user.getPrefPresetId() != null) {
            primary.put("presetId", user.getPrefPresetId());
        }
        if (user.getPrefCustomColor() != null) {
            primary.put("custom", user.getPrefCustomColor());
        }
        Map<String, Object> preference = new LinkedHashMap<>();
        preference.put("colorMode", user.getPrefColorMode());
        preference.put("primary", primary);

        Map<String, Object> me = new LinkedHashMap<>();
        me.put("id", user.getId());
        me.put("username", user.getUsername());
        me.put("displayName", user.getDisplayName());
        me.put("deptPath", deptPath(user.getDeptId()));
        me.put("position", user.getPosition());
        me.put("roles", roles);
        me.put("permissions", rolePermissionMapper.selectByUser(user.getId()));
        me.put("preference", preference);
        me.put("mustChangePassword", Boolean.TRUE.equals(user.getMustChangePassword()));
        return me;
    }

    private String deptPath(String deptId) {
        if (deptId == null) {
            return null;
        }
        LinkedList<String> names = new LinkedList<>();
        String cursor = deptId;
        int guard = 0;
        while (cursor != null && guard++ < 10) {
            com.qingluan.admin.entity.Dept dept = jdbc.queryForObject(
                    "SELECT id, parent_id, name FROM dept WHERE id = ?",
                    (rs, i) -> {
                        var d = new com.qingluan.admin.entity.Dept();
                        d.setParentId(rs.getString("parent_id"));
                        d.setName(rs.getString("name"));
                        return d;
                    }, cursor);
            if (dept == null) {
                break;
            }
            names.addFirst(dept.getName());
            cursor = dept.getParentId();
        }
        return names.isEmpty() ? null : String.join(" / ", names);
    }

    private boolean captchaEnabled() {
        Integer enabled = jdbc.queryForObject(
                "SELECT CASE WHEN setting_value = 'true' THEN 1 ELSE 0 END FROM settings "
                        + "WHERE setting_key = 'captcha_enabled'", Integer.class);
        return enabled != null && enabled == 1;
    }

    /* ---------- 登录 / 登出 ---------- */

    public Map<String, Object> login(String username, String password,
                                     String captchaToken, String captchaCode,
                                     String ip, jakarta.servlet.http.HttpServletResponse response) {
        long locked = rateLimiter.lockedForSeconds(username);
        if (locked >= 0) {
            auditService.auditLogin(username, null, null, ip, false, "失败次数过多已锁定");
            throw badRequest("AUTH_LOGIN_LOCKED",
                    "失败次数过多，账号已临时锁定，请约 " + Math.round(locked / 60.0) + " 分钟后再试");
        }

        if (captchaEnabled()) {
            if (!captchaService.verify(captchaToken, captchaCode)) {
                auditService.auditLogin(username, null, null, ip, false, "验证码错误");
                rateLimiter.recordFailure(username);
                throw badRequest("AUTH_CAPTCHA_INVALID", "验证码不正确或已过期，请重新输入");
            }
        }

        User user = findUserByUsername(username);
        boolean passwordOk = user != null && user.getPasswordHash() != null
                && passwordEncoder.matches(password, user.getPasswordHash());
        if (user == null || !passwordOk) {
            auditService.auditLogin(username,
                    user == null ? null : user.getDisplayName(),
                    user == null ? null : user.getId(), ip, false, "口令或用户名错误");
            rateLimiter.recordFailure(username);
            throw unauthorized("AUTH_LOGIN_FAILED", "用户名或口令错误");
        }
        if (!"enabled".equals(user.getStatus())) {
            auditService.auditLogin(username, user.getDisplayName(), user.getId(),
                    ip, false, "账号已停用");
            throw badRequest("AUTH_ACCOUNT_DISABLED", "该账号已被停用，请联系管理员");
        }

        rateLimiter.reset(username);
        auditService.auditLogin(username, user.getDisplayName(), user.getId(), ip, true, null);
        user.setLastLoginAt(java.time.LocalDateTime.now());
        userMapper.updateById(user);

        SessionStore.Session session = sessionStore.create(user.getId(),
                rolePermissionMapper.selectByUser(user.getId()));

        org.springframework.http.ResponseCookie cookie =
                org.springframework.http.ResponseCookie.from(
                                com.qingluan.admin.security.TokenAuthFilter.COOKIE_NAME)
                        .value(session.token())
                        .httpOnly(true)
                        .sameSite("Lax")
                        .path("/")
                        .build();
        response.setHeader("Set-Cookie", cookie.toString());

        return buildMe(user);
    }

    public void logout(String token) {
        if (token != null) {
            sessionStore.revoke(token);
        }
    }

    /* ---------- me / 改密 ---------- */

    public Map<String, Object> me(String userId) {
        User user = findUserById(userId);
        if (user == null) {
            throw unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return buildMe(user);
    }

    @Transactional
    public void changePassword(String userId, String oldPassword, String newPassword) {
        User user = findUserById(userId);
        if (user == null) {
            throw unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        if (user.getPasswordHash() == null
                || !passwordEncoder.matches(oldPassword, user.getPasswordHash())) {
            throw badRequest("OLD_PASSWORD_WRONG", "原口令不正确");
        }
        if (newPassword != null && newPassword.equals(oldPassword)) {
            throw badRequest("PASSWORD_SAME", "新口令不能与原口令相同");
        }
        if (!PasswordPolicy.satisfied(newPassword)) {
            throw badRequest("PASSWORD_POLICY", PasswordPolicy.RULE_TEXT);
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(false);
        userMapper.updateById(user);
        auditService.auditChange(userId, user.getDisplayName(), "修改密码",
                user.getUsername() + "（" + user.getDisplayName() + "）", null);
        // demo 模式：admin 改密后同步更新口令文件（文件 = demo 里 admin
        // 当前口令的事实来源，hint 从它读出；不更新则 hint 显示旧口令
        // 导致登录失败）。交付模式不写文件——口令只存哈希。
        if ("admin".equals(user.getUsername())) {
            try {
                Files.writeString(
                        Path.of(adminPasswordFile),
                        """
                        青鸾Admin 管理员口令（已由用户修改）
                        ========================================
                        修改时间：%s
                        用户名：admin
                        口　令：%s
                        """.formatted(java.time.Instant.now().toString(), newPassword));
            } catch (Exception ignored) {
                // 文件写失败不阻断改密（hint 读不到 → 不显示口令行）
            }
        }
        // 改密作废本人全部会话（含当前——契约与裁定：改完需重新登录）
        sessionStore.revokeAllForUser(userId);
    }

    public Map<String, Object> demoHint() {
        List<User> users = userMapper.selectList(new LambdaQueryWrapper<User>()
                .eq(User::getStatus, "enabled")
                .orderByAsc(User::getUsername));
        Map<String, List<String>> roleNamesByUser = new LinkedHashMap<>();
        for (RoleMapper.UserRoleName row : roleMapper.selectAllUserRoleNames()) {
            roleNamesByUser.computeIfAbsent(row.userId(), k -> new ArrayList<>())
                    .add(row.roleName());
        }
        List<Map<String, Object>> accounts = new ArrayList<>();
        for (User user : users) {
            Map<String, Object> account = new LinkedHashMap<>();
            account.put("username", user.getUsername());
            account.put("displayName", user.getDisplayName());
            account.put("roleNames",
                    roleNamesByUser.getOrDefault(user.getId(), List.of()));
            // admin 口令从发放文件读出（demo 模式机器本机，安全边界在
            // @Profile("demo") —— 交付版此路由物理不存在）
            if ("admin".equals(user.getUsername())) {
                account.put("password", readAdminPasswordFromFile());
            }
            accounts.add(account);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("accounts", accounts);
        result.put("demoPassword", DEMO_PASSWORD);
        return result;
    }

    /** 从发放文件读 admin 口令；文件缺失返回 null（前端不显示口令行）。 */
    private String readAdminPasswordFromFile() {
        try {
            Path file = Path.of(adminPasswordFile);
            String text = Files.readString(file);
            for (String line : text.split("\n")) {
                if (line.strip().startsWith("口") && line.contains("：")) {
                    return line.substring(line.lastIndexOf('：') + 1).trim();
                }
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }
}
