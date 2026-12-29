package com.qingluan.admin.role;

import com.qingluan.admin.common.ApiException;
import com.qingluan.admin.common.AuditService;
import com.qingluan.admin.mapper.RoleMapper;
import com.qingluan.admin.mapper.RolePermissionMapper;
import com.qingluan.admin.mapper.UserRoleMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * 角色域：角色 = 权限点的命名集合（契约 role.yaml 四条）。
 * 内置角色不可删（契约口径）；删除角色先摘成员关联再删本体；
 * 权限点全集走静态白名单（与种子同一份，契约「枚举进公共模型」）。
 */
@Service
public class RoleService {

    /** 权限点白名单（与 V900+V902 种子同一份全集；新增权限点先改这里与种子）。
        漂移实锤两连（2026-12-25 全量提交撞出）：page:org 曾长期缺失
        （V900 就有、白名单 20 点漏它）、user:delete 缺失（V902 追加时
        漏改这里）——凡提交含缺失点的角色编辑全部 400。 */
    public static final Set<String> PERMISSION_WHITELIST = Set.of(
            "page:user", "page:org", "page:role", "page:settings", "page:audit",
            "user:add", "user:edit", "user:toggle", "user:resetPwd", "user:assignRole",
            "user:delete",
            "org:add", "org:edit", "org:delete",
            "role:add", "role:edit", "role:delete",
            "settings:edit", "settings:resetDemo",
            "audit:export", "message:send");

    private final RoleMapper roleMapper;
    private final RolePermissionMapper rolePermissionMapper;
    private final UserRoleMapper userRoleMapper;
    private final JdbcTemplate jdbc;
    private final AuditService auditService;

