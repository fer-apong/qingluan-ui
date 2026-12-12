package com.qingluan.admin.settings;

import com.qingluan.admin.common.ApiException;
import com.qingluan.admin.entity.User;
import com.qingluan.admin.mapper.UserMapper;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** 系统设置接口（契约 settings.yaml）：页面权限 page:settings。 */
@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final SettingsService settingsService;
    private final UserMapper userMapper;

    public SettingsController(SettingsService settingsService, UserMapper userMapper) {
        this.settingsService = settingsService;
        this.userMapper = userMapper;
    }

    private String currentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    private String actorName() {
        User user = userMapper.selectById(currentUserId());
        return user == null ? "未知用户" : user.getDisplayName();
    }

    @GetMapping
    @PreAuthorize("hasAuthority('page:settings')")
    public Map<String, Object> all() {
        return settingsService.all();
    }

    @PutMapping
    @PreAuthorize("hasAuthority('settings:edit')")
    public Map<String, Object> update(@RequestBody Map<String, String> changes) {
        if (changes == null || changes.isEmpty()) {
            throw ApiException.badRequest("VALIDATION_FAILED", "没有要修改的参数");
        }
        settingsService.update(changes, currentUserId(), actorName());
        return settingsService.all();
    }
}
