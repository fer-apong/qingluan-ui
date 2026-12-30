package com.qingluan.admin.bootstrap;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 演示附件实体化：V900 种子里的附件消息只种元数据行——字节实体
 * 迁移写不了（文件系统不走 Flyway），附件下载会 500。本启动器在
 * 启动时补齐：**仅种子自带的附件行（f-01 巡检报告）**缺实体文件时，
 * 写入一份最小合法 PDF（纯 ASCII，xref 偏移精确计算），附件下载
 * 开盒即可用。正式档不受影响：真实上传的文件盘上必然存在，存在
 * 即跳过。
 *
 * ⚠️ 白名单限定（2026-12-30 实锚）：曾经「对所有缺实体行补 PDF」，
 * 恢复初始数据/重灌后 file 表被清、残留引用（如 users.avatar_file_id）
 * 指向的行也被无差别补了 PDF——头像行 content-type=image/jpeg 而实体
 * 是 PDF，img 解码失败回退首字球，用户看到「头像没了」。占位只服务
 * 种子附件，用户上传内容的丢失是重置的预期行为，不伪造实体。
 */
@Component
@Order(30)
public class DemoAttachmentBootstrap implements ApplicationRunner {

    private final JdbcTemplate jdbc;

    public DemoAttachmentBootstrap(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        for (Map<String, Object> row : jdbc.queryForList(
                "SELECT id, stored_name FROM file WHERE id = 'f-01'")) {
            String storedName = (String) row.get("stored_name");
            String fileId = (String) row.get("id");
            Path target = Path.of("data", "uploads", storedName);
            if (Files.exists(target)) {
                continue;
            }
            Files.createDirectories(target.getParent());
            Files.write(target, minimalPdf(fileId));
        }
    }

    /** 一页最小 PDF（纯 ASCII，xref 偏移精确计算），正文标注文件 id 供溯源。 */
    private byte[] minimalPdf(String fileId) {
        String text = "QingLuan Admin demo attachment - file id: " + fileId;
        String stream = "BT /F1 14 Tf 72 720 Td (" + text + ") Tj ET";
        String[] objects = {
                "<< /Type /Catalog /Pages 2 0 R >>",
                "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
                "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
                        + "/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
                "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
                "<< /Length " + stream.getBytes(StandardCharsets.US_ASCII).length
                        + " >>\nstream\n" + stream + "\nendstream",
        };
        StringBuilder pdf = new StringBuilder("%PDF-1.4\n");
        int[] offsets = new int[objects.length];
        for (int i = 0; i < objects.length; i++) {
            offsets[i] = pdf.length(); // 纯 ASCII：字符数 == 字节数
            pdf.append(i + 1).append(" 0 obj\n").append(objects[i]).append("\nendobj\n");
        }
        int xrefOffset = pdf.length();
        pdf.append("xref\n0 ").append(objects.length + 1).append("\n");
        pdf.append("0000000000 65535 f \n");
        for (int offset : offsets) {
            pdf.append(String.format("%010d 00000 n \n", offset));
        }
        pdf.append("trailer\n<< /Size ").append(objects.length + 1)
                .append(" /Root 1 0 R >>\nstartxref\n").append(xrefOffset)
                .append("\n%%EOF");
        return pdf.toString().getBytes(StandardCharsets.US_ASCII);
    }
}
