-- ============================================================
-- V1__baseline.sql · 青鸾Admin 基线表结构
-- 规矩：结构演进只增脚本不改旧脚本（升级 = 换 jar + 增量自动执行）。
-- 命名 snake_case；id 为应用生成的 UUID 字符串；时间用 DATETIME
-- （服务器本地时间，传输层统一 ISO8601）。
-- ============================================================

-- 组织架构：三层（一级单位—部门—小组），parent_id 表达层级
CREATE TABLE dept (
  id          VARCHAR(36)  PRIMARY KEY,
  parent_id   VARCHAR(36)  NULL,
  name        VARCHAR(100) NOT NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_dept_parent FOREIGN KEY (parent_id) REFERENCES dept(id)
);

-- 用户。注意三条不可违反：
-- ① 口令只存 bcrypt 哈希（不可逆）；
-- ② must_change_password 存库（重启丢会话不丢首登标记）；
-- ③ 岗位 position 是名片字段，不带任何权限语义。
CREATE TABLE users (
  id                     VARCHAR(36)  PRIMARY KEY,
  username               VARCHAR(64)  NOT NULL,
  display_name           VARCHAR(100) NOT NULL,
  password_hash          VARCHAR(100) NULL,
  must_change_password   BOOLEAN      NOT NULL DEFAULT FALSE,
  dept_id                VARCHAR(36)  NULL,
  position               VARCHAR(100) NULL,
  status                 VARCHAR(16)  NOT NULL DEFAULT 'enabled',
  avatar_file_id         VARCHAR(36)  NULL,
  pref_color_mode        VARCHAR(16)  NOT NULL DEFAULT 'system',
  pref_primary_kind      VARCHAR(16)  NOT NULL DEFAULT 'default',
  pref_preset_id         VARCHAR(64)  NULL,
  pref_custom_color      VARCHAR(9)   NULL,
  created_at             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at          DATETIME     NULL,
  CONSTRAINT uq_users_username UNIQUE (username),
  CONSTRAINT fk_users_dept FOREIGN KEY (dept_id) REFERENCES dept(id)
);

-- 角色 = 权限点的集合（角色名按现实职务，权限点按功能）
CREATE TABLE role (
  id          VARCHAR(36)  PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  description VARCHAR(255) NULL,
  builtin     BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_role_name UNIQUE (name)
);

CREATE TABLE role_permission (
  role_id    VARCHAR(36) NOT NULL,
  permission VARCHAR(64) NOT NULL,
  PRIMARY KEY (role_id, permission),
  CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES role(id)
);

CREATE TABLE user_role (
  user_id VARCHAR(36) NOT NULL,
  role_id VARCHAR(36) NOT NULL,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_ur_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_ur_role FOREIGN KEY (role_id) REFERENCES role(id)
);

-- 上传底盘：返回文件 id 供头像 / 消息附件引用；stored_name 随机命名
-- 防路径穿越；下载走鉴权接口，不存在静态直链。
CREATE TABLE file (
  id            VARCHAR(36)  PRIMARY KEY,
  original_name VARCHAR(255) NOT NULL,
  stored_name   VARCHAR(255) NOT NULL,
  content_type  VARCHAR(100) NOT NULL,
  size          BIGINT       NOT NULL,
  uploaded_by   VARCHAR(36)  NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_file_user FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

-- 站内信：发送方一行；收件人一人一行（强制已读回执就写在收件行）。
CREATE TABLE message (
  id           VARCHAR(36)  PRIMARY KEY,
  from_user_id VARCHAR(36)  NOT NULL,
  text         TEXT         NOT NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_msg_from FOREIGN KEY (from_user_id) REFERENCES users(id)
);

CREATE TABLE message_recipient (
  message_id   VARCHAR(36) NOT NULL,
  recipient_id VARCHAR(36) NOT NULL,
  read_at      DATETIME    NULL,
  deleted_at   DATETIME    NULL,
  PRIMARY KEY (message_id, recipient_id),
  CONSTRAINT fk_mr_msg  FOREIGN KEY (message_id)   REFERENCES message(id),
  CONSTRAINT fk_mr_user FOREIGN KEY (recipient_id) REFERENCES users(id)
);
CREATE INDEX idx_mr_recipient ON message_recipient(recipient_id, read_at);

-- 审计（等保最小闭环：登录 + 授权变更）。机器保证不可删改：
-- 应用层永不提供删改接口，集成测试断言无此类端点。
CREATE TABLE audit_login (
  id           VARCHAR(36)  PRIMARY KEY,
  username     VARCHAR(64)  NOT NULL,
  display_name VARCHAR(100) NULL,
  user_id      VARCHAR(36)  NULL,
  ip           VARCHAR(64)  NULL,
  success      BOOLEAN      NOT NULL,
  reason       VARCHAR(255) NULL,
  at           DATETIME     NOT NULL
);
CREATE INDEX idx_audit_login_at ON audit_login(at);

CREATE TABLE audit_change (
  id         VARCHAR(36)  PRIMARY KEY,
  actor_id   VARCHAR(36)  NULL,
  actor_name VARCHAR(100) NOT NULL,
  action     VARCHAR(100) NOT NULL,
  target     VARCHAR(255) NOT NULL,
  detail     VARCHAR(500) NULL,
  at         DATETIME     NOT NULL
);
CREATE INDEX idx_audit_change_at ON audit_change(at);

-- 业务参数档（切换三档第一档：后台改、即时生效、存库）
CREATE TABLE settings (
  setting_key   VARCHAR(64)  PRIMARY KEY,
  setting_value VARCHAR(255) NOT NULL,
  label         VARCHAR(100) NOT NULL,
  description   VARCHAR(255) NULL,
  updated_at    DATETIME     NULL,
  updated_by    VARCHAR(36)  NULL
);

-- 通用键值（演示日期锚点 demo_installed_at 等）
CREATE TABLE app_meta (
  meta_key   VARCHAR(64)  PRIMARY KEY,
  meta_value VARCHAR(255) NOT NULL
);
