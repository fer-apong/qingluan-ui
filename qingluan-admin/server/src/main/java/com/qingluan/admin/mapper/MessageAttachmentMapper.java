package com.qingluan.admin.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/** 站内信附件引用（消息 × 文件，复合主键）。 */
@Mapper
public interface MessageAttachmentMapper {

    @Insert("INSERT INTO message_attachment (message_id, file_id, sort_order) "
            + "VALUES (#{messageId}, #{fileId}, #{sortOrder})")
    int insert(@Param("messageId") String messageId,
               @Param("fileId") String fileId,
               @Param("sortOrder") int sortOrder);

    @Select("SELECT f.id, f.original_name AS name, f.size, f.content_type AS contentType "
            + "FROM message_attachment ma JOIN file f ON f.id = ma.file_id "
            + "WHERE ma.message_id = #{messageId} ORDER BY ma.sort_order")
    List<Map<String, Object>> selectByMessage(@Param("messageId") String messageId);
}
