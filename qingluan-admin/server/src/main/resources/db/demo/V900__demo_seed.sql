-- ============================================================
-- V900__demo_seed.sql · 演示数据宇宙种子（仅 demo profile 生效）
-- ------------------------------------------------------------
-- 只挂在 application-demo.yml 的 Flyway locations（db/demo），
-- 交付版（prod）不加载此目录——客户系统里不会有任何演示人物。
--
-- 日期锚点规矩（裁定见 2026-12-10 数据宇宙存档）：种子日期相对
-- 首启 NOW() 倒推生成（覆盖约半个月），一次写死进库；锚点记录在
-- app_meta.demo_installed_at；恢复初始数据 = 重灌种子，锚点随之
-- 重置。事件先后关系与间隔固定，只有锚点可动。
-- 口令：种子人物统一演示口令 Ql@Demo#2026（仅 demo；hint 显示），
-- must_change_password = FALSE（他们是长住居民，不是新账号）。
-- admin 行的哈希是占位（不可登录）：真实随机口令由认证实现轮在
-- 首启生成、写文件并打印控制台（无默认口令裁定）。
-- 方言前提：本脚本只在 H2 上执行（demo location 仅内置库形态承载），
-- 日期函数用 H2 原生（DATEADD / FORMATDATETIME），不用 MySQL 方言
-- （实测 H2 无 date_format，错误 90022）。
-- ============================================================

-- 锚点
INSERT INTO app_meta (meta_key, meta_value) VALUES
  ('demo_installed_at', CAST(FORMATDATETIME(NOW(), 'yyyy-MM-dd HH:mm:ss') AS VARCHAR));

-- 组织树：一级单位 → 部门 → 小组（先父后子）
INSERT INTO dept (id, parent_id, name, sort_order, created_at) VALUES
  ('d-1fenchang',     NULL,           '一分厂',     1,  DATEADD(HOUR, -320, NOW())),
  ('d-jishuzhongxin', NULL,           '技术中心',   2,  DATEADD(HOUR, -320, NOW())),
  ('d-xingzhengbu',   'd-1fenchang',  '行政部',     10, DATEADD(HOUR, -320, NOW())),
  ('d-renshibu',      'd-1fenchang',  '人事部',     20, DATEADD(HOUR, -320, NOW())),
  ('d-shengchanbu',   'd-1fenchang',  '生产安全部', 30, DATEADD(HOUR, -320, NOW())),
  ('d-ruanjiandev',   'd-jishuzhongxin', '软件开发部', 10, DATEADD(HOUR, -320, NOW())),
  ('d-yunwei',        'd-jishuzhongxin', '运维保障部', 20, DATEADD(HOUR, -320, NOW())),
  ('d-zonghezu',      'd-xingzhengbu','综合组',     10, DATEADD(HOUR, -318, NOW())),
  ('d-renshizu',      'd-renshibu',   '人事组',     10, DATEADD(HOUR, -318, NOW())),
  ('d-xianchangzu',   'd-shengchanbu','现场一组',   10, DATEADD(HOUR, -318, NOW())),
  ('d-erzu',          'd-ruanjiandev','二组',       10, DATEADD(HOUR, -318, NOW())),
  ('d-zhibanzu',      'd-yunwei',     '值班组',     10, DATEADD(HOUR, -318, NOW()));

-- 角色（角色名按现实职务；权限点按功能；能力只来自角色，岗位不带权限）
INSERT INTO role (id, name, description, builtin, created_at) VALUES
  ('r-admin',     '系统管理员', '内置角色，全量权限，不可删除', TRUE,  DATEADD(HOUR, -320, NOW())),
  ('r-hr',        '人事专员',   '维护组织架构与用户账号',       FALSE, DATEADD(HOUR, -300, NOW())),
  ('r-auditor',   '安全审计员', '只读查看审计记录并导出',       FALSE, DATEADD(HOUR, -300, NOW())),
  ('r-staff',     '普通员工',   '工作台、个人中心与站内信收件', FALSE, DATEADD(HOUR, -300, NOW())),
  ('r-messenger', '消息发布员', '站内信发送（单能力角色，与其它角色叠加）', FALSE, DATEADD(HOUR, -300, NOW()));

