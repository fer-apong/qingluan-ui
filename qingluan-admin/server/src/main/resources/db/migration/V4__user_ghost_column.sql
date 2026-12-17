-- 系统账号删除的 ghost 化标记（登录名释放 + 引用完整保留）。
-- 只有「删除系统账号」路径会写它；业务用户无物理删除（停用即可），恒为 NULL。
-- 用户列表 / 详情不含已删除账号（deleted_at 非空）。
ALTER TABLE users ADD COLUMN deleted_at DATETIME NULL;
