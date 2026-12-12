package com.qingluan.admin.file;

import com.qingluan.admin.common.ApiException;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.nio.file.Files;
import java.util.LinkedHashMap;

/** 文件接口（契约 file.yaml）：上传返回 id，下载鉴权流式。 */
@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileService fileService;

    public FileController(FileService fileService) {
        this.fileService = fileService;
    }

    private String currentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof String userId)) {
            throw ApiException.unauthorized("AUTH_SESSION_INVALID", "登录已失效，请重新登录");
        }
        return userId;
    }

    @PostMapping
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    public java.util.Map<String, Object> upload(@RequestParam("file") MultipartFile file)
            throws IOException {
        var stored = fileService.store(file, currentUserId());
        java.util.Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", stored.getId());
        body.put("name", stored.getOriginalName());
        body.put("size", stored.getSize());
        body.put("contentType", stored.getContentType());
        return body;
    }

    @GetMapping("/{id}")
    public void download(@PathVariable String id, HttpServletResponse response) throws IOException {
        FileService.Downloadable downloadable = fileService.open(id);
        response.setContentType(downloadable.file().getContentType() == null
                ? MediaType.APPLICATION_OCTET_STREAM_VALUE
                : downloadable.file().getContentType());
        response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''"
                + java.net.URLEncoder.encode(downloadable.file().getOriginalName(),
                        java.nio.charset.StandardCharsets.UTF_8));
        Files.copy(downloadable.physicalPath(), response.getOutputStream());
        response.getOutputStream().flush();
    }
}
