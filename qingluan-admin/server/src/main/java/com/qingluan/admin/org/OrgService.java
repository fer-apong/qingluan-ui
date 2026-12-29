package com.qingluan.admin.org;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.qingluan.admin.common.ApiException;
import com.qingluan.admin.common.AuditService;
import com.qingluan.admin.entity.Dept;
import com.qingluan.admin.entity.User;
import com.qingluan.admin.mapper.DeptMapper;
import com.qingluan.admin.mapper.UserMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static com.qingluan.admin.common.ApiException.badRequest;
import static com.qingluan.admin.common.ApiException.notFound;

/**
 * 组织架构业务：树查询（登录即可）、增删改（org:add/edit/delete）。
 * 红线：层级最多三层（一级单位—部门—小组）；挪动防成环、防超层、
 * 防自挂；删除有人或挂子级一律拒绝（中文错误码区分原因）。
 */
@Service
public class OrgService {

    private final DeptMapper deptMapper;
    private final UserMapper userMapper;
    private final AuditService auditService;

    public OrgService(DeptMapper deptMapper, UserMapper userMapper, AuditService auditService) {
        this.deptMapper = deptMapper;
        this.userMapper = userMapper;
        this.auditService = auditService;
    }

    private static final int MAX_DEPTH = 3;

    /* ---------- 树 ---------- */

    public List<Map<String, Object>> tree() {
        // 契约 DirectoryDept：每节点带直接隶属用户（选人组件与树节点人数的
        // 数据源）。ghost 行（已删除系统账号）不算——墓碑不进活人名册
        Map<String, List<Map<String, Object>>> usersByDept = new LinkedHashMap<>();
        for (User user : userMapper.selectList(
                new LambdaQueryWrapper<User>().isNull(User::getDeletedAt))) {
            if (user.getDeptId() == null) {
                continue;
            }
            Map<String, Object> view = new LinkedHashMap<>();
            view.put("id", user.getId());
            view.put("displayName", user.getDisplayName());
            view.put("username", user.getUsername());
            usersByDept.computeIfAbsent(user.getDeptId(), k -> new ArrayList<>()).add(view);
        }

        Map<String, Map<String, Object>> nodes = new LinkedHashMap<>();
        for (Dept dept : deptMapper.selectList(null)) {
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", dept.getId());
            node.put("parentId", dept.getParentId());
            node.put("name", dept.getName());
            node.put("sortOrder", dept.getSortOrder());
            node.put("users", usersByDept.getOrDefault(dept.getId(), List.of()));
            node.put("children", new ArrayList<Map<String, Object>>());
            nodes.put(dept.getId(), node);
        }
        List<Map<String, Object>> roots = new ArrayList<>();
        for (Map<String, Object> node : nodes.values()) {
            String parentId = (String) node.get("parentId");
            Map<String, Object> parent = parentId == null ? null : nodes.get(parentId);
            if (parent == null) {
                roots.add(node);
            } else {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> children = (List<Map<String, Object>>) parent.get("children");
                children.add(node);
            }
        }
        sortRecursive(roots);
        return roots;
    }

    @SuppressWarnings("unchecked")
    private void sortRecursive(List<Map<String, Object>> nodes) {
        nodes.sort(Comparator.comparingInt(n ->
                n.get("sortOrder") instanceof Integer i ? i : 0));
        for (Map<String, Object> node : nodes) {
            sortRecursive((List<Map<String, Object>>) node.get("children"));
        }
    }

    /* ---------- 层级计算 ---------- */

    private int depthOf(String deptId, Map<String, Dept> depts) {
        int depth = 0;
        String cursor = deptId;
        int guard = 0;
        while (cursor != null && depts.containsKey(cursor) && guard++ < 10) {
            depth++;
            cursor = depts.get(cursor).getParentId();
        }
        return depth;
    }

    private boolean isDescendantOf(String candidateId, String ancestorId, Map<String, Dept> depts) {
        String cursor = candidateId;
        int guard = 0;
        while (cursor != null && depts.containsKey(cursor) && guard++ < 10) {
            if (cursor.equals(ancestorId)) {
                return true;
            }
            cursor = depts.get(cursor).getParentId();
        }
        return false;
    }

    private Map<String, Dept> allDepts() {
        Map<String, Dept> map = new LinkedHashMap<>();
        for (Dept dept : deptMapper.selectList(null)) {
            map.put(dept.getId(), dept);
        }
        return map;
    }

    private Dept requireDept(String id) {
        Dept dept = deptMapper.selectById(id);
        if (dept == null) {
            throw notFound("部门不存在或已被删除");
        }
        return dept;
    }

