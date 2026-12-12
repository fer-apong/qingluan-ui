package com.qingluan.admin.auth;

import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * 演示账号提示接口——只在 demo profile 注册，交付版此路由不存在（404）。
 * 这是「演示模式口令展示豁免」的机器边界：豁免只活在 demo 里。
 */
@RestController
@RequestMapping("/api/auth")
@Profile("demo")
public class DemoHintController {

    private final AuthService authService;

    public DemoHintController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/demo-hint")
    public Map<String, Object> demoHint() {
        return authService.demoHint();
    }
}
