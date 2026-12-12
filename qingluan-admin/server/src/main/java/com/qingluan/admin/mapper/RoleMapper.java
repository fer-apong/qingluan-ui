package com.qingluan.admin.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingluan.admin.entity.Role;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface RoleMapper extends BaseMapper<Role> {

    /** 用户的角色（id + name，其余字段不填充）。 */
    @Select("SELECT r.id, r.name FROM role r JOIN user_role ur ON ur.role_id = r.id "
            + "WHERE ur.user_id = #{userId} ORDER BY r.name")
    List<Role> selectRolesOfUser(@Param("userId") String userId);

    /** 全部用户-角色名对照（demo hint 用）。别名 snake（H2 小写化口径）。 */
    @Select("SELECT ur.user_id AS user_id, r.name AS role_name FROM user_role ur "
            + "JOIN role r ON r.id = ur.role_id")
    List<UserRoleName> selectAllUserRoleNames();

    record UserRoleName(String userId, String roleName) {
    }
}
