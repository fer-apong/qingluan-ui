package com.qingluan.admin.user;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.qingluan.admin.common.ApiException;
import com.qingluan.admin.common.AuditService;
import com.qingluan.admin.common.RandomPasswords;
import com.qingluan.admin.entity.Dept;
import com.qingluan.admin.entity.Role;
import com.qingluan.admin.entity.User;
import com.qingluan.admin.mapper.DeptMapper;
import com.qingluan.admin.mapper.RoleMapper;
import com.qingluan.admin.mapper.UserMapper;
import com.qingluan.admin.mapper.UserRoleMapper;
import com.qingluan.admin.security.SessionStore;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static com.qingluan.admin.common.ApiException.badRequest;
import static com.qingluan.admin.common.ApiException.notFound;

/**
 * 用户管理业务（列表 / 详情 / 新增 / 编辑 / 启停 / 重置密码 / 改角色）。
 *
 * <p>裁定要点全在这层：无物理删除只有启停；停用 / 改角色 / 重置密码
 * 即作废该用户全部会话；自己不能停用 / 改自己的角色（自锁防线）；
 * 新增与重置的一次性明文口令只在本响应出现。审计全接线。
 */
@Service
public class UserService {

    private final UserMapper userMapper;
    private final DeptMapper deptMapper;
    private final RoleMapper roleMapper;
    private final UserRoleMapper userRoleMapper;
    private final SessionStore sessionStore;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public UserService(UserMapper userMapper, DeptMapper deptMapper, RoleMapper roleMapper,
                       UserRoleMapper userRoleMapper, SessionStore sessionStore,
                       PasswordEncoder passwordEncoder, AuditService auditService) {
        this.userMapper = userMapper;
        this.deptMapper = deptMapper;
        this.roleMapper = roleMapper;
        this.userRoleMapper = userRoleMapper;
        this.sessionStore = sessionStore;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    /* ---------- 组装 ---------- */

    private Map<String, Dept> allDepts() {
        Map<String, Dept> map = new LinkedHashMap<>();
        for (Dept dept : deptMapper.selectList(null)) {
            map.put(dept.getId(), dept);
        }
        return map;
    }

    /** 空串归一为 null（可选字段：不填即无）。 */
    private static String blankToNull(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }

    /** 联系方式格式校验（均可选；填了才校验）。纯展示/触达字段，不唯一。 */
    private static void requireValidContact(String email, String phone) {
        String e = blankToNull(email);
        if (e != null && !e.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw badRequest("VALIDATION_FAILED", "邮箱格式不正确");
        }
        String ph = blankToNull(phone);
        if (ph != null && !ph.matches("^[0-9+\\-()\\s]{5,32}$")) {
            throw badRequest("VALIDATION_FAILED", "电话格式不正确");
        }
    }

    private String deptPath(String deptId, Map<String, Dept> depts) {
        if (deptId == null || !depts.containsKey(deptId)) {
            return null;
        }
        List<String> names = new ArrayList<>();
        String cursor = deptId;
        int guard = 0;
        while (cursor != null && depts.containsKey(cursor) && guard++ < 10) {
            Dept dept = depts.get(cursor);
            names.addFirst(dept.getName());
            cursor = dept.getParentId();
        }
        return String.join(" / ", names);
    }

    private List<Map<String, Object>> roleMaps(String userId) {
        List<Map<String, Object>> roles = new ArrayList<>();
        for (Role role : roleMapper.selectRolesOfUser(userId)) {
            Map<String, Object> roleMap = new LinkedHashMap<>();
            roleMap.put("id", role.getId());
            roleMap.put("name", role.getName());
            roles.add(roleMap);
        }
        return roles;
    }

    private Map<String, Object> toView(User user, Map<String, Dept> depts) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", user.getId());
        view.put("username", user.getUsername());
        view.put("displayName", user.getDisplayName());
        view.put("deptId", user.getDeptId());
        view.put("deptPath", deptPath(user.getDeptId(), depts));
        view.put("position", user.getPosition());
        view.put("email", user.getEmail());
        view.put("phone", user.getPhone());
        view.put("status", user.getStatus());
        view.put("isSystem", Boolean.TRUE.equals(user.getIsSystem()));
        view.put("roles", roleMaps(user.getId()));
        view.put("createdAt", user.getCreatedAt() == null ? null
                : user.getCreatedAt().toString());
        view.put("lastLoginAt", user.getLastLoginAt() == null ? null
                : user.getLastLoginAt().toString());
        return view;
    }

