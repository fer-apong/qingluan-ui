package com.qingluan.admin.user;

import com.qingluan.admin.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 用户管理接口（契约 user.yaml）。页面权限 page:user，按钮权限逐条
 * @PreAuthorize 兜底——前端藏按钮是体验，这里的拒绝才是保证。
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    private String currentUserId() {
        Authentication authentication = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    private String actorUsername() {
        return userService.actorUsername(currentUserId());
    }

    private String actorName() {
        return userService.actorName(currentUserId());
    }

    public record CreateRequest(String username, String displayName, String deptId,
                                String position, String email, String phone,
                                java.util.List<String> roleIds) {
    }

    public record UpdateRequest(String displayName, String deptId, String position,
                                String email, String phone) {
    }

    public record StatusRequest(String status) {
    }

    public record RolesRequest(java.util.List<String> roleIds) {
    }

    public record BatchStatusRequest(java.util.List<String> ids, String status) {
    }

    @GetMapping
    @PreAuthorize("hasAuthority('page:user')")
    public Map<String, Object> list(@RequestParam(required = false) String keyword,
                                    @RequestParam(required = false) String deptId,
                                    @RequestParam(required = false) String status,
                                    @RequestParam(required = false) String roleIds,
                                    @RequestParam(defaultValue = "1") long page,
                                    @RequestParam(defaultValue = "20") long size) {
        return userService.page(keyword, deptId, status, roleIds, page, size);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('page:user')")
    public Map<String, Object> detail(@PathVariable String id) {
        return userService.detail(id);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('user:add')")
    public ResponseEntity<Map<String, Object>> create(@RequestBody CreateRequest body, jakarta.servlet.http.HttpServletRequest request) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写用户信息");
        }
        UserService.CreateResult result = userService.create(body.username(), body.displayName(),
                body.deptId(), body.position(), body.email(), body.phone(), body.roleIds(),
                currentUserId(), actorUsername(), actorName(), clientIp(request));
        Map<String, Object> responseBody = new LinkedHashMap<>();
        responseBody.put("user", result.user());
        responseBody.put("initialPassword", result.initialPassword());
        return ResponseEntity.status(HttpStatus.CREATED).body(responseBody);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('user:edit')")
    public Map<String, Object> update(@PathVariable String id, @RequestBody UpdateRequest body, jakarta.servlet.http.HttpServletRequest request) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写要修改的内容");
        }
        return userService.update(id, body.displayName(), body.deptId(), body.position(),
                body.email(), body.phone(),
                currentUserId(), actorUsername(), actorName(), clientIp(request));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('user:toggle')")
    public Map<String, Object> setStatus(@PathVariable String id, @RequestBody StatusRequest body, jakarta.servlet.http.HttpServletRequest request) {
        if (body == null || body.status() == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请指定目标状态");
        }
        return userService.setStatus(id, body.status(), currentUserId(), actorUsername(), actorName(), clientIp(request));
    }

    @PutMapping("/{id}/password-reset")
    @PreAuthorize("hasAuthority('user:resetPwd')")
    public Map<String, Object> resetPassword(@PathVariable String id, jakarta.servlet.http.HttpServletRequest request) {
        String initialPassword = userService.resetPassword(id, currentUserId(), actorUsername(), actorName(), clientIp(request));
        return Map.of("initialPassword", initialPassword);
    }

    @PostMapping("/batch-status")
    @PreAuthorize("hasAuthority('user:toggle')")
    public Map<String, Object> batchStatus(@RequestBody BatchStatusRequest body, jakarta.servlet.http.HttpServletRequest request) {
        if (body == null || body.ids() == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请指定要变更的用户");
        }
        return userService.batchStatus(body.ids(), body.status(), currentUserId(), actorUsername(), actorName(), clientIp(request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('user:delete')")
    public ResponseEntity<Void> deleteUser(@PathVariable String id, jakarta.servlet.http.HttpServletRequest request) {
        userService.delete(id, currentUserId(), actorUsername(), actorName(), clientIp(request));
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/roles")
    @PreAuthorize("hasAuthority('user:assignRole')")
    public Map<String, Object> assignRoles(@PathVariable String id, @RequestBody RolesRequest body, jakarta.servlet.http.HttpServletRequest request) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请指定角色列表");
        }
        return userService.assignRoles(id, body.roleIds(), currentUserId(), actorUsername(), actorName(), clientIp(request));
    }

    private String clientIp(jakarta.servlet.http.HttpServletRequest request) {
        return request.getRemoteAddr();
    }
}
