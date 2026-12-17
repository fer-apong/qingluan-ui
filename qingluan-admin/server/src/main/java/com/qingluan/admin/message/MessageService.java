package com.qingluan.admin.message;

import com.qingluan.admin.common.ApiException;
import com.qingluan.admin.entity.Dept;
import com.qingluan.admin.entity.Message;
import com.qingluan.admin.entity.User;
import com.qingluan.admin.mapper.FileMapper;
import com.qingluan.admin.mapper.MessageAttachmentMapper;
import com.qingluan.admin.mapper.MessageMapper;
import com.qingluan.admin.mapper.MessageRecipientMapper;
import com.qingluan.admin.mapper.DeptMapper;
import com.qingluan.admin.mapper.UserMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static com.qingluan.admin.common.ApiException.badRequest;
import static com.qingluan.admin.common.ApiException.forbidden;
import static com.qingluan.admin.common.ApiException.notFound;

/**
 * 站内信业务：双视角（收到的 / 我发送的）、发送（权限点控制）、
 * 强制已读回执（打开即写）、未读数（轮询兼会话心跳）、批量已读、
 * 收件箱删除（软删）。
 */
@Service
public class MessageService {

    private final MessageMapper messageMapper;
    private final MessageRecipientMapper recipientMapper;
    private final MessageAttachmentMapper attachmentMapper;
    private final FileMapper fileMapper;
    private final UserMapper userMapper;
    private final DeptMapper deptMapper;

    public MessageService(MessageMapper messageMapper,
                          MessageRecipientMapper recipientMapper,
                          MessageAttachmentMapper attachmentMapper,
                          FileMapper fileMapper,
                          UserMapper userMapper, DeptMapper deptMapper) {
        this.messageMapper = messageMapper;
        this.recipientMapper = recipientMapper;
        this.attachmentMapper = attachmentMapper;
        this.fileMapper = fileMapper;
        this.userMapper = userMapper;
        this.deptMapper = deptMapper;
    }

    public Map<String, Object> pageReceived(String userId, long page, long size) {
        long offset = (Math.max(1, page) - 1) * size;
        List<Map<String, Object>> list = recipientMapper.selectReceived(userId, size, offset);
        long total = recipientMapper.countReceived(userId);
        List<Map<String, Object>> items = list.stream().map(this::receivedView).toList();
        return pageBody(items, total, page, size);
    }

    public Map<String, Object> pageSent(String userId, long page, long size) {
        long offset = (Math.max(1, page) - 1) * size;
        List<Map<String, Object>> list = recipientMapper.selectSent(userId, size, offset);
        long total = recipientMapper.countSent(userId);
        List<Map<String, Object>> items = list.stream().map(this::sentView).toList();
        return pageBody(items, total, page, size);
    }

    public int unreadCount(String userId) {
        return recipientMapper.countUnread(userId);
    }