INSERT INTO role_permission (role_id, permission) VALUES
  -- 系统管理员：全量
  ('r-admin', 'page:user'), ('r-admin', 'page:org'), ('r-admin', 'page:role'),
  ('r-admin', 'page:settings'), ('r-admin', 'page:audit'),
  ('r-admin', 'user:add'), ('r-admin', 'user:edit'), ('r-admin', 'user:toggle'),
  ('r-admin', 'user:resetPwd'), ('r-admin', 'user:assignRole'),
  ('r-admin', 'org:add'), ('r-admin', 'org:edit'), ('r-admin', 'org:delete'),
  ('r-admin', 'role:add'), ('r-admin', 'role:edit'), ('r-admin', 'role:delete'),
  ('r-admin', 'settings:edit'), ('r-admin', 'settings:resetDemo'),
  ('r-admin', 'audit:export'), ('r-admin', 'message:send'),
  -- 人事专员：用户 + 组织全部动作，可发信
  ('r-hr', 'page:user'), ('r-hr', 'page:org'),
  ('r-hr', 'user:add'), ('r-hr', 'user:edit'), ('r-hr', 'user:toggle'),
  ('r-hr', 'user:resetPwd'), ('r-hr', 'user:assignRole'),
  ('r-hr', 'org:add'), ('r-hr', 'org:edit'), ('r-hr', 'org:delete'),
  ('r-hr', 'message:send'),
  -- 安全审计员：审计只读 + 导出
  ('r-auditor', 'page:audit'), ('r-auditor', 'audit:export'),
  -- 消息发布员：单能力
  ('r-messenger', 'message:send');
  -- 普通员工：无页面权限点（403 与按钮隐藏的演示夹具）

-- 用户（admin 占位哈希不可登录，真实口令由认证轮首启发放）
INSERT INTO users (id, username, display_name, password_hash, must_change_password,
                   dept_id, position, status, created_at, last_login_at) VALUES
  ('u-admin',         'admin',         '系统管理员', '$2b$10$e1R9M6fjUR6xlhdzrA9sBe9dGzu/ybk0oDhpJcqKNy3lwlXdYnxoG', TRUE,  NULL,           NULL, 'enabled', DATEADD(HOUR, -320, NOW()), NULL),
  ('u-liran',         'liran',         '李冉',       '$2b$10$827E.SzL4dotqAD3LRLntuePcNUabguaiamDuBGMBX4CPlUUyvui.', FALSE, 'd-zonghezu',   NULL, 'enabled', DATEADD(HOUR, -315, NOW()), DATEADD(HOUR, -312, NOW())),
  ('u-chenxiao',      'chenxiao',      '陈晓',       '$2b$10$827E.SzL4dotqAD3LRLntuePcNUabguaiamDuBGMBX4CPlUUyvui.', FALSE, 'd-zonghezu',   NULL, 'enabled', DATEADD(HOUR, -315, NOW()), DATEADD(HOUR, -295, NOW())),
  ('u-wangzhiyuan',  'wangzhiyuan',  '王志远',     '$2b$10$827E.SzL4dotqAD3LRLntuePcNUabguaiamDuBGMBX4CPlUUyvui.', FALSE, 'd-renshizu',   '部长', 'enabled', DATEADD(HOUR, -315, NOW()), DATEADD(HOUR, -280, NOW())),
  ('u-zhaoyiming',    'zhaoyiming',    '赵一鸣',     '$2b$10$827E.SzL4dotqAD3LRLntuePcNUabguaiamDuBGMBX4CPlUUyvui.', FALSE, 'd-zhibanzu',   NULL, 'enabled', DATEADD(HOUR, -315, NOW()), DATEADD(HOUR, -270, NOW())),
  ('u-zhenghaifeng',  'zhenghaifeng',  '郑海峰',     '$2b$10$827E.SzL4dotqAD3LRLntuePcNUabguaiamDuBGMBX4CPlUUyvui.', FALSE, 'd-erzu',       '组长', 'enabled', DATEADD(HOUR, -315, NOW()), DATEADD(HOUR, -250, NOW())),
  ('u-wangmian',      'wangmian',      '王冕',       '$2b$10$827E.SzL4dotqAD3LRLntuePcNUabguaiamDuBGMBX4CPlUUyvui.', FALSE, 'd-erzu',       NULL, 'enabled', DATEADD(HOUR, -315, NOW()), DATEADD(HOUR, -230, NOW())),
  ('u-zhouyu',        'zhouyu',        '周雨',       '$2b$10$827E.SzL4dotqAD3LRLntuePcNUabguaiamDuBGMBX4CPlUUyvui.', FALSE, 'd-xianchangzu',NULL, 'enabled', DATEADD(HOUR, -315, NOW()), DATEADD(HOUR, -200, NOW())),
  ('u-wutong',        'wutong',        '吴桐',       '$2b$10$827E.SzL4dotqAD3LRLntuePcNUabguaiamDuBGMBX4CPlUUyvui.', FALSE, 'd-xianchangzu',NULL, 'enabled', DATEADD(HOUR, -315, NOW()), DATEADD(HOUR, -150, NOW()));

