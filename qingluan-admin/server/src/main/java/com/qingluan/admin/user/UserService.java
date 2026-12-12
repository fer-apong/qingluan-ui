package com.qingluan.admin.user;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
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
        view.put("status", user.getStatus());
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

    /* ---------- 列表 / 详情 ---------- */

    public Map<String, Object> page(String keyword, String deptId, String status,
                                    long page, long size) {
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
        if (deptIds != null) {
            wrapper.in(User::getDeptId, deptIds);
        }
        if (status != null && !status.isBlank()) {
            wrapper.eq(User::getStatus, status);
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
        User user = userMapper.selectById(id);
        if (user == null) {
            throw notFound("用户不存在或已被删除");
        }
        return toView(user, allDepts());
    }

    /* ---------- 新增 / 编辑 ---------- */

    public record CreateResult(Map<String, Object> user, String initialPassword) {
    }

    @Transactional
    public CreateResult create(String username, String displayName, String deptId,
                               String position, List<String> roleIds,
                               String actorId, String actorName) {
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
        if (deptId != null && deptMapper.selectById(deptId) == null) {
            throw badRequest("VALIDATION_FAILED", "所属部门不存在");
        }
        String initialPassword = RandomPasswords.generate();

        User user = new User();
        user.setId(UUID.randomUUID().toString());
        user.setUsername(username);
        user.setDisplayName(displayName);
        user.setPasswordHash(passwordEncoder.encode(initialPassword));
        user.setMustChangePassword(true);
        user.setDeptId(deptId);
        user.setPosition(position);
        user.setStatus("enabled");
        user.setPrefColorMode("system");
        user.setPrefPrimaryKind("default");
        user.setCreatedAt(LocalDateTime.now());
        userMapper.insert(user);

        for (String roleId : distinctRoles(roleIds)) {
            userRoleMapper.insert(user.getId(), roleId);
        }

        auditService.auditChange(actorId, actorName, "新增用户",
                username + "（" + displayName + "）", "部门：" + deptPath(deptId, allDepts()));
        return new CreateResult(toView(userMapper.selectById(user.getId()), allDepts()),
                initialPassword);
    }

    @Transactional
    public Map<String, Object> update(String id, String displayName, String deptId,
                                      String position, String actorId, String actorName) {
        User user = userMapper.selectById(id);
        if (user == null) {
            throw notFound("用户不存在或已被删除");
        }
        if (deptId != null && deptMapper.selectById(deptId) == null) {
            throw badRequest("VALIDATION_FAILED", "所属部门不存在");
        }
        if (displayName != null && !displayName.isBlank()) {
            user.setDisplayName(displayName);
        }
        if (deptId != null) {
            user.setDeptId(deptId);
        }
        if (position != null) {
            user.setPosition(position);
        }
        userMapper.updateById(user);
        auditService.auditChange(actorId, actorName, "编辑用户",
                user.getUsername() + "（" + user.getDisplayName() + "）", null);
        return toView(user, allDepts());
    }

    /* ---------- 启停 / 重置 / 角色 ---------- */

    @Transactional
    public Map<String, Object> setStatus(String id, String status,
                                         String actorId, String actorName) {
        User user = userMapper.selectById(id);
        if (user == null) {
            throw notFound("用户不存在或已被删除");
        }
        if (!"enabled".equals(status) && !"disabled".equals(status)) {
            throw badRequest("VALIDATION_FAILED", "状态取值不合法");
        }
        if (id.equals(actorId)) {
            throw badRequest("USER_SELF_OPERATION",
                    status.equals("disabled") ? "不能停用自己的账号" : "不能通过启停操作变更自己的状态");
        }
        user.setStatus(status);
        userMapper.updateById(user);
        if ("disabled".equals(status)) {
            // 停用即作废该用户全部会话（裁定三规则之二）
            sessionStore.revokeAllForUser(id);
        }
        auditService.auditChange(actorId, actorName,
                "disabled".equals(status) ? "停用账号" : "启用账号",
                user.getUsername() + "（" + user.getDisplayName() + "）", null);
        return toView(user, allDepts());
    }

    @Transactional
    public String resetPassword(String id, String actorId, String actorName) {
        User user = userMapper.selectById(id);
        if (user == null) {
            throw notFound("用户不存在或已被删除");
        }
        String newPassword = RandomPasswords.generate();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(true);
        userMapper.updateById(user);
        sessionStore.revokeAllForUser(id);
        auditService.auditChange(actorId, actorName, "重置密码",
                user.getUsername() + "（" + user.getDisplayName() + "）", null);
        return newPassword;
    }

    @Transactional
    public Map<String, Object> assignRoles(String id, List<String> roleIds,
                                           String actorId, String actorName) {
        User user = userMapper.selectById(id);
        if (user == null) {
            throw notFound("用户不存在或已被删除");
        }
        if (id.equals(actorId)) {
            throw badRequest("USER_SELF_OPERATION", "不能修改自己的角色（防止权限自锁或越权）");
        }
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
        auditService.auditChange(actorId, actorName, "授予角色",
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
}