    /** 操作者显示名（审计落库用）。 */
    public String actorName(String userId) {
        User user = userMapper.selectById(userId);
        return user == null ? "未知用户" : user.getDisplayName();
    }

    /** 操作者登录名（审计快照用）：与 actorName 同口径实时反查。
        账号已删（幽灵化）时返回 null——审计落 null 展示「—」。 */
    public String actorUsername(String userId) {
        User user = userMapper.selectById(userId);
        return user == null ? null : user.getUsername();
    }

    /* ---------- 列表 / 详情 ---------- */

    public Map<String, Object> page(String keyword, String deptId, String status,
                                    String roleIds, long page, long size) {
        Map<String, Dept> depts = allDepts();

        Set<String> deptIds = null;
        if (deptId != null && !deptId.isBlank()) {
            // 按部门过滤含全部下级
            deptIds = new HashSet<>();
            for (Dept dept : depts.values()) {
                String cursor = dept.getId();
                int guard = 0;
                boolean hit = false;
                while (cursor != null && guard++ < 10) {
                    if (cursor.equals(deptId)) {
                        hit = true;
                        break;
                    }
                    Dept d = depts.get(cursor);
                    cursor = d == null ? null : d.getParentId();
                }
                if (hit) {
                    deptIds.add(dept.getId());
                }
            }
            if (deptIds.isEmpty()) {
                deptIds.add("__none__");
            }
        }

        LambdaQueryWrapper<User> wrapper = new LambdaQueryWrapper<User>();
        // 已删除账号（ghost）不出列表——登录名已释放，行只是引用的墓碑
        wrapper.isNull(User::getDeletedAt);
        if (deptIds != null) {
            wrapper.in(User::getDeptId, deptIds);
        }
        if (status != null && !status.isBlank()) {
            wrapper.eq(User::getStatus, status);
        }
        if (roleIds != null && !roleIds.isBlank()) {
            // 按角色过滤，多选 OR：各角色成员 id 求并集
            Set<String> hit = new HashSet<>();
            for (String roleId : roleIds.split(",")) {
                if (!roleId.isBlank()) {
                    hit.addAll(userRoleMapper.selectUserIdsByRole(roleId.trim()));
                }
            }
            if (hit.isEmpty()) {
                hit.add("__none__");
            }
            wrapper.in(User::getId, hit);
        }
        if (keyword != null && !keyword.isBlank()) {
            wrapper.and(w -> w.like(User::getUsername, keyword)
                    .or().like(User::getDisplayName, keyword));
        }
        wrapper.orderByDesc(User::getCreatedAt);

        Page<User> result = userMapper.selectPage(new Page<>(page, Math.min(size, 200)), wrapper);
        List<Map<String, Object>> list = result.getRecords().stream()
                .map(user -> toView(user, depts))
                .toList();

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("list", list);
        body.put("total", result.getTotal());
        body.put("page", result.getCurrent());
        body.put("size", result.getSize());
        return body;
    }

    public Map<String, Object> detail(String id) {
        return toView(requireLive(id), allDepts());
    }

    /* ---------- 新增 / 编辑 ---------- */

    public record CreateResult(Map<String, Object> user, String initialPassword) {
    }

