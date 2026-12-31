package com.qingluan.admin.profile;

import com.qingluan.admin.common.ApiException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/** 个人中心接口（契约 profile.yaml）：全是本人的事，登录即可。 */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    private String currentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    public record UpdateRequest(String displayName, String position, String email, String phone) {
    }

    public record AvatarRequest(String fileId) {
    }

    public record PreferenceRequest(String colorMode, Primary primary) {
        public record Primary(String kind, String presetId, String custom) {
        }
    }

    @GetMapping
    public Map<String, Object> profile() {
        ProfileService.ProfileResult profile = profileService.profile(currentUserId());
        var user = profile.user();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", user.getId());
        body.put("username", user.getUsername());
        body.put("displayName", user.getDisplayName());
        body.put("deptPath", profileService.deptPathOf(user.getDeptId()));
        body.put("position", user.getPosition());
        body.put("email", user.getEmail());
        body.put("phone", user.getPhone());
        body.put("avatarFileId", user.getAvatarFileId());
        body.put("mustChangePassword", profile.mustChangePassword());
        body.put("preference", Map.of(
                "colorMode", user.getPrefColorMode() == null ? "system" : user.getPrefColorMode(),
                "primary", Map.of(
                        "kind", user.getPrefPrimaryKind() == null ? "default" : user.getPrefPrimaryKind(),
                        "presetId", user.getPrefPresetId() == null ? "" : user.getPrefPresetId(),
                        "custom", user.getPrefCustomColor() == null ? "" : user.getPrefCustomColor())));
        return body;
    }

    @PutMapping
    public Map<String, Object> update(@RequestBody UpdateRequest body) {
        if (body == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请填写要修改的内容");
        }
        profileService.updateProfile(currentUserId(), body.displayName(), body.position(),
                body.email(), body.phone());
        return profile();
    }

    @PutMapping("/avatar")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void avatar(@RequestBody AvatarRequest body) {
        if (body == null || body.fileId() == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请先上传头像文件");
        }
        profileService.setAvatar(currentUserId(), body.fileId());
    }

    @PutMapping("/preference")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void preference(@RequestBody PreferenceRequest body) {
        if (body == null || body.primary() == null) {
            throw ApiException.badRequest("VALIDATION_FAILED", "请指定界面偏好");
        }
        profileService.savePreference(currentUserId(), body.colorMode(),
                body.primary().kind(), body.primary().presetId(), body.primary().custom());
    }
}
