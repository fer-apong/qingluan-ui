package com.qingluan.admin.file;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.qingluan.admin.common.ApiException;
import com.qingluan.admin.entity.StoredFile;
import com.qingluan.admin.mapper.FileMapper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import static com.qingluan.admin.common.ApiException.badRequest;
import static com.qingluan.admin.common.ApiException.notFound;

/**
 * 上传底盘（一套服务所有口）：类型白名单 + 大小限制（读系统参数）+
 * 随机存储名防路径穿越；下载走鉴权接口，不存在静态直链。
 */
@Service
public class FileService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "jpg", "jpeg", "png", "gif", "pdf", "txt", "md", "zip", "xlsx", "docx");

    private final FileMapper fileMapper;
    private final com.qingluan.admin.settings.SettingsService settingsService;

    public FileService(FileMapper fileMapper,
                       com.qingluan.admin.settings.SettingsService settingsService) {
        this.fileMapper = fileMapper;
        this.settingsService = settingsService;
    }

    public StoredFile store(MultipartFile multipart, String userId) throws IOException {
        if (multipart == null || multipart.isEmpty()) {
            throw badRequest("VALIDATION_FAILED", "请选择要上传的文件");
        }
        String originalName = multipart.getOriginalFilename() == null
                ? "unnamed" : multipart.getOriginalFilename();
        String extension = extensionOf(originalName);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw badRequest("FILE_TYPE_NOT_ALLOWED",
                    "不支持的文件类型 ." + extension + "；允许的类型："
                            + String.join("、", ALLOWED_EXTENSIONS));
        }
        long maxBytes = maxUploadBytes();
        if (multipart.getSize() > maxBytes) {
            throw badRequest("FILE_TOO_LARGE",
                    "文件超过大小上限（" + maxUploadMb() + " MB），请在系统设置调整或压缩后上传");
        }

        String storedName = UUID.randomUUID() + "." + extension;
        String month = java.time.YearMonth.now().toString().replace("-", "");
        Path dir = Path.of("data", "uploads", month);
        Files.createDirectories(dir);
        Path target = dir.resolve(storedName);
        multipart.transferTo(target.toAbsolutePath());

        StoredFile file = new StoredFile();
        file.setId(UUID.randomUUID().toString());
        file.setOriginalName(originalName);
        file.setStoredName(month + "/" + storedName);
        file.setContentType(multipart.getContentType() == null
                ? "application/octet-stream" : multipart.getContentType());
        file.setSize(multipart.getSize());
        file.setUploadedBy(userId);
        file.setCreatedAt(LocalDateTime.now());
        fileMapper.insert(file);
        return file;
    }

    public record Downloadable(StoredFile file, Path physicalPath) {
    }

    public Downloadable open(String id) {
        StoredFile file = fileMapper.selectById(id);
        if (file == null) {
            throw notFound("文件不存在或已被删除");
        }
        Path physical = Path.of("data", "uploads", file.getStoredName());
        if (!Files.exists(physical)) {
            throw notFound("文件已丢失，请联系管理员");
        }
        return new Downloadable(file, physical);
    }

    public boolean exists(String fileId) {
        return fileMapper.selectCount(new LambdaQueryWrapper<StoredFile>()
                .eq(StoredFile::getId, fileId)) > 0;
    }

    private long maxUploadBytes() {
        return maxUploadMb() * 1024L * 1024L;
    }

    private long maxUploadMb() {
        try {
            long mb = Long.parseLong(settingsService.value("upload_max_mb"));
            return Math.max(1, Math.min(100, mb));
        } catch (Exception e) {
            return 20;
        }
    }

    private String extensionOf(String name) {
        int dot = name.lastIndexOf('.');
        if (dot < 0 || dot == name.length() - 1) {
            return "";
        }
        return name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }
}