    @Transactional
    public CreateResult create(String username, String displayName, String deptId,
                               String position, String email, String phone, List<String> roleIds,
                               String actorId, String actorUsername, String actorName, String ip) {
        if (username == null || username.isBlank()) {
            throw badRequest("VALIDATION_FAILED", "请填写登录名");
        }
        if (displayName == null || displayName.isBlank()) {
            throw badRequest("VALIDATION_FAILED", "请填写姓名");
        }
        if (userMapper.selectCount(new LambdaQueryWrapper<User>()
                .eq(User::getUsername, username)) > 0) {
            throw badRequest("USER_USERNAME_TAKEN", "登录名已被占用，请换一个（同名可在末尾加数字）");
        }
        /* deptId 必填（契约 UserCreate required；无部门用户在组织树与站内信选人里不可见） */
        if (deptId == null || deptId.isBlank()) {
            throw badRequest("VALIDATION_FAILED", "请选择部门");
        }
        if (deptMapper.selectById(deptId) == null) {
            throw badRequest("VALIDATION_FAILED", "所属部门不存在");
        }
        requireValidContact(email, phone);
        String initialPassword = RandomPasswords.generate();

        User user = new User();
        user.setId(UUID.randomUUID().toString());
        user.setUsername(username);
        user.setDisplayName(displayName);
        user.setPasswordHash(passwordEncoder.encode(initialPassword));
        user.setMustChangePassword(true);
        user.setDeptId(deptId);
        user.setPosition(position);
        user.setEmail(blankToNull(email));
        user.setPhone(blankToNull(phone));
        user.setStatus("enabled");
        user.setPrefColorMode("system");
        user.setPrefPrimaryKind("default");
        user.setCreatedAt(LocalDateTime.now());
        userMapper.insert(user);

        for (String roleId : distinctRoles(roleIds)) {
            userRoleMapper.insert(user.getId(), roleId);
        }

        auditService.auditChange(actorId, actorUsername, actorName, ip, "新增用户",
                username + "（" + displayName + "）", "部门：" + deptPath(deptId, allDepts()));
        return new CreateResult(toView(userMapper.selectById(user.getId()), allDepts()),
                initialPassword);
    }

