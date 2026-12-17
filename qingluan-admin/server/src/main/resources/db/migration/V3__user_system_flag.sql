-- 系统账号标记（首启发放的 admin）。列表可辨识（「系统」tag）、操作受限：
-- 只可删除（管理员交棒语义），不可停用 / 编辑 / 重置口令。
-- 业务用户「无物理删除只启停」的裁定不受影响——本列只标引导账号。
-- 置位不走这里：demo 种子（V900）在本迁移之后重插 admin 行会覆盖；
-- demo 库见 db/demo/V903，交付库由首启发放（AdminBootstrap）置位。
ALTER TABLE users ADD COLUMN is_system BOOLEAN NOT NULL DEFAULT FALSE;
