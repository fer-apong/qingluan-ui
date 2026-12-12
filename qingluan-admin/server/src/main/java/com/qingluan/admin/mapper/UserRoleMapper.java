package com.qingluan.admin.mapper;

import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/** 用户-角色关联（复合主键，不走 BaseMapper，自定义 SQL）。 */
@Mapper
public interface UserRoleMapper {

    @Insert("INSERT INTO user_role (user_id, role_id) VALUES (#{userId}, #{roleId})")
    int insert(@Param("userId") String userId, @Param("roleId") String roleId);

    @Delete("DELETE FROM user_role WHERE user_id = #{userId}")
    int deleteByUser(@Param("userId") String userId);

    @Select("SELECT COUNT(*) FROM user_role WHERE role_id = #{roleId}")
    int countByRole(@Param("roleId") String roleId);

    /** 删角色前摘成员关联（user_role 外键无级联）。 */
    @Delete("DELETE FROM user_role WHERE role_id = #{roleId}")
    int deleteByRole(@Param("roleId") String roleId);
}