    @Transactional
    public Map<String, Object> update(String id, String displayName, String deptId,
                                      String position, String email, String phone,
                                      String actorId, String actorUsername, String actorName, String ip) {
        User user = requireLive(id);
        /* deptId 必填（契约 UserUpdate required）：编辑不得把用户改成无部门 */
        if (deptId == null || deptId.isBlank()) {
            throw badRequest("VALIDATION_FAILED", "请选择部门");
        }
        if (deptMapper.selectById(deptId) == null) {
            throw badRequest("VALIDATION_FAILED", "所属部门不存在");
        }
        requireValidContact(email, phone);
        if (displayName != null && !displayName.isBlank()) {
            user.setDisplayName(displayName);
        }
        user.setDeptId(deptId);
        user.setEmail(blankToNull(email));
        user.setPhone(blankToNull(phone));
        if (position != null) {
            user.setPosition(position);
        }
        userMapper.updateById(user);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "编辑用户",
                user.getUsername() + "（" + user.getDisplayName() + "）", null);
        return toView(user, allDepts());
    }

    /** 按 id 取「活账号」：不存在或已 ghost 化（删除系统账号）一律 404。
        写路径统一从这里取目标——对已删账号的任何操作都不该有反应。 */
    private User requireLive(String id) {
        User user = userMapper.selectById(id);
        if (user == null || user.getDeletedAt() != null) {
            throw notFound("用户不存在或已被删除");
        }
        return user;
    }

    /* ---------- 启停 / 重置 / 角色 ---------- */

    /** 自救账号不变式：任意时刻「启用且拥有 page:user」的账号 ≥ 1。
        被变更者从计数中排除——排除后归零说明本次变更会锁死系统（409 LAST_ADMIN）。
        被变更者本来就不拥有 page:user 时数学上恒安全（非成员不影响计数）。 */
    private void ensurePageUserSurvivor(Collection<String> excludedUserIds) {
        if (userRoleMapper.countPageUserSurvivors(excludedUserIds) == 0) {
            throw ApiException.conflict("LAST_ADMIN",
                    "不能移除最后一个可管理用户的账号——系统至少保留一个能进「用户管理」自救的账号");
        }
    }

    /** 系统管理员角色 id（V1 种子内置，builtin=TRUE）。锚定 id 而非
        builtin 泛化：本系统「能接管系统管理」的角色就是这一个。 */
    static final String SYSTEM_ROLE_ID = "r-admin";

    /** 交棒不变式（2026-12-25 admin 被删事故防线收紧）：任意时刻
        「启用且持有系统管理员角色」的账号 ≥ 1——page:user 只代表
        「能看用户列表」（人事专员也有），不代表「能接管系统管理」。
        删除/摘除系统管理员的判定必须锚角色，不能锚权限点。 */
    private void ensureSystemAdminSurvivor(Collection<String> excludedUserIds) {
        if (userRoleMapper.countSystemAdminSurvivors(excludedUserIds) == 0) {
            throw ApiException.conflict("LAST_ADMIN",
                    "不能移除最后一个系统管理员——系统至少保留一个持有「系统管理员」角色的启用账号");
        }
    }

    @Transactional
    public Map<String, Object> setStatus(String id, String status,
                                         String actorId, String actorUsername, String actorName, String ip) {
        User user = requireLive(id);
        if (!"enabled".equals(status) && !"disabled".equals(status)) {
            throw badRequest("VALIDATION_FAILED", "状态取值不合法");
        }
        if (id.equals(actorId)) {
            throw badRequest("USER_SELF_OPERATION",
                    status.equals("disabled") ? "不能停用自己的账号" : "不能通过启停操作变更自己的状态");
        }
        if (Boolean.TRUE.equals(user.getIsSystem())) {
            throw ApiException.conflict("USER_SYSTEM_PROTECTED",
                    "系统账号不可停用——它是首启引导账号，可新建另一个管理员后删除它来交棒");
        }
        if ("disabled".equals(status)) {
            ensurePageUserSurvivor(Set.of(id));
        }
        user.setStatus(status);
        userMapper.updateById(user);
        if ("disabled".equals(status)) {
            // 停用即作废该用户全部会话（裁定三规则之二）
            sessionStore.revokeAllForUser(id);
        }
        auditService.auditChange(actorId, actorUsername, actorName, ip,
                "disabled".equals(status) ? "停用账号" : "启用账号",
                user.getUsername() + "（" + user.getDisplayName() + "）", null);
        return toView(user, allDepts());
    }

    @Transactional
    public String resetPassword(String id, String actorId, String actorUsername, String actorName, String ip) {
        User user = requireLive(id);
        String newPassword = RandomPasswords.generate();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(true);
        userMapper.updateById(user);
        sessionStore.revokeAllForUser(id);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "重置密码",
                user.getUsername() + "（" + user.getDisplayName() + "）", null);
        return newPassword;
    }

    @Transactional
    public Map<String, Object> assignRoles(String id, List<String> roleIds,
                                           String actorId, String actorUsername, String actorName, String ip) {
        User user = requireLive(id);
        if (id.equals(actorId)) {
            throw badRequest("USER_SELF_OPERATION", "不能修改自己的角色（防止权限自锁或越权）");
        }
        if (Boolean.TRUE.equals(user.getIsSystem())) {
            throw badRequest("USER_SYSTEM_ROLE_LOCKED",
                    "系统账号的角色不可变更——它是系统管理能力的持有锚点，变更会破坏交棒判定");
        }
        ensurePageUserSurvivor(Set.of(id));
        List<String> distinct = distinctRoles(roleIds);
        List<String> assignedNames = new ArrayList<>();
        for (String roleId : distinct) {
            Role role = roleMapper.selectById(roleId);
            if (role == null) {
                throw badRequest("VALIDATION_FAILED", "存在不存在的角色，请刷新后重选");
            }
            assignedNames.add(role.getName());
        }
        userRoleMapper.deleteByUser(id);
        for (String roleId : distinct) {
            userRoleMapper.insert(id, roleId);
        }
        sessionStore.revokeAllForUser(id);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "授予角色",
                user.getUsername() + "（" + user.getDisplayName() + "）",
                "角色：" + String.join("、", assignedNames));
        return toView(user, allDepts());
    }

    private List<String> distinctRoles(List<String> roleIds) {
        if (roleIds == null) {
            return List.of();
        }
        Set<String> unique = new java.util.LinkedHashSet<>();
        for (String roleId : roleIds) {
            if (roleId != null && !roleId.isBlank()) {
                unique.add(roleId);
            }
        }
        return new ArrayList<>(unique);
    }

    /* ---------- 批量启停 / 删除系统账号 ---------- */

    @Transactional
    public Map<String, Object> batchStatus(List<String> ids, String status,
                                           String actorId, String actorUsername, String actorName, String ip) {
        if (ids == null || ids.isEmpty()) {
            throw badRequest("VALIDATION_FAILED", "请指定要变更的用户");
        }
        if (!"enabled".equals(status) && !"disabled".equals(status)) {
            throw badRequest("VALIDATION_FAILED", "状态取值不合法");
        }
        Set<String> distinct = new LinkedHashSet<>(ids);
        if (distinct.contains(actorId)) {
            throw badRequest("USER_SELF_OPERATION", "批量操作不能包含自己");
        }
        List<User> targets = new ArrayList<>();
        for (String id : distinct) {
            User user = userMapper.selectById(id);
            if (user == null) {
                throw notFound("用户不存在或已被删除");
            }
            if (Boolean.TRUE.equals(user.getIsSystem())) {
                throw ApiException.conflict("USER_SYSTEM_PROTECTED",
                        "批量操作包含系统账号——它只可通过新建管理员后删除来交棒");
            }
            targets.add(user);
        }
        // 事务全成全败：把整批 ids 一起从幸存者计数中排除做一次判定
        if ("disabled".equals(status)) {
            ensurePageUserSurvivor(distinct);
        }
        int updated = 0;
        for (User user : targets) {
            user.setStatus(status);
            userMapper.updateById(user);
            if ("disabled".equals(status)) {
                sessionStore.revokeAllForUser(user.getId());
            }
            auditService.auditChange(actorId, actorUsername, actorName, ip,
                    "disabled".equals(status) ? "停用账号" : "启用账号",
                    user.getUsername() + "（" + user.getDisplayName() + "）", "批量操作");
            updated++;
        }
        return Map.of("updated", updated);
    }

    /** 删除系统账号 = ghost 化交棒（管理员交棒：先建新管理员再删 admin）。
        行不物理删——站内信 / 审计对它有外键引用且历史不可篡改：登录名立即
        释放（username 改 ghost-<id>）、口令与资料清空、永久不可登录；
        历史引用的显示名统一「已删除的系统账号」。业务用户无物理删除的
        裁定不变——走到这里的目标一定是 isSystem。 */
    @Transactional
    public void delete(String id, String actorId, String actorUsername, String actorName, String ip) {
        User user = requireLive(id);
        if (!Boolean.TRUE.equals(user.getIsSystem())) {
            throw ApiException.conflict("USER_DELETE_FORBIDDEN", "业务用户不支持删除，请使用停用");
        }
        ensureSystemAdminSurvivor(Set.of(id));
        // MP updateById 忽略 null 字段（12-12 陷阱）——清空必须显式 set
        LambdaUpdateWrapper<User> clear = new LambdaUpdateWrapper<User>();
        clear.eq(User::getId, id)
                .set(User::getUsername, "ghost-" + id)
                .set(User::getPasswordHash, null)
                .set(User::getDisplayName, "已删除的系统账号")
                .set(User::getPosition, null)
                .set(User::getAvatarFileId, null)
                .set(User::getDeptId, null)
                .set(User::getStatus, "disabled")
                .set(User::getDeletedAt, java.time.LocalDateTime.now());
        userMapper.update(null, clear);
        userRoleMapper.deleteByUser(id);
        sessionStore.revokeAllForUser(id);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "删除系统账号",
                user.getUsername() + "（已删除的系统账号）", "管理员交棒：登录名已释放，历史引用保留");
    }
}
