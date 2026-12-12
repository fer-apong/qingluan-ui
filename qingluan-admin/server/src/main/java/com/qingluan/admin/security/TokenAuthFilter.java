package com.qingluan.admin.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.qingluan.admin.security.SessionStore.Session;

import java.io.IOException;
import java.util.List;
import java.util.Set;

/**
 * 会话认证过滤器。
 *
 * <ul>
 *   <li>解析 QL_SESSION cookie → SessionStore 校验（含滑动空闲过期）→
 *       把权限点快照填入 SecurityContext（供 @PreAuthorize 兜底拒绝）；</li>
 *   <li>CSRF 纵深第二道：写方法必须带自定义头 X-Requested-With
 *       （第一道是会话 cookie 的 SameSite=Lax）；</li>
 *   <li>空闲超时分钟数从业务参数表读（后台改、即时生效）。</li>
 * </ul>
 */
@Component
public class TokenAuthFilter extends OncePerRequestFilter {

    public static final String COOKIE_NAME = "QL_SESSION";
    public static final String CSRF_HEADER = "X-Requested-With";

    private static final Set<String> PUBLIC_PATHS = Set.of(
            "/api/health",
            "/api/auth/login",
            "/api/auth/captcha",
            "/api/auth/demo-hint");

    private final SessionStore sessionStore;
    private final JdbcTemplate jdbc;

    public TokenAuthFilter(SessionStore sessionStore, JdbcTemplate jdbc) {
        this.sessionStore = sessionStore;
        this.jdbc = jdbc;
    }

    private String cookieToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private int idleMinutes() {
        Integer minutes = jdbc.queryForObject(
                "SELECT setting_value FROM settings WHERE setting_key = 'session_idle_minutes'",
                Integer.class);
        return minutes == null || minutes < 1 ? 30 : minutes;
    }

    private void writeJson(HttpServletResponse response, int status, String code, String message)
            throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"code\":\"" + code + "\",\"message\":\"" + message + "\"}");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String path = request.getRequestURI();
        if (!path.startsWith("/api/")) {
            chain.doFilter(request, response);
            return;
        }

        String method = request.getMethod();
        boolean isWrite = !"GET".equals(method) && !"HEAD".equals(method) && !"OPTIONS".equals(method);
        boolean isPublic = PUBLIC_PATHS.contains(path);

        // CSRF 纵深第二道：写操作必须带自定义头（浏览器跨站自动请求不会带）
        if (isWrite && request.getHeader(CSRF_HEADER) == null) {
            writeJson(response, 403, "CSRF_INVALID", "缺少安全请求头，请刷新页面后重试");
            return;
        }

        if (!isPublic) {
            Session session = sessionStore.validate(cookieToken(request), idleMinutes())
                    .orElse(null);
            if (session == null) {
                writeJson(response, 401, "AUTH_SESSION_INVALID", "登录已失效，请重新登录");
                return;
            }
            List<SimpleGrantedAuthority> authorities = session.permissions().stream()
                    .map(SimpleGrantedAuthority::new)
                    .toList();
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(session.userId(), null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authentication);
            request.setAttribute("qingluan.sessionToken", session.token());
        }

        chain.doFilter(request, response);
    }
}
