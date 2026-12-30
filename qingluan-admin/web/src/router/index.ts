import { createRouter, createWebHistory } from "vue-router";
import type { Component } from "vue";
import type { RouteRecordRaw } from "vue-router";

import { useAuthStore } from "@/stores/auth";
import { NAV_PAGES } from "@/nav.config";
import ShellLayout from "@/layouts/ShellLayout.vue";
import LoginPage from "@/pages/LoginPage.vue";
import DashboardPage from "@/pages/DashboardPage.vue";
import UsersPage from "@/pages/UsersPage.vue";
import OrgPage from "@/pages/OrgPage.vue";
import RolesPage from "@/pages/RolesPage.vue";
import RolePermissionsPage from "@/pages/RolePermissionsPage.vue";
import AuditPage from "@/pages/AuditPage.vue";
import ProfilePage from "@/pages/ProfilePage.vue";
import UserDetailPage from "@/pages/UserDetailPage.vue";
import MessagesPage from "@/pages/MessagesPage.vue";
import SettingsPage from "@/pages/SettingsPage.vue";
import PagePlaceholder from "@/pages/PagePlaceholder.vue";

/**
 * 路由表。清单页（nav.config.ts 的 NAV_PAGES）的 path / 标题 / 权限点
 * 由清单生成，组件在这里按 path 挂接——清单与路由不可能漂移，组件
 * 挂漏会在启动时抛错；详情页等非菜单路由手写在后。
 * meta.permission = 页面级权限点；null = 登录即可；meta.public = 无需登录。
 * 后端对每个接口还有 @PreAuthorize 兜底——前端过滤是体验，后端拒绝是保证。
 */
const PAGE_COMPONENTS: Record<string, Component> = {
  "/dashboard": DashboardPage,
  "/users": UsersPage,
  "/org": OrgPage,
  "/roles": RolesPage,
  "/messages": MessagesPage,
  "/audit": AuditPage,
  "/settings": SettingsPage,
};

function navRoute(manifestPath: string): RouteRecordRaw {
  const page = NAV_PAGES.find((p) => p.path === manifestPath);
  const component = PAGE_COMPONENTS[manifestPath];
  if (!page || !component) {
    throw new Error(`nav.config 与 router 组件映射失配：${manifestPath}`);
  }
  return {
    path: manifestPath.slice(1),
    name: manifestPath.slice(1).replace(/\//g, "-") || "home",
    component,
    meta: { title: page.title, permission: page.permission },
  };
}

const routes: RouteRecordRaw[] = [
  { path: "/login", name: "login", component: LoginPage, meta: { title: "登录", public: true } },
  {
    path: "/",
    component: ShellLayout,
    children: [
      { path: "", redirect: "/dashboard" },
      ...NAV_PAGES.map((page) => navRoute(page.path)),
      { path: "users/:id", name: "user-detail", component: UserDetailPage, meta: { title: "用户详情", permission: "page:user" } },
      { path: "roles/:id", name: "role-permissions", component: RolePermissionsPage, meta: { title: "角色权限", permission: "page:role" } },
      { path: "profile", name: "profile", component: ProfilePage, meta: { title: "账号与安全", permission: null } },
      { path: "403", name: "forbidden", component: PagePlaceholder, meta: { title: "无权访问", permission: null } },
    ],
  },
  {
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: PagePlaceholder,
    meta: { title: "页面不存在", public: true },
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

/** 无权访问页面的标识（守卫用它而不是弹错误）。 */
export const FORBIDDEN_PATH = "/403";

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (to.meta.public) {
    // 已登录再进登录页 → 回工作台
    if (to.name === "login" && (await auth.ensureMe())) {
      return { path: "/dashboard" };
    }
    return true;
  }
  const me = await auth.ensureMe();
  if (!me) {
    return { path: "/login", query: to.fullPath === "/dashboard" ? {} : { redirect: to.fullPath } };
  }
  const permission = to.meta.permission as string | null | undefined;
  if (permission && !auth.hasPermission(permission)) {
    return { path: FORBIDDEN_PATH };
  }
  return true;
});
