-- 用户联系方式：email / phone 两列（均可空）。纯展示与触达字段——
-- 不做唯一约束（家庭共用邮箱/分机是现实），格式校验前后端各一道。
-- 「岗位名片不带权限语义」的裁定同样适用：contact 字段不带任何权限。
-- 放 db/migration（交付档 prod 也跑）：schema 变更不进 db/demo。
ALTER TABLE users ADD COLUMN email VARCHAR(254) NULL;
ALTER TABLE users ADD COLUMN phone VARCHAR(32) NULL;
