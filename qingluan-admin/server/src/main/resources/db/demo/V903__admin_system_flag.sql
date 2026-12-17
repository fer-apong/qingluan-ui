-- admin 行的 is_system 置位必须晚于 V900 种子（种子 INSERT 不带该列，
-- DEFAULT FALSE 会覆盖更早的置位——V3 的教训，见迁移文件头注释）。
UPDATE users SET is_system = TRUE WHERE username = 'admin';