    /** 收件人目录：部门树 + 各部门直属人员。写消息抽屉的选人数据源——
        与 page:user 解耦：能发信（message:send）就能选人，不需要用户
        管理权限。部门按 sort_order、人员按姓名排序；空部门保留
        （展示组织结构）。 */
    public Map<String, Object> directory() {
        List<Dept> depts = deptMapper.selectList(null);
        List<User> users = userMapper.selectList(null);
        List<Dept> sorted = depts.stream()
                .sorted(Comparator.comparing(Dept::getSortOrder,
                                Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Dept::getName,
                                Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        Map<String, Map<String, Object>> nodeById = new LinkedHashMap<>();
        Map<String, List<Map<String, Object>>> usersByDept = new LinkedHashMap<>();
        for (User user : users.stream()
                .sorted(Comparator.comparing(User::getDisplayName,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList()) {
            if (user.getDeptId() == null) continue;
            usersByDept.computeIfAbsent(user.getDeptId(), k -> new ArrayList<>())
                    .add(Map.of("id", user.getId(),
                            "displayName", user.getDisplayName(),
                            "username", user.getUsername()));
        }
        for (Dept dept : sorted) {
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", dept.getId());
            node.put("name", dept.getName());
            node.put("users", usersByDept.getOrDefault(dept.getId(), List.of()));
            node.put("children", new ArrayList<Map<String, Object>>());
            nodeById.put(dept.getId(), node);
        }
        // 两段式挂树：所有节点先就绪，再连父子（父子顺序与深度无关）
        List<Map<String, Object>> roots = new ArrayList<>();
        for (Dept dept : sorted) {
            Map<String, Object> node = nodeById.get(dept.getId());
            Map<String, Object> parent = dept.getParentId() == null
                    ? null
                    : nodeById.get(dept.getParentId());
            if (parent != null) {
                ((List<Map<String, Object>>) parent.get("children")).add(node);
            } else {
                roots.add(node);
            }
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("depts", roots);
        return result;
    }

    /** 读消息：收件人本人；打开即写强制已读回执。 */
    @Transactional
    public Map<String, Object> read(String messageId, String userId) {
        Map<String, Object> row = recipientMapper.selectForRecipient(messageId, userId);
        if (row == null) {
            throw notFound("消息不存在或不属于你");
        }
        recipientMapper.markRead(messageId, userId);
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", messageId);
        view.put("fromDisplayName", row.get("from_display_name"));
        view.put("text", row.get("text"));
        view.put("sentAt", row.get("sent_at") == null ? null : row.get("sent_at").toString());
        view.put("readAt", row.get("read_at") == null ? null : row.get("read_at").toString());
        view.put("attachments", attachmentMapper.selectByMessage(messageId));
        return view;
    }

    public Map<String, Object> receipts(String messageId, String senderId) {
        Message message = messageMapper.selectById(messageId);
        if (message == null || !message.getFromUserId().equals(senderId)) {
            throw forbidden("RECEIPT_FORBIDDEN", "只能查看自己发送消息的回执");
        }
        List<Map<String, Object>> read = new ArrayList<>();
        List<Map<String, Object>> unread = new ArrayList<>();
        for (Map<String, Object> row : recipientMapper.selectReceipts(messageId)) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("userId", row.get("user_id"));
            item.put("displayName", row.get("display_name"));
            if (row.get("read_at") != null) {
                item.put("readAt", row.get("read_at").toString());
                read.add(item);
            } else {
                unread.add(item);
            }
        }
        Map<String, Object> result = new LinkedHashMap<>();
        /* message 块：发件人核对「自己发了什么」——原文、时间、附件随回执一并返回，
           一次请求撑起详情弹窗的三段式（内容 / 附件 / 回执） */
        Map<String, Object> messageView = new LinkedHashMap<>();
        messageView.put("text", message.getText());
        messageView.put("sentAt", message.getCreatedAt() == null ? "" : message.getCreatedAt().toString());
        messageView.put("attachments", attachmentMapper.selectByMessage(messageId));
        result.put("message", messageView);
        result.put("read", read);
        result.put("unread", unread);
        return result;
    }

    /** 发送：能发全系统任何人（含上级、可群发），不设层级规则；纯文本 + 附件 id。 */
    @Transactional
    public Map<String, Object> send(String senderId, List<String> recipientIds,
                                    String text, List<String> attachmentIds) {
        if (recipientIds == null || recipientIds.isEmpty()) {
            throw badRequest("VALIDATION_FAILED", "请至少选择一名收件人");
        }
        if (text == null || text.isBlank()) {
            throw badRequest("VALIDATION_FAILED", "消息内容不能为空");
        }
        if (text.length() > 5000) {
            throw badRequest("VALIDATION_FAILED", "消息内容过长（上限 5000 字）");
        }
        List<String> recipients = distinct(recipientIds);
        if (recipients.size() > 500) {
            throw badRequest("VALIDATION_FAILED", "收件人过多（一次最多 500 人）");
        }
        for (String recipientId : recipients) {
            User recipient = userMapper.selectById(recipientId);
            if (recipient == null) {
                throw badRequest("VALIDATION_FAILED", "存在无效的收件人，请刷新后重选");
            }
        }
        List<String> attachments = attachmentIds == null ? List.of() : distinct(attachmentIds);
        if (attachments.size() > 5) {
            throw badRequest("VALIDATION_FAILED", "附件最多 5 个");
        }
        for (String fileId : attachments) {
            if (fileMapper.selectById(fileId) == null) {
                throw badRequest("FILE_NOT_FOUND", "存在无效的附件，请重新上传");
            }
        }

        Message message = new Message();
        message.setId(UUID.randomUUID().toString());
        message.setFromUserId(senderId);
        message.setText(text);
        message.setCreatedAt(java.time.LocalDateTime.now());
        messageMapper.insert(message);

        for (String recipientId : recipients) {
            recipientMapper.insert(message.getId(), recipientId);
        }
        int order = 0;
        for (String fileId : attachments) {
            attachmentMapper.insert(message.getId(), fileId, order++);
        }

        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", message.getId());
        view.put("text", message.getText());
        view.put("sentAt", message.getCreatedAt() == null ? null
                : message.getCreatedAt().toString());
        view.put("recipientCount", recipients.size());
        view.put("readCount", 0);
        view.put("attachments", attachmentMapper.selectByMessage(message.getId()));
        return view;
    }

    @Transactional
    public void markRead(String userId, List<String> ids, boolean all) {
        if (all) {
            recipientMapper.markAllRead(userId);
            return;
        }
        if (ids != null) {
            for (String id : distinct(ids)) {
                recipientMapper.markRead(id, userId);
            }
        }
    }

    @Transactional
    public void delete(String messageId, String userId) {
        int affected = recipientMapper.softDelete(messageId, userId);
        if (affected == 0) {
            throw notFound("消息不存在或不属于你");
        }
    }

    /* ---------- 助手 ---------- */

    private Map<String, Object> receivedView(Map<String, Object> row) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", row.get("id"));
        view.put("fromDisplayName", row.get("from_display_name"));
        view.put("text", row.get("text"));
        view.put("sentAt", row.get("sent_at") == null ? null : row.get("sent_at").toString());
        view.put("readAt", row.get("read_at") == null ? null : row.get("read_at").toString());
        return view;
    }

    private Map<String, Object> sentView(Map<String, Object> row) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", row.get("id"));
        view.put("text", row.get("text"));
        view.put("sentAt", row.get("sent_at") == null ? null : row.get("sent_at").toString());
        view.put("recipientCount", ((Number) row.getOrDefault("recipient_count", 0)).intValue());
        view.put("readCount", row.get("read_count") == null ? 0
                : ((Number) row.get("read_count")).intValue());
        return view;
    }

    private Map<String, Object> pageBody(List<Map<String, Object>> items,
                                         long total, long page, long size) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("list", items);
        body.put("total", total);
        body.put("page", Math.max(1, page));
        body.put("size", size);
        return body;
    }

    private List<String> distinct(List<String> ids) {
        if (ids == null) {
            return List.of();
        }
        java.util.Set<String> unique = new java.util.LinkedHashSet<>();
        for (String id : ids) {
            if (id != null && !id.isBlank()) {
                unique.add(id);
            }
        }
        return new ArrayList<>(unique);
    }
}
