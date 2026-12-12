package com.qingluan.admin.security;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 服务端会话存储（不透明令牌 + 内存表）。裁定要点全部机器化在这里：
 *
 * <ul>
 *   <li>不用 JWT——会话必须「能收回」；</li>
 *   <li>单会话策略：同账号新登录挤掉旧会话（latestByUser 只留一个）；</li>
 *   <li>滑动空闲过期：每次校验刷新 lastSeenAt，超时即作废；</li>
 *   <li>作废规则：改密 / 停用 / 角色权限变更 → revokeAllForUser
 *       （会话里带权限点快照，重登后才拿到新权限）。</li>
 * </ul>
 *
 * <p>内存兜底单机形态；上集群时换 Redis 实现，接口不变。
 */
@Component
public class SessionStore {

    public record Session(String token, String userId, List<String> permissions, Instant lastSeenAt) {
    }

    private final Map<String, Session> byToken = new ConcurrentHashMap<>();
    /** 单会话策略：userId → 当前唯一有效 token */
    private final Map<String, String> latestByUser = new ConcurrentHashMap<>();

    /** 发放会话；同账号旧会话一律挤掉。 */
    public Session create(String userId, List<String> permissions) {
        String previous = latestByUser.remove(userId);
        if (previous != null) {
            byToken.remove(previous);
        }
        String token = UUID.randomUUID().toString();
        Session session = new Session(token, userId, List.copyOf(permissions), Instant.now());
        byToken.put(token, session);
        latestByUser.put(userId, token);
        return session;
    }

    /** 校验 + 滑动续期；过期 / 不存在返回 empty。 */
    public java.util.Optional<Session> validate(String token, int idleMinutes) {
        if (token == null) {
            return java.util.Optional.empty();
        }
        Session session = byToken.get(token);
        if (session == null) {
            return java.util.Optional.empty();
        }
        Instant expiresAt = session.lastSeenAt().plusSeconds(idleMinutes * 60L);
        if (Instant.now().isAfter(expiresAt)) {
            revoke(token);
            return java.util.Optional.empty();
        }
        Session refreshed = new Session(session.token(), session.userId(),
                session.permissions(), Instant.now());
        byToken.put(token, refreshed);
        return java.util.Optional.of(refreshed);
    }

    public void revoke(String token) {
        Session removed = byToken.remove(token);
        if (removed != null) {
            latestByUser.remove(removed.userId(), token);
        }
    }

    /** 作废某用户的全部会话（改密 / 停用 / 角色权限变更时调用）。 */
    public void revokeAllForUser(String userId) {
        String token = latestByUser.remove(userId);
        if (token != null) {
            byToken.remove(token);
        }
    }

    /** 作废全部会话（恢复初始数据等「回到安装态」的动作后调用）。 */
    public void revokeAll() {
        byToken.clear();
        latestByUser.clear();
    }
}
