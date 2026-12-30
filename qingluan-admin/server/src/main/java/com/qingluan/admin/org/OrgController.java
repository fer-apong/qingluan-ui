package com.qingluan.admin.org;

import com.qingluan.admin.common.ApiException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** 组织架构接口（契约 org.yaml）：树查询登录即可；增删改要权限点。 */
@RestController
@RequestMapping("/api/org")
public class OrgController {

    private final OrgService orgService;

    public OrgController(OrgService orgService) {
        this.orgService = orgService;
    }

    private String currentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    private String actorName() {
        return orgService.actorName(currentUserId());
    }

    private String actorUsername() {
        return orgService.actorUsername(currentUserId());
    }

    private String clientIp(HttpServletRequest request) {
        return request.getRemoteAddr();
    }

    public record CreateRequest(String name, String parentId, Integer sortOrder) {
    }

    public record UpdateRequest(String name) {
    }

    public record MoveRequest(String parentId, Integer index) {
    }

    @GetMapping("/tree")
    public List<Map<String, Object>> tree() {
        return orgService.tree();
    }

    @PostMapping("/depts")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('org:add')")
    public Map<String, Object> create(@RequestBody CreateRequest body, HttpServletRequest request) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写部门信息");
        }
        return orgService.create(body.name(), body.parentId(), body.sortOrder(),
                currentUserId(), actorUsername(), actorName(), clientIp(request));
    }

    @PutMapping("/depts/{id}")
    @PreAuthorize("hasAuthority('org:edit')")
    public Map<String, Object> rename(@PathVariable String id, @RequestBody UpdateRequest body, HttpServletRequest request) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写要修改的内容");
        }
        return orgService.rename(id, body.name(),
                currentUserId(), actorUsername(), actorName(), clientIp(request));
    }

    @PutMapping("/depts/{id}/move")
    @PreAuthorize("hasAuthority('org:edit')")
    public Map<String, Object> move(@PathVariable String id, @RequestBody MoveRequest body, HttpServletRequest request) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写挪动信息");
        }
        return orgService.move(id, body.parentId(), body.index(),
                currentUserId(), actorUsername(), actorName(), clientIp(request));
    }

    @DeleteMapping("/depts/{id}")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('org:delete')")
    public void delete(@PathVariable String id, HttpServletRequest request) {
        orgService.delete(id, currentUserId(), actorUsername(), actorName(), clientIp(request));
    }
}