    /** 操作者登录名（审计快照用）：JdbcTemplate 实时反查；账号已删返回 null。 */
    public String actorUsername(String userId) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT username FROM users WHERE id = ? AND deleted_at IS NULL", userId);
        return rows.isEmpty() ? null : rows.get(0).get("username").toString();
    }

    public RoleService(RoleMapper roleMapper, RolePermissionMapper rolePermissionMapper,
                       UserRoleMapper userRoleMapper, JdbcTemplate jdbc, AuditService auditService) {
        this.roleMapper = roleMapper;
        this.rolePermissionMapper = rolePermissionMapper;
        this.userRoleMapper = userRoleMapper;
        this.jdbc = jdbc;
        this.auditService = auditService;
    }

    public List<Map<String, Object>> list() {
        /* 一条聚合查询出成员数；权限点逐角色取（角色量小，N 次点查够用） */
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT r.id, r.name, r.description, r.builtin, "
                        + "(SELECT COUNT(*) FROM user_role ur WHERE ur.role_id = r.id) AS user_count "
                        + "FROM role r ORDER BY r.builtin DESC, r.created_at, r.name");
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", row.get("id"));
            item.put("name", row.get("name"));
            item.put("description", row.get("description") == null ? "" : row.get("description"));
            item.put("permissions", rolePermissionMapper.selectByRole((String) row.get("id")));
            item.put("builtin", Boolean.TRUE.equals(row.get("builtin")));
            item.put("userCount", ((Number) row.get("user_count")).intValue());
            out.add(item);
        }
        return out;
    }

    @Transactional
    public Map<String, Object> create(String name, String description, List<String> permissions,
                                      String actorId, String actorUsername, String actorName, String ip) {
        requireName(name);
        requirePermissions(permissions);
        ensureNameFree(name, null);

        String id = UUID.randomUUID().toString();
        jdbc.update("INSERT INTO role (id, name, description, builtin) VALUES (?, ?, ?, FALSE)",
                id, name, description == null ? "" : description);
        for (String permission : permissions) {
            rolePermissionMapper.insert(id, permission);
        }
        auditService.auditChange(actorId, actorUsername, actorName, ip, "新增角色", name,
                "权限点 " + permissions.size() + " 个");
        return detail(id);
    }

    @Transactional
    public Map<String, Object> update(String id, String name, String description,
                                      List<String> permissions,
                                      String actorId, String actorUsername, String actorName, String ip) {
        var role = roleMapper.selectById(id);
        if (role == null) {
            throw ApiException.notFound("角色不存在或已被删除");
        }
        /* 系统管理员角色锁（2026-12-25 admin 被删事故防线）：r-admin 的
           名称与权限点集合不可修改——权限点被删减/清空的效果等同删除
           角色（把系统变成无人能管）。描述可改（展示语义允许演进）。
           删除入口已有 ROLE_BUILTIN 拒绝，这里是第二个入口。 */
        if ("r-admin".equals(id)) {
            if (name != null && !name.equals(role.getName())) {
                throw ApiException.badRequest("ROLE_SYSTEM_NAME", "系统管理员角色的名称不可修改");
            }
            if (permissions != null && !List.copyOf(permissions).containsAll(
                    rolePermissionMapper.selectByRole(id))) {
                throw ApiException.badRequest("ROLE_SYSTEM_PERM",
                        "系统管理员角色的权限点不可移除（只允许追加）——权限点被删减等同删除角色");
            }
        }
        requirePermissions(permissions);
        if (name != null && !name.equals(role.getName())) {
            requireName(name);
            ensureNameFree(name, id);
        }
        if (name != null) {
            jdbc.update("UPDATE role SET name = ? WHERE id = ?", name, id);
        }
        if (description != null) {
            jdbc.update("UPDATE role SET description = ? WHERE id = ?", description, id);
        }
        if (permissions != null) {
            // 自救账号不变式：移除 page:user 前，排除经由本角色获得它的启用用户，
            // 归零说明有人只靠这个角色进用户管理页（409 LAST_ADMIN）
            if (!permissions.contains("page:user")
                    && userRoleMapper.countPageUserSurvivorsExcludingRole(id) == 0) {
                throw ApiException.conflict("LAST_ADMIN",
                        "移除 page:user 会让挂此角色的账号失去管理入口——系统至少保留一个能进「用户管理」自救的账号");
            }
            rolePermissionMapper.deleteByRole(id);
            for (String permission : permissions) {
                rolePermissionMapper.insert(id, permission);
            }
        }
        String finalName = name != null ? name : role.getName();
        auditService.auditChange(actorId, actorUsername, actorName, ip, "更新角色", finalName,
                permissions != null ? "权限点 " + permissions.size() + " 个" : "仅基础信息");
        return detail(id);
    }

    @Transactional
    public void delete(String id, String actorId, String actorUsername, String actorName, String ip) {
        var role = roleMapper.selectById(id);
        if (role == null) {
            throw ApiException.notFound("角色不存在或已被删除");
        }
        if (Boolean.TRUE.equals(role.getBuiltin())) {
            throw ApiException.badRequest("ROLE_BUILTIN", "内置角色不可删除");
        }
        /* 先摘成员关联再删本体（user_role 外键无级联）；权限关联一并清 */
        userRoleMapper.deleteByRole(id);
        rolePermissionMapper.deleteByRole(id);
        roleMapper.deleteById(id);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "删除角色", role.getName(), null);
    }

    public Map<String, Object> detail(String id) {
        var role = roleMapper.selectById(id);
        if (role == null) {
            throw ApiException.notFound("角色不存在或已被删除");
        }
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", role.getId());
        item.put("name", role.getName());
        item.put("description", role.getDescription() == null ? "" : role.getDescription());
        item.put("permissions", rolePermissionMapper.selectByRole(id));
        item.put("builtin", Boolean.TRUE.equals(role.getBuiltin()));
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM user_role WHERE role_id = ?", Integer.class, id);
        item.put("userCount", count == null ? 0 : count);
        return item;
    }

    private void requireName(String name) {
        if (name == null || name.isBlank()) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写角色名");
        }
    }

    private void ensureNameFree(String name, String exceptId) {
        Integer dup = jdbc.queryForObject(
                "SELECT COUNT(*) FROM role WHERE name = ? AND (? IS NULL OR id <> ?)",
                Integer.class, name, exceptId, exceptId == null ? "" : exceptId);
        if (dup != null && dup > 0) {
            throw ApiException.badRequest("ROLE_NAME_TAKEN", "角色名已被占用，换一个");
        }
    }

    private void requirePermissions(List<String> permissions) {
        if (permissions == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请指定权限点集合");
        }
        for (String permission : permissions) {
            if (!PERMISSION_WHITELIST.contains(permission)) {
                throw ApiException.badRequest("VALIDATION_FAILED", "未知权限点：" + permission);
            }
        }
    }
}
