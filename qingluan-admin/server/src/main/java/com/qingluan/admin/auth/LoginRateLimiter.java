package com.qingluan.admin.auth;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 登录失败限流（防暴力破解，机器保证）。固定规则：15 分钟窗口内同一
 * 用户名失败 5 次 → 锁定至窗口结束；登录成功即清零。内存实现兜底单机。
 */
@Component
public class LoginRateLimiter {

    private static final int WINDOW_MINUTES = 15;
    private static final int MAX_FAILURES = 5;

    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    private synchronized Deque<Instant> dequeFor(String username) {
        return failures.computeIfAbsent(username, k -> new ArrayDeque<>());
    }

    /** 锁定中则返回剩余等待的秒数；未锁返回 -1。 */
    public synchronized long lockedForSeconds(String username) {
        Deque<Instant> deque = dequeFor(username);
        Instant windowStart = Instant.now().minusSeconds(WINDOW_MINUTES * 60L);
        while (!deque.isEmpty() && deque.peekFirst().isBefore(windowStart)) {
            deque.pollFirst();
        }
        if (deque.size() < MAX_FAILURES) {
            return -1;
        }
        Instant unlockAt = deque.peekFirst().plusSeconds(WINDOW_MINUTES * 60L);
        return Math.max(1, unlockAt.getEpochSecond() - Instant.now().getEpochSecond());
    }

    public synchronized void recordFailure(String username) {
        dequeFor(username).addLast(Instant.now());
    }

    public synchronized void reset(String username) {
        failures.remove(username);
    }
}
