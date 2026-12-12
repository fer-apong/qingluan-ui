package com.qingluan.admin.settings;

import org.springframework.context.annotation.Profile;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.qingluan.admin.security.SessionStore;

/**
 * 恢复初始数据接口——只在 demo profile 注册，交付版此路由不存在（404）。
 * 会话作废放在事务提交之后（重灌后所有人重新登录，hint 恢复口令显示）。
 */
@RestController
@RequestMapping("/api/settings")
@Profile("demo")
public class ResetDemoController {

    private final DemoResetService demoResetService;
    private final SessionStore sessionStore;

    public ResetDemoController(DemoResetService demoResetService, SessionStore sessionStore) {
        this.demoResetService = demoResetService;
        this.sessionStore = sessionStore;
    }

    @PostMapping("/reset-demo")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('settings:resetDemo')")
    public void resetDemo() throws Exception {
        demoResetService.reset();
        sessionStore.revokeAll();
    }
}
