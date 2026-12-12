import { createRouter, createWebHistory } from "vue-router";
import type { RouteRecordRaw } from "vue-router";

import { useAuthStore } from "@/stores/auth";
import ShellLayout from "@/layouts/ShellLayout.vue";
import LoginPage from "@/pages/LoginPage.vue";
import DashboardPage from "@/pages/DashboardPage.vue";
import UsersPage from "@/pages/UsersPage.vue";
import RolesPage from "@/pages/RolesPage.vue";
import AuditPage from "@/pages/AuditPage.vue";
import ProfilePage from "@/pages/ProfilePage.vue";
import UserDetailPage from "@/pages/UserDetailPage.vue";
import MessagesPage from "@/pages/MessagesPage.vue";
import SettingsPage from "@/pages/SettingsPage.vue";
import PagePlaceholder from "@/pages/PagePlaceholder.vue";

/**
 * 路由表（前端持有，按 me 返回的权限点集合过滤菜单与按钮；后端不下发菜单树）。
 * meta.permission = 页面级权限点；null = 登录即可；meta.public = 无需登录。
 * 后端对每个接口还有兜底拒绝——前端过滤是体验，后端拒绝是保证。
 */
const routes: RouteRecordRaw[] = [
  { path: "/login", name: "login", component: LoginPage, meta: { title: "登录", public: true } },
  {
    path: "/",
    component: ShellLayout,
    children: [
      { path: "", redirect: "/dashboard" },
      { path: "dashboard", name: "dashboard", component: DashboardPage, meta: { title: "工作台", permission: null } },
      { path: "users", name: "users", component: UsersPage, meta: { title: "用户管理", permission: "page:user" } },
      { path: "users/:id", name: "user-detail", component: UserDetailPage, meta: { title: "用户详情", permission: "page:user" } },
      { path: "roles", name: "roles", component: RolesPage, meta: { title: "角色管理", permission: "page:role" } },
      { path: "messages", name: "messages", component: MessagesPage, meta: { title: "站内信", permission: null } },
      { path: "audit", name: "audit", component: AuditPage, meta: { title: "审计", permission: "page:audit" } },
      { path: "settings", name: "settings", component: SettingsPage, meta: { title: "系统设置", permission: "page:settings" } },
      { path: "profile", name: "profile", component: ProfilePage, meta: { title: "个人中心", permission: null } },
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