INSERT INTO user_role (user_id, role_id) VALUES
  ('u-admin',        'r-admin'),
  ('u-wangzhiyuan', 'r-hr'),
  ('u-zhaoyiming',   'r-auditor'),
  ('u-zhenghaifeng', 'r-staff'),
  ('u-zhenghaifeng', 'r-messenger'),
  ('u-liran',        'r-staff'),
  ('u-chenxiao',     'r-staff'),
  ('u-wangmian',     'r-staff'),
  ('u-zhouyu',       'r-staff'),
  ('u-wutong',       'r-staff');

-- 业务参数（切换三档第一档：后台改、即时生效、存库）
INSERT INTO settings (setting_key, setting_value, label, description, updated_at, updated_by) VALUES
  ('captcha_enabled',      'false', '验证码开关',           '开启后登录需输入图形验证码', DATEADD(HOUR, -300, NOW()), 'u-admin'),
  ('session_idle_minutes', '30',    '会话空闲超时（分钟）', '超时自动退出登录',           DATEADD(HOUR, -300, NOW()), 'u-admin'),
  ('upload_max_mb',        '20',    '上传大小上限（MB）',   '对所有上传口生效',           DATEADD(HOUR, -300, NOW()), 'u-admin'),
  ('registration_enabled', 'false', '自注册开关',           '关闭时仅管理员创建账号',     DATEADD(HOUR, -300, NOW()), 'u-admin'),
  ('password_max_days',    '90',    '口令定期更换（天）',   '超期登录时提示修改',         DATEADD(HOUR, -300, NOW()), 'u-admin'),
  ('org_name',             '青鸾集团', '单位名称',          '组织页树顶标题等处展示的单位名', DATEADD(HOUR, -300, NOW()), 'u-admin');

-- 审计种子：每账号登录成功一条 + 陈晓一条失败（限流演示）+ 授权变更一条
INSERT INTO audit_login (id, username, display_name, user_id, ip, success, reason, at) VALUES
  ('al-01', 'liran',        '李冉',     'u-liran',        '192.168.1.21', TRUE,  NULL,     DATEADD(HOUR, -312, NOW())),
  ('al-02', 'chenxiao',     '陈晓',     'u-chenxiao',     '192.168.1.22', TRUE,  NULL,     DATEADD(HOUR, -295, NOW())),
  ('al-03', 'wangzhiyuan', '王志远',   'u-wangzhiyuan', '192.168.1.9',  TRUE,  NULL,     DATEADD(HOUR, -280, NOW())),
  ('al-04', 'zhaoyiming',   '赵一鸣',   'u-zhaoyiming',   '192.168.2.31', TRUE,  NULL,     DATEADD(HOUR, -270, NOW())),
  ('al-05', 'zhenghaifeng', '郑海峰',   'u-zhenghaifeng', '192.168.2.15', TRUE,  NULL,     DATEADD(HOUR, -250, NOW())),
  ('al-06', 'wangmian',     '王冕',     'u-wangmian',     '192.168.2.16', TRUE,  NULL,     DATEADD(HOUR, -230, NOW())),
  ('al-07', 'zhouyu',       '周雨',     'u-zhouyu',       '192.168.1.41', TRUE,  NULL,     DATEADD(HOUR, -200, NOW())),
  ('al-08', 'wutong',       '吴桐',     'u-wutong',       '192.168.1.42', TRUE,  NULL,     DATEADD(HOUR, -150, NOW())),
  ('al-09', 'chenxiao',     '陈晓',     NULL,             '192.168.1.22', FALSE, '口令错误', DATEADD(HOUR, -72, NOW()));

