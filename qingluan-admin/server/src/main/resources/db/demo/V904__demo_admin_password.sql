-- 演示库 admin 口令固定化（Ql@Walk#2026）：登录页 hint 可见、恢复初始后
-- 不再随机漂移——「登不进」事故两次的根治。哈希取自真实改密后的有效值。
-- 明文唯一真源在 AuthService.ADMIN_DEMO_PASSWORD，AuthFlow 闭环测试
-- 钉住「hint 口令真实登录成功」，失同步即测试红。
-- 交付版（prod）不受影响：无此迁移，首启随机发放、无默认口令裁定照旧。
UPDATE users
   SET password_hash = '$2a$10$9LO2wtcCQkBP.eHENkSwheKtsMdVsQQ5vRnTR7QpE/VdCdWiZIDYu',
       must_change_password = FALSE,
       is_system = TRUE
 WHERE username = 'admin';

-- 口令已由种子定死：置发放标记，AdminBootstrap 启动时跳过发放
-- （否则启动发放会用随机口令覆盖这里的固定哈希，hint 又显示假口令）。
-- 已运行的文件库里标记可能早已存在（bootstrap 原始发放写的）——清后插。
DELETE FROM app_meta WHERE meta_key = 'admin_password_issued';
INSERT INTO app_meta (meta_key, meta_value)
VALUES ('admin_password_issued', 'demo-seeded-fixed-password');
