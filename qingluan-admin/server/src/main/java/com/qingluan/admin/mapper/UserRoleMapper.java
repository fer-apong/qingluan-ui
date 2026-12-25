package com.qingluan.admin.mapper;

import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.Collection;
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

    /** 该角色的全部成员 id（roleIds 过滤按角色叠加求并集用）。 */
    @Select("SELECT user_id FROM user_role WHERE role_id = #{roleId}")
    List<String> selectUserIdsByRole(@Param("roleId") String roleId);

    /** 自救账号不变式判定：「启用且拥有 page:user」的账号数（排除被变更者）。
        排除后归零 = 本次变更会锁死系统（LAST_ADMIN）。 */
    @Select("<script>SELECT COUNT(DISTINCT ur.user_id) FROM user_role ur "
        + "JOIN role_permission rp ON rp.role_id = ur.role_id "
        + "JOIN users u ON u.id = ur.user_id "
        + "WHERE rp.permission = 'page:user' AND u.status = 'enabled'"
        + "<if test='excludedUserIds != null'> AND ur.user_id NOT IN "
        + "<foreach item='i' collection='excludedUserIds' open='(' separator=',' close=')'>#{i}</foreach>"
        + "</if></script>")
    int countPageUserSurvivors(@Param("excludedUserIds") Collection<String> excludedUserIds);

    /** 角色路径的同款判定：排除「经由该角色获得 page:user」的用户，
        归零 = 摘掉该角色的 page:user 会锁死系统。 */
    @Select("SELECT COUNT(DISTINCT ur.user_id) FROM user_role ur "
        + "JOIN role_permission rp ON rp.role_id = ur.role_id "
        + "JOIN users u ON u.id = ur.user_id "
        + "WHERE rp.permission = 'page:user' AND u.status = 'enabled' AND ur.role_id <> #{roleId}")
    int countPageUserSurvivorsExcludingRole(@Param("roleId") String roleId);

    /** 系统管理员交棒判定：「启用且持有系统管理员角色（r-admin）」的
        账号数（排除被变更者）。归零 = 删除/摘除该账号后，系统不再有
        任何能接管系统管理的账号（2026-12-25 admin 被删事故的防线收紧：
        page:user 只代表「能看用户列表」，不代表「能接管系统」）。 */
    @Select("<script>SELECT COUNT(DISTINCT ur.user_id) FROM user_role ur "
        + "JOIN users u ON u.id = ur.user_id "
        + "WHERE ur.role_id = 'r-admin' AND u.status = 'enabled'"
        + "<if test='excludedUserIds != null'> AND ur.user_id NOT IN "
        + "<foreach item='i' collection='excludedUserIds' open='(' separator=',' close=')'>#{i}</foreach>"
        + "</if></script>")
    int countSystemAdminSurvivors(@Param("excludedUserIds") Collection<String> excludedUserIds);
}