INSERT INTO audit_change (id, actor_id, actor_name, action, target, detail, at) VALUES
  ('ac-01', 'u-admin', '系统管理员', '授予角色', '王志远（wangzhiyuan）', '授予角色：人事专员', DATEADD(HOUR, -240, NOW()));

-- 站内信样本（发送方一行 + 收件人一人一行，已读回执写在收件行）
INSERT INTO file (id, original_name, stored_name, content_type, size, uploaded_by, created_at) VALUES
  ('f-01', '服务器季度巡检报告-2026Q4.pdf', '2026/Q4/inspection-report.pdf', 'application/pdf', 845312, 'u-zhaoyiming', DATEADD(HOUR, -50, NOW()));

INSERT INTO message (id, from_user_id, text, created_at) VALUES
  ('m-01', 'u-wangzhiyuan', '关于月底办公物资盘点安排的通知：请各组本周五前提交物资清单，逾期按无需求处理。', DATEADD(HOUR, -144, NOW())),
  ('m-02', 'u-zhenghaifeng', '二组本周值班表调整：周三与周五对调，有冲突的周五前找我换班。',                   DATEADD(HOUR, -72, NOW())),
  ('m-03', 'u-zhaoyiming',   '服务器季度巡检完成，报告已归档到共享盘，请知悉。',                               DATEADD(HOUR, -48, NOW())),
  ('m-04', 'u-admin',        '欢迎加入青鸾Admin 演示系统：初始口令请妥善保管并尽快修改。',                     DATEADD(HOUR, -192, NOW())),
  ('m-05', 'u-wangzhiyuan',  '本月人事异动与合同续签台账已同步至共享盘，请查阅。',                             DATEADD(HOUR, -20, NOW())),
  ('m-06', 'u-zhenghaifeng', '例行维护窗口更新：本周六 22:00-23:00 系统停机维护，请提前保存工作。',           DATEADD(HOUR, -3, NOW())),
  ('m-07', 'u-zhaoyiming', '服务器季度巡检完成，详细报告见附件，请查收。', DATEADD(HOUR, -1, NOW()));

INSERT INTO message_attachment (message_id, file_id, sort_order) VALUES
  ('m-07', 'f-01', 0);

INSERT INTO message_recipient (message_id, recipient_id, read_at, deleted_at) VALUES
  ('m-01', 'u-liran',      DATEADD(HOUR, -120, NOW()), NULL),
  ('m-01', 'u-chenxiao',   NULL,                               NULL),
  ('m-02', 'u-wangmian',   DATEADD(HOUR, -48, NOW()),  NULL),
  ('m-02', 'u-zhouyu',     NULL,                               NULL),
  ('m-03', 'u-zhenghaifeng', NULL,                             NULL),
  ('m-04', 'u-zhaoyiming', DATEADD(HOUR, -168, NOW()), NULL),
  ('m-05', 'u-admin', DATEADD(HOUR, -18, NOW()), NULL),
  ('m-06', 'u-admin', NULL, NULL),
  ('m-07', 'u-admin', NULL, NULL),
  ('m-04', 'u-wutong',     DATEADD(HOUR, -150, NOW()), NULL);
