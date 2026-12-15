package com.qingluan.admin.message;

import com.qingluan.admin.common.ApiException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

/** 站内信接口（契约 message.yaml）：收发箱登录即可；发送 / 回执要权限点。 */
@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    private String currentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    public record SendRequest(List<String> recipientIds, String text, List<String> attachmentIds) {
    }

    public record MarkReadRequest(List<String> ids, boolean all) {
    }

    @GetMapping
    public Map<String, Object> list(@RequestParam(defaultValue = "received") String box,
                                    @RequestParam(defaultValue = "1") long page,
                                    @RequestParam(defaultValue = "20") long size) {
        String userId = currentUserId();
        if ("sent".equals(box)) {
            return messageService.pageSent(userId, page, size);
        }
        return messageService.pageReceived(userId, page, size);
    }

    /** 未读数：30 秒轮询，兼会话心跳。 */
    @GetMapping("/unread-count")
    public Map<String, Object> unreadCount() {
        return Map.of("count", messageService.unreadCount(currentUserId()));
    }

    /** 收件人目录：写消息抽屉的选人数据源（message:send，与 page:user 解耦）。 */
    @GetMapping("/directory")
    @PreAuthorize("hasAuthority('message:send')")
    public Map<String, Object> directory() {
        return messageService.directory();
    }

    @PostMapping
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('message:send')")
    public Map<String, Object> send(@RequestBody SendRequest body) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写消息内容");
        }
        return messageService.send(currentUserId(), body.recipientIds(),
                body.text(), body.attachmentIds());
    }

    /** 读消息：打开即写强制已读回执。 */
    @GetMapping("/{id}")
    public Map<String, Object> read(@PathVariable String id) {
        return messageService.read(id, currentUserId());
    }

    /** 回执名单：发送方查自己发的某条。 */
    @GetMapping("/{id}/receipts")
    @PreAuthorize("hasAuthority('message:send')")
    public Map<String, Object> receipts(@PathVariable String id) {
        return messageService.receipts(id, currentUserId());
    }

    @PutMapping("/read")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void markRead(@RequestBody MarkReadRequest body) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请指定要标记的消息");
        }
        messageService.markRead(currentUserId(), body.ids(), body.all());
    }

    @DeleteMapping("/{id}")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        messageService.delete(id, currentUserId());
    }
}
