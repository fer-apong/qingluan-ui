-- user:delete 权限点进系统管理员角色（admin 物理删除 = 交棒，契约
-- user.yaml DELETE /users/{id}）。V900 已执行不可改写，增量授予。
INSERT INTO role_permission (role_id, permission) VALUES ('r-admin', 'user:delete');
