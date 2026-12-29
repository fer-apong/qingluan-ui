package com.qingluan.admin.role;

import com.qingluan.admin.common.ApiException;
import com.qingluan.admin.user.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * 角色域四条（契约 role.yaml）：列表 / 新增 / 编辑（含权限点分配） /
 * 删除。@PreAuthorize 兜底——前端藏按钮是体验，这里的拒绝才是保证。
 */
@RestController
@RequestMapping("/api/roles")
public class RoleController {

    private final RoleService roleService;
    private final UserService userService;

    public RoleController(RoleService roleService, UserService userService) {
        this.roleService = roleService;
        this.userService = userService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('page:role')")
    public List<Map<String, Object>> list() {
        return roleService.list();
    }

    @PostMapping
    @PreAuthorize("hasAuthority('role:add')")
    public ResponseEntity<Map<String, Object>> create(@RequestBody CreateRequest body, HttpServletRequest request) {
        if (body == null || body.name() == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写角色名");
        }
        Map<String, Object> role = roleService.create(body.name(), body.description(),
                body.permissions(), currentUserId(), actorUsername(), actorName(), clientIp(request));
        return ResponseEntity.status(HttpStatus.CREATED).body(role);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('page:role')")
    public Map<String, Object> detail(@PathVariable String id) {
        return roleService.detail(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('role:edit')")
    public Map<String, Object> update(@PathVariable String id, @RequestBody UpdateRequest body, HttpServletRequest request) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写要修改的内容");
        }
        return roleService.update(id, body.name(), body.description(),
                body.permissions(), currentUserId(), actorUsername(), actorName(), clientIp(request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('role:delete')")
    public ResponseEntity<Void> delete(@PathVariable String id, HttpServletRequest request) {
        roleService.delete(id, currentUserId(), actorUsername(), actorName(), clientIp(request));
        return ResponseEntity.noContent().build();
    }

    private String currentUserId() {
        Authentication authentication = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    private String actorName() {
        return userService.actorName(currentUserId());
    }

    private String actorUsername() {
        return userService.actorUsername(currentUserId());
    }

    private String clientIp(HttpServletRequest request) {
        return request.getRemoteAddr();
    }



    public record CreateRequest(String name, String description, List<String> permissions) {
    }

    public record UpdateRequest(String name, String description, List<String> permissions) {
    }
}
