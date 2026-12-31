package com.qingluan.admin.profile;

import com.qingluan.admin.common.ApiException;
import com.qingluan.admin.entity.User;
import com.qingluan.admin.mapper.FileMapper;
import com.qingluan.admin.mapper.UserMapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.qingluan.admin.common.ApiException.badRequest;
import static com.qingluan.admin.common.ApiException.notFound;

/** 个人中心：本人资料（读 / 改）、头像引用、界面偏好持久化。 */
@Service
public class ProfileService {

    private final UserMapper userMapper;
    private final FileMapper fileMapper;
    private final com.qingluan.admin.mapper.DeptMapper deptMapper;

    public ProfileService(UserMapper userMapper, FileMapper fileMapper,
                          com.qingluan.admin.mapper.DeptMapper deptMapper) {
        this.userMapper = userMapper;
        this.fileMapper = fileMapper;
        this.deptMapper = deptMapper;
    }

    public record ProfileResult(User user, boolean mustChangePassword) {
    }

    public ProfileResult profile(String userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw notFound("用户不存在");
        }
        return new ProfileResult(user, Boolean.TRUE.equals(user.getMustChangePassword()));
    }

    @Transactional
    public void updateProfile(String userId, String displayName, String position,
                              String email, String phone) {
        User user = requireUser(userId);
        requireValidContact(email, phone);
        if (displayName != null && !displayName.isBlank()) {
            user.setDisplayName(displayName);
        }
        if (position != null) {
            user.setPosition(position);
        }
        if (email != null) {
            user.setEmail(email.isBlank() ? null : email.trim());
        }
        if (phone != null) {
            user.setPhone(phone.isBlank() ? null : phone.trim());
        }
        userMapper.updateById(user);
    }

    /** 联系方式格式校验（均可选；填了才校验）——与 UserService 同口径。 */
    private static void requireValidContact(String email, String phone) {
        String e = email == null ? null : email.trim();
        if (e != null && !e.isEmpty() && !e.matches("^[^@\\s]+@[^\\s]+\\.[^\\s]+$")) {
            throw badRequest("VALIDATION_FAILED", "邮箱格式不正确");
        }
        String ph = phone == null ? null : phone.trim();
        if (ph != null && !ph.isEmpty() && !ph.matches("^[0-9+\\-()\\s]{5,32}$")) {
            throw badRequest("VALIDATION_FAILED", "电话格式不正确");
        }
    }

    @Transactional
    public void setAvatar(String userId, String fileId) {
        requireUser(userId);
        if (fileId == null || fileMapper.selectById(fileId) == null) {
            throw badRequest("FILE_NOT_FOUND", "头像文件不存在，请重新上传");
        }
        User user = requireUser(userId);
        user.setAvatarFileId(fileId);
        userMapper.updateById(user);
    }

    /** 界面偏好持久化（裁定：存用户账号，服务端真源）。 */
    @Transactional
    public void savePreference(String userId, String colorMode, String primaryKind,
                               String presetId, String customColor) {
        User user = requireUser(userId);
        if (!"light".equals(colorMode) && !"dark".equals(colorMode) && !"system".equals(colorMode)) {
            throw badRequest("VALIDATION_FAILED", "颜色模式取值不合法");
        }
        if (!"default".equals(primaryKind) && !"preset".equals(primaryKind)
                && !"custom".equals(primaryKind)) {
            throw badRequest("VALIDATION_FAILED", "主色类型取值不合法");
        }
        /* ⚠️ 用 UpdateWrapper 显式置空：MP 的 updateById 默认忽略 null 字段，
           「预置切回默认」时 presetId / customColor 清不掉，会留下
           kind=default 却带 presetId 的矛盾数据（实测抓到）。 */
        userMapper.update(null, new LambdaUpdateWrapper<User>()
                .eq(User::getId, userId)
                .set(User::getPrefColorMode, colorMode)
                .set(User::getPrefPrimaryKind, primaryKind)
                .set(User::getPrefPresetId, "preset".equals(primaryKind) ? presetId : null)
                .set(User::getPrefCustomColor, "custom".equals(primaryKind) ? customColor : null));
    }

    private User requireUser(String userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw notFound("用户不存在");
        }
        return user;
    }

    /** 部门完整路径（树遍历，随资料返回）。 */
    public String deptPathOf(String deptId) {
        if (deptId == null) {
            return null;
        }
        java.util.LinkedList<String> names = new java.util.LinkedList<>();
        String cursor = deptId;
        int guard = 0;
        while (cursor != null && guard++ < 10) {
            com.qingluan.admin.entity.Dept dept = deptMapper.selectById(cursor);
            if (dept == null) {
                break;
            }
            names.addFirst(dept.getName());
            cursor = dept.getParentId();
        }
        return names.isEmpty() ? null : String.join(" / ", names);
    }
}
