package com.qingluan.admin.org;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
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
import java.util.LinkedList;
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

        Map<String, Dept> all = allDepts();
        Map<String, Map<String, Object>> nodes = new LinkedHashMap<>();
        for (Dept dept : deptMapper.selectList(null)) {
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", dept.getId());
            node.put("parentId", dept.getParentId());
            node.put("name", dept.getName());
            node.put("path", pathOf(dept.getId(), all));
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

    /** 完整路径（一级单位 / 部门 / 小组），与用户侧 deptPath 同分隔符。 */
    private String pathOf(String deptId, Map<String, Dept> depts) {
        LinkedList<String> names = new LinkedList<>();
        String cursor = deptId;
        int guard = 0;
        while (cursor != null && depts.containsKey(cursor) && guard++ < 10) {
            names.addFirst(depts.get(cursor).getName());
            cursor = depts.get(cursor).getParentId();
        }
        return String.join(" / ", names);
    }

    /** 同级重名拦截：同一父级下（根级互为同级）名称唯一；renameSelf = 改名时排除自己。 */
    private void requireSiblingNameFree(String parentId, String name, String renameSelf) {
        Long same = deptMapper.selectCount(new LambdaQueryWrapper<Dept>()
                .eq(parentId != null, Dept::getParentId, parentId)
                .isNull(parentId == null, Dept::getParentId)
                .eq(Dept::getName, name)
                .ne(renameSelf != null, Dept::getId, renameSelf));
        if (same != null && same > 0) {
            throw badRequest("ORG_NAME_DUPLICATE", "同级下已有同名部门，请换个名字");
        }
    }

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
        requireSiblingNameFree(parentId, name, null);

        Dept dept = new Dept();
        dept.setId(UUID.randomUUID().toString());
        dept.setParentId(parentId);
        dept.setName(name);
        dept.setSortOrder(sortOrder != null ? sortOrder : nextSiblingSortOrder(parentId));
        deptMapper.insert(dept);
        auditService.auditChange(actorId, actorUsername, actorName, ip, "新增部门",
                name, parentId == null ? "一级单位" : "上级：" + requireDept(parentId).getName());
        return view(dept);
    }

    /** 同级序列的下一个末位次序（追加语义：新增排最后）。 */
    private int nextSiblingSortOrder(String parentId) {
        List<Dept> siblings = deptMapper.selectList(new LambdaQueryWrapper<Dept>()
                .eq(parentId != null, Dept::getParentId, parentId)
                .isNull(parentId == null, Dept::getParentId));
        int max = 0;
        for (Dept sibling : siblings) {
            max = Math.max(max, sibling.getSortOrder());
        }
        return max + 1;
    }

    /** 改名（挪上级与排序走 move：一次挪动一条审计）。 */
    @Transactional
    public Map<String, Object> rename(String id, String name,
                                      String actorId, String actorUsername, String actorName, String ip) {
        Dept dept = requireDept(id);
        if (name == null || name.isBlank()) {
            throw badRequest("VALIDATION_FAILED", "请填写部门名称");
        }
        if (!name.equals(dept.getName())) {
            requireSiblingNameFree(dept.getParentId(), name, id);
            dept.setName(name);
            deptMapper.updateById(dept);
            auditService.auditChange(actorId, actorUsername, actorName, ip, "编辑部门", dept.getName(), null);
        }
        return view(dept);
    }

    /**
     * 挪动：挪上级与同级排序共用一个端点（契约 org.yaml#move）。
     * parentId 语义：null = 保持原上级（同级内排序）；空串 = 挪为一级单位；其他 = 目标上级 id。
     * index = 挪入后的同级位次（0 起，缺省或越界收敛到末尾）。落库前把受影响的同级序列重排 1..n。
     */
    @Transactional
    public Map<String, Object> move(String id, String parentId, Integer index,
                                    String actorId, String actorUsername, String actorName, String ip) {
        Dept dept = requireDept(id);
        Map<String, Dept> depts = allDepts();

        String targetParentId;
        if (parentId == null) {
            targetParentId = dept.getParentId();
        } else if (parentId.isBlank()) {
            targetParentId = null;
        } else {
            targetParentId = parentId;
        }

        if (targetParentId != null) {
            if (targetParentId.equals(id)) {
                throw badRequest("ORG_MOVE_CYCLES", "不能把部门挪到自己的下面");
            }
            if (deptMapper.selectById(targetParentId) == null) {
                throw badRequest("VALIDATION_FAILED", "目标上级部门不存在");
            }
            if (isDescendantOf(targetParentId, id, depts)) {
                throw badRequest("ORG_MOVE_CYCLES", "不能把部门挪到自己的下级下面");
            }
            int newDepth = depthOf(targetParentId, depts) + 1;
            int subtreeDepth = maxSubtreeDepth(id, depts);
            if (newDepth + subtreeDepth - 1 > MAX_DEPTH) {
                throw badRequest("ORG_DEPTH_EXCEEDED", "挪动后超过三层上限，请调整结构");
            }
        }

        boolean parentChanged = !java.util.Objects.equals(dept.getParentId(), targetParentId);
        dept.setParentId(targetParentId);
        String detail;

        /* 目标同级序列（不含自己）→ 插入位次 → 连自己一起重排 1..n */
        List<Dept> siblings = new ArrayList<>(deptMapper.selectList(new LambdaQueryWrapper<Dept>()
                .eq(targetParentId != null, Dept::getParentId, targetParentId)
                .isNull(targetParentId == null, Dept::getParentId)
                .ne(Dept::getId, id)));
        siblings.sort(Comparator.comparingInt(Dept::getSortOrder));
        int at = index == null ? siblings.size() : Math.max(0, Math.min(index, siblings.size()));
        siblings.add(at, dept);
        for (int i = 0; i < siblings.size(); i++) {
            Dept sibling = siblings.get(i);
            /* 挪动节点本身用 UpdateWrapper 显式 set parent_id：挪为一级
               单位时 parentId=null，updateById 的默认 NOT_NULL 策略会
               忽略 null 列——父级变更静默丢库（真机实锚第二例，与撞号
               同类：都是「写库不完整」）。同批的排序变更也一并在显式
               set 里带上 */
            if (sibling == dept) {
                sibling.setSortOrder(i + 1);
                deptMapper.update(null, new LambdaUpdateWrapper<Dept>()
                        .eq(Dept::getId, sibling.getId())
                        .set(Dept::getParentId, sibling.getParentId())
                        .set(Dept::getSortOrder, sibling.getSortOrder()));
            } else if (sibling.getSortOrder() != i + 1) {
                sibling.setSortOrder(i + 1);
                deptMapper.updateById(sibling);
            }
        }

        if (parentChanged) {
            detail = targetParentId == null ? "挪为一级单位"
                    : "上级改为：" + depts.get(targetParentId).getName();
        } else {
            detail = "排序调整";
        }
        auditService.auditChange(actorId, actorUsername, actorName, ip, "调整组织结构", dept.getName(), detail);
        return view(dept);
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

    private Map<String, Object> view(Dept dept) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", dept.getId());
        view.put("parentId", dept.getParentId());
        view.put("name", dept.getName());
        view.put("path", pathOf(dept.getId(), allDepts()));
        view.put("sortOrder", dept.getSortOrder());
        return view;
    }
}
