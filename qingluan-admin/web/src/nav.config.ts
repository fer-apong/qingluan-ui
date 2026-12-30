/**
 * 应用页面清单——菜单、路由权限、权限白名单的唯一真源。
 *
 * 一份声明、四处派生：
 *   菜单（分组 + 条目）→ ShellLayout 直接消费本文件；
 *   路由守卫 → router/index.ts 按 path / permission 对账（check 脚本校验一致）；
 *   权限白名单 → 服务端 RoleService（check 脚本对账）；
 *   契约 x-permission → contract/（check 脚本对账）。
 *
 * 新增页面：v1.x 代码生成器落一条声明；手写也行——只改这一处，
 * 其余派生物由校验兜住不一致，不再靠人记多处。
 */

/** 菜单分组（权限树顶层与其同构，角色配置按组整勾）。 */
export interface NavGroupDecl {
  /** 稳定 id，页面声明用 group 引用。 */
  id: string;
  /** 侧栏展示名。 */
  title: string;
  /** 侧栏顺序（小者在上）；裸放项（group: null）永远压在分组之前。 */
  order: number;
}

/** 页面内动作权限（按钮级），角色配置页按页聚合展示。 */
export interface PageActionDecl {
  permission: string;
  /** 角色配置页展示名。 */
  label: string;
}

/** 单个页面的声明。 */
export interface PageDecl {
  /** 路由 path（与 router/index.ts 对账，同时也是菜单项 id）。 */
  path: string;
  /** 菜单与面包屑共用。 */
  title: string;
  /** UiIcon 名称。 */
  icon: string;
  /** 所属分组 id；null = 裸放侧栏顶部（工作台形态，不占分组标记）。 */
  group: string | null;
  /** 页面级权限点（路由守卫拦、后端兜底）；null = 登录即可见。 */
  permission: string | null;
  /** 页面内按钮权限；页面没有按钮操作就省略。 */
  actions?: PageActionDecl[];
}

export const NAV_GROUPS: NavGroupDecl[] = [
  { id: "manage", title: "管理", order: 1 },
  { id: "system", title: "系统和安全", order: 2 },
];

export const NAV_PAGES: PageDecl[] = [
  { path: "/dashboard", title: "工作台", icon: "dashboard", group: null, permission: null },
  {
    path: "/users",
    title: "用户管理",
    icon: "users",
    group: "manage",
    permission: "page:user",
    actions: [
      { permission: "user:add", label: "新增用户" },
      { permission: "user:edit", label: "编辑用户" },
      { permission: "user:toggle", label: "启用/停用" },
      { permission: "user:resetPwd", label: "重置口令" },
      { permission: "user:assignRole", label: "分配角色" },
      { permission: "user:delete", label: "删除用户" },
    ],
  },
  {
    // 组织维护从用户页独立成页（2026-12-30 裁定）：page:org 是 V901 清退
    // 幻影权限时预留的点位（V901 注释「拆独立组织页时随清单声明加回」），
    // 本声明即兑现——白名单早有、授予随 V905 种子补齐。
    path: "/org",
    title: "组织架构",
    icon: "building",
    group: "manage",
    permission: "page:org",
    actions: [
      { permission: "org:add", label: "新增部门" },
      { permission: "org:edit", label: "编辑部门" },
      { permission: "org:delete", label: "删除部门" },
    ],
  },
  {
    path: "/roles",
    title: "角色管理",
    icon: "shield",
    group: "manage",
    permission: "page:role",
    actions: [
      { permission: "role:add", label: "新增角色" },
      { permission: "role:edit", label: "编辑角色" },
      { permission: "role:delete", label: "删除角色" },
    ],
  },
  {
    path: "/messages",
    title: "站内信",
    icon: "mail",
    group: "manage",
    permission: null,
    actions: [{ permission: "message:send", label: "发送消息" }],
  },
  {
    path: "/audit",
    title: "审计",
    icon: "history",
    group: "system",
    permission: "page:audit",
    actions: [{ permission: "audit:export", label: "导出 CSV" }],
  },
  {
    path: "/settings",
    title: "系统设置",
    icon: "settings",
    group: "system",
    permission: "page:settings",
    actions: [
      { permission: "settings:edit", label: "修改系统参数" },
      { permission: "settings:resetDemo", label: "恢复初始数据（demo）" },
    ],
  },
];
