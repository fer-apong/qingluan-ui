package com.qingluan.admin.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 站内信收件行（复合主键，自定义 SQL）。已读回执 / 软删除都在收件行。 */
@Mapper
public interface MessageRecipientMapper {

    @Insert("INSERT INTO message_recipient (message_id, recipient_id, read_at, deleted_at) "
            + "VALUES (#{messageId}, #{recipientId}, NULL, NULL)")
    int insert(@Param("messageId") String messageId, @Param("recipientId") String recipientId);

    @Update("UPDATE message_recipient SET read_at = NOW() WHERE message_id = #{messageId} "
            + "AND recipient_id = #{recipientId} AND read_at IS NULL")
    int markRead(@Param("messageId") String messageId, @Param("recipientId") String recipientId);

    @Update("UPDATE message_recipient SET read_at = NOW() WHERE recipient_id = #{recipientId} "
            + "AND read_at IS NULL AND deleted_at IS NULL")
    int markAllRead(@Param("recipientId") String recipientId);

    @Update("UPDATE message_recipient SET deleted_at = NOW() WHERE message_id = #{messageId} "
            + "AND recipient_id = #{recipientId}")
    int softDelete(@Param("messageId") String messageId, @Param("recipientId") String recipientId);

    @Select("SELECT COUNT(*) FROM message_recipient WHERE recipient_id = #{recipientId} "
            + "AND read_at IS NULL AND deleted_at IS NULL")
    int countUnread(@Param("recipientId") String recipientId);

    /** 收到的：含发送人显示名；分页 LIMIT/OFFSET 由服务层拼。别名全 snake（H2 小写化）。 */
    @Select("SELECT m.id, u.display_name AS from_display_name, m.text, m.created_at AS sent_at, "
            + "mr.read_at AS read_at FROM message m "
            + "JOIN message_recipient mr ON mr.message_id = m.id "
            + "JOIN users u ON u.id = m.from_user_id "
            + "WHERE mr.recipient_id = #{recipientId} AND mr.deleted_at IS NULL "
            + "ORDER BY m.created_at DESC LIMIT #{limit} OFFSET #{offset}")
    List<Map<String, Object>> selectReceived(@Param("recipientId") String recipientId,
                                             @Param("limit") long limit, @Param("offset") long offset);

    @Select("SELECT COUNT(*) FROM message_recipient WHERE recipient_id = #{recipientId} "
            + "AND deleted_at IS NULL")
    int countReceived(@Param("recipientId") String recipientId);

    /** 我发送的：含已读 / 总数回执计数（别名 snake，H2 小写化口径）。 */
    @Select("SELECT m.id, m.text, m.created_at AS sent_at, COUNT(*) AS recipient_count, "
            + "SUM(CASE WHEN mr.read_at IS NOT NULL THEN 1 ELSE 0 END) AS read_count "
            + "FROM message m JOIN message_recipient mr ON mr.message_id = m.id "
            + "WHERE m.from_user_id = #{senderId} "
            + "GROUP BY m.id, m.text, m.created_at "
            + "ORDER BY m.created_at DESC LIMIT #{limit} OFFSET #{offset}")
    List<Map<String, Object>> selectSent(@Param("senderId") String senderId,
                                         @Param("limit") long limit, @Param("offset") long offset);

    @Select("SELECT COUNT(DISTINCT m.id) FROM message m "
            + "JOIN message_recipient mr ON mr.message_id = m.id "
            + "WHERE m.from_user_id = #{senderId}")
    int countSent(@Param("senderId") String senderId);

    /** 读信（收件人视角）：消息 + 发送人 + 本行状态。 */
    @Select("SELECT m.id, m.text, m.created_at AS sent_at, u.display_name AS from_display_name, "
            + "mr.read_at AS read_at FROM message m "
            + "JOIN message_recipient mr ON mr.message_id = m.id AND mr.recipient_id = #{recipientId} "
            + "JOIN users u ON u.id = m.from_user_id "
            + "WHERE m.id = #{messageId}")
    Map<String, Object> selectForRecipient(@Param("messageId") String messageId,
                                           @Param("recipientId") String recipientId);

    /** 附件引用列表。 */
    @Select("SELECT f.id, f.original_name AS name, f.size, f.content_type AS content_type "
            + "FROM file f WHERE f.id IN "
            + "<script><foreach collection='ids' item='id' separator=',' open='(' close=')'>#{id}"
            + "</foreach></script>")
    List<Map<String, Object>> selectFiles(@Param("ids") List<String> ids);

    /** 回执名单：已读 / 未读两组。 */
    @Select("SELECT u.id AS user_id, u.display_name AS display_name, mr.read_at AS read_at "
            + "FROM message_recipient mr JOIN users u ON u.id = mr.recipient_id "
            + "WHERE mr.message_id = #{messageId} ORDER BY mr.read_at IS NULL, u.display_name")
    List<Map<String, Object>> selectReceipts(@Param("messageId") String messageId);
}
