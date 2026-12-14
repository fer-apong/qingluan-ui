-- 清理幻影权限点 page:org：白名单 / 种子 / 角色抽屉标签三处都有它，
-- 但没有任何路由守卫、@PreAuthorize 或按钮判断消费它——组织维护实际
-- 由 page:user（页面可见）+ org:add/edit/delete（按钮级）承担。
-- 2026-12-14 页面清单（nav.config.ts）四方对账时发现，裁定删除；
-- 拆独立组织页时随清单声明加回。
DELETE FROM role_permission WHERE permission = 'page:org';
