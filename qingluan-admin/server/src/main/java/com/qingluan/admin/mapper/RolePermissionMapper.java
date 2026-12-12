package com.qingluan.admin.mapper;

import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/** 角色-权限点关联（复合主键，自定义 SQL）。 */
@Mapper
public interface RolePermissionMapper {

    @Select("SELECT permission FROM role_permission WHERE role_id = #{roleId}")
    List<String> selectByRole(@Param("roleId") String roleId);

    /** 用户的最终权限点集合 = 其全部角色的权限点并集。 */
    @Select("SELECT DISTINCT rp.permission FROM role_permission rp "
            + "JOIN user_role ur ON ur.role_id = rp.role_id WHERE ur.user_id = #{userId}")
    List<String> selectByUser(@Param("userId") String userId);

    @Insert("INSERT INTO role_permission (role_id, permission) VALUES (#{roleId}, #{permission})")
    int insert(@Param("roleId") String roleId, @Param("permission") String permission);

    @Delete("DELETE FROM role_permission WHERE role_id = #{roleId}")
    int deleteByRole(@Param("roleId") String roleId);
}
