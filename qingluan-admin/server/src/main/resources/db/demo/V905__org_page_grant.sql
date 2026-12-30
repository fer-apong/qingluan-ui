-- 组织架构页立页（/org，独立于用户管理）：page:org 幻影权限点随页加回——
-- V901 清退的是「无页面消费的授予」，白名单保留并注明「拆独立组织页时
-- 随清单声明加回」，即本脚本。授予面与组织动作一致：系统管理员全量、
-- 人事专员维护组织（DEVELOPMENT-ADMIN §8.5）。
INSERT INTO role_permission (role_id, permission) VALUES
  ('r-admin', 'page:org'),
  ('r-hr', 'page:org');
