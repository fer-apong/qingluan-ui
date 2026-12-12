-- ============================================================
-- V2__message_attachment.sql · 站内信附件引用
-- 用户管理轮实现站内信时发现的建表遗漏，按「结构演进只增脚本」补上。
-- 附件 = 上传底盘的文件 id 引用；一份消息最多五件（服务层校验）。
-- ============================================================

CREATE TABLE message_attachment (
  message_id VARCHAR(36) NOT NULL,
  file_id    VARCHAR(36) NOT NULL,
  sort_order INT         NOT NULL DEFAULT 0,
  PRIMARY KEY (message_id, file_id),
  CONSTRAINT fk_ma_msg  FOREIGN KEY (message_id) REFERENCES message(id),
  CONSTRAINT fk_ma_file FOREIGN KEY (file_id)    REFERENCES file(id)
);
