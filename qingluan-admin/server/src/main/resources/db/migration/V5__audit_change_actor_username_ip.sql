-- 变更日志补操作者登录名与来源 IP（等保可追溯：操作者唯一可辨、来源可查）。
-- 原表只有 actor_name（姓名）——同名不可辨、且无来源信息。
-- 存量回填：按 actor_id 反查当时账号的登录名；账号已删（幽灵）则留空展示为「—」。
-- 回填用关联子查询而非 UPDATE...JOIN——H2（演示）不支持 MySQL 式多表 UPDATE。
ALTER TABLE audit_change ADD COLUMN actor_username VARCHAR(100) NULL;
ALTER TABLE audit_change ADD COLUMN ip VARCHAR(64) NULL;

UPDATE audit_change
  SET actor_username = (SELECT u.username FROM users u WHERE u.id = audit_change.actor_id)
  WHERE actor_username IS NULL;
