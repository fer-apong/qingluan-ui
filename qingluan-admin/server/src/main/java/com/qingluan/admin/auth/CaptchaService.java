package com.qingluan.admin.auth;

import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 图形验证码：自绘（零第三方依赖）。一次性令牌 5 分钟有效；
 * 校验无论成败都立即销毁（防重放）。
 */
@Service
public class CaptchaService {

    private static final String POOL = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final long TTL_SECONDS = 300;

    private record CaptchaEntry(String code, Instant expiresAt) {
    }

    private final Map<String, CaptchaEntry> store = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();

    public record CaptchaImage(String token, String imageBase64) {
    }

    public CaptchaImage generate() {
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < 4; i++) {
            code.append(POOL.charAt(random.nextInt(POOL.length())));
        }
        String token = UUID.randomUUID().toString();
        store.put(token, new CaptchaEntry(code.toString(), Instant.now().plusSeconds(TTL_SECONDS)));
        return new CaptchaImage(token, draw(code.toString()));
    }

    /** 一次性校验：命中与否都销毁令牌。开关关闭时不会被调用。 */
    public boolean verify(String token, String input) {
        if (token == null || input == null) {
            return false;
        }
        CaptchaEntry entry = store.remove(token);
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            return false;
        }
        return entry.code().equalsIgnoreCase(input.trim());
    }

    private String draw(String code) {
        int width = 140;
        int height = 44;
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(new Color(247, 246, 242));
        g.fillRect(0, 0, width, height);
        for (int i = 0; i < 4; i++) {
            g.setColor(new Color(180 + random.nextInt(60), 180 + random.nextInt(60), 180 + random.nextInt(60)));
            g.setStroke(new BasicStroke(1f));
            g.drawLine(random.nextInt(width), random.nextInt(height),
                    random.nextInt(width), random.nextInt(height));
        }
        g.setFont(new java.awt.Font("SansSerif", java.awt.Font.BOLD, 26));
        for (int i = 0; i < code.length(); i++) {
            g.setColor(new Color(40 + random.nextInt(60), 40 + random.nextInt(60), 40 + random.nextInt(60)));
            double rotation = (random.nextDouble() - 0.5) * 0.4;
            int x = 18 + i * 28;
            int y = 30;
            g.rotate(rotation, x, y);
            g.drawString(String.valueOf(code.charAt(i)), x, y);
            g.rotate(-rotation, x, y);
        }
        g.dispose();
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ImageIO.write(image, "png", out);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(out.toByteArray());
        } catch (IOException e) {
            throw new IllegalStateException("验证码图片生成失败", e);
        }
    }
}
