package com.qingluan.admin.auth;

import com.qingluan.admin.common.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** 认证域接口：登录 / 登出 / me / 改密 / 验证码。demo-hint 见 DemoHintController。 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final CaptchaService captchaService;

    public AuthController(AuthService authService, CaptchaService captchaService) {
        this.authService = authService;
        this.captchaService = captchaService;
    }

    public record LoginRequest(String username, String password,
                               String captchaToken, String captchaCode) {
    }

    public record ChangePasswordRequest(String oldPassword, String newPassword) {
    }

    private String currentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    private String sessionToken(HttpServletRequest request) {
        Object token = request.getAttribute("qingluan.sessionToken");
        return token == null ? null : token.toString();
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody LoginRequest body,
                                     HttpServletRequest request,
                                     HttpServletResponse response) {
        if (body == null || isBlank(body.username()) || isBlank(body.password())) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请输入用户名和口令");
        }
        return authService.login(body.username(), body.password(),
                body.captchaToken(), body.captchaCode(),
                request.getRemoteAddr(), response);
    }

    @PostMapping("/logout")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request, HttpServletResponse response) {
        authService.logout(sessionToken(request));
        response.setHeader("Set-Cookie",
                org.springframework.http.ResponseCookie.from("QL_SESSION").value("")
                        .httpOnly(true).sameSite("Lax").path("/").maxAge(0).build().toString());
    }

    @GetMapping("/me")
    public Map<String, Object> me() {
        return authService.me(currentUserId());
    }

    @PutMapping("/password")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void changePassword(@RequestBody ChangePasswordRequest body) {
        if (body == null || isBlank(body.oldPassword()) || isBlank(body.newPassword())) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请输入原口令和新口令");
        }
        authService.changePassword(currentUserId(), body.oldPassword(), body.newPassword());
    }

    @GetMapping("/captcha")
    public CaptchaService.CaptchaImage captcha() {
        return captchaService.generate();
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