    /** 操作者显示名（审计落库用）。 */
    public String actorName(String userId) {
        User user = userMapper.selectById(userId);
        return user == null ? "未知用户" : user.getDisplayName();
    }

    /** 操作者登录名（审计快照用）：与 actorName 同口径实时反查；账号已删返回 null。 */
    public String actorUsername(String userId) {
        User user = userMapper.selectById(userId);
        return user == null ? null : user.getUsername();
    }

    /* ---------- 增 / 改 / 删 ---------- */

    @Transactional
    public Map<String, Object> create(String name, String parentId, Integer sortOrder,
                                      String actorId, String actorUsername, String actorName, String ip) {
        if (name == null || name.isBlank()) {
            throw badRequest("VALIDATION_FAILED", "请填写部门名称");
        }
        if (parentId != null && parentId.isBlank()) {
            parentId = null;
        }
        int depth;
        if (parentId == null) {
            depth = 1;
        } else {
            if (deptMapper.selectById(parentId) == null) {
                throw badRequest("VALIDATION_FAILED", "上级部门不存在");
            }
            Map<String, Dept> depts = allDepts();
            depth = depthOf(parentId, depts) + 1;
        }
        if (depth > MAX_DEPTH) {
            throw badRequest("ORG_DEPTH_EXCEEDED",
                    "组织层级最多三层（一级单位—部门—小组），不能再往下建");
        }

        Dept dept = new Dept();
        dept.setId(UUID.randomUUID().toString());
        dept.setParentId(parentId);
        dept.setName(name);
        dept.setSortOrder(sortOrder == null ? 0 : sortOrder);
        deptMapper.insert(dept);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "新增部门",
                name, parentId == null ? "一级单位" : "上级：" + requireDept(parentId).getName());
        return view(dept, 0);
    }

    @Transactional
    public Map<String, Object> update(String id, String name, String parentId,
                                      Integer sortOrder, String actorId, String actorUsername, String actorName, String ip) {
        Dept dept = requireDept(id);
        Map<String, Dept> depts = allDepts();

        if (parentId != null && parentId.isBlank()) {
            parentId = null;
        }
        if (parentId != null && !parentId.equals(dept.getParentId())) {
            if (parentId.equals(id)) {
                throw badRequest("ORG_MOVE_CYCLES", "不能把部门挪到自己的下面");
            }
            if (deptMapper.selectById(parentId) == null) {
                throw badRequest("VALIDATION_FAILED", "目标上级部门不存在");
            }
            if (isDescendantOf(parentId, id, depts)) {
                throw badRequest("ORG_MOVE_CYCLES", "不能把部门挪到自己的下级下面");
            }
            int newDepth = depthOf(parentId, depts) + 1;
            int subtreeDepth = maxSubtreeDepth(id, depts);
            if (newDepth + subtreeDepth - 1 > MAX_DEPTH) {
                throw badRequest("ORG_DEPTH_EXCEEDED", "挪动后超过三层上限，请调整结构");
            }
            dept.setParentId(parentId);
        }
        if (name != null && !name.isBlank()) {
            dept.setName(name);
        }
        if (sortOrder != null) {
            dept.setSortOrder(sortOrder);
        }
        deptMapper.updateById(dept);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "编辑部门", dept.getName(), null);
        return view(dept, 0);
    }

    private int maxSubtreeDepth(String deptId, Map<String, Dept> depts) {
        int max = 0;
        for (Dept dept : depts.values()) {
            if (dept.getId().equals(deptId)) {
                continue;
            }
            if (isDescendantOf(dept.getId(), deptId, depts)) {
                max = Math.max(max, depthOf(dept.getId(), depts));
            }
        }
        return max - depthOf(deptId, depts) + 1;
    }

    @Transactional
    public void delete(String id, String actorId, String actorUsername, String actorName, String ip) {
        Dept dept = requireDept(id);
        Long children = deptMapper.selectCount(new LambdaQueryWrapper<Dept>()
                .eq(Dept::getParentId, id));
        if (children != null && children > 0) {
            throw badRequest("ORG_DELETE_HAS_CHILDREN", "该部门下还有下级部门，请先处理下级");
        }
        Long users = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .eq(User::getDeptId, id));
        if (users != null && users > 0) {
            throw badRequest("ORG_DELETE_HAS_USERS", "该部门下还有 " + users + " 名用户，请先转移他们");
        }
        deptMapper.deleteById(id);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "删除部门", dept.getName(), null);
    }

    /* ---------- 视图 ---------- */

    private Map<String, Object> view(Dept dept, int userCount) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", dept.getId());
        view.put("parentId", dept.getParentId());
        view.put("name", dept.getName());
        view.put("sortOrder", dept.getSortOrder());
        return view;
    }
}
