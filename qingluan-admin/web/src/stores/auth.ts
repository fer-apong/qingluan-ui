import { defineStore } from "pinia";
import { api } from "@/api/client";
import { applyPreference } from "@/composables/usePreferenceSync";

/** me 接口的形状（契约公共模型 Me）。 */
export interface Me {
  id: string;
  username: string;
  displayName: string;
  deptPath?: string;
  position?: string;
  roles: { id: string; name: string }[];
  permissions: string[];
  avatarFileId?: string | null;
  /** 单位名称（settings org_name；null/空 = 未设置，消费方回退默认标题） */
  orgName?: string | null;
  preference: {
    colorMode: "light" | "dark" | "system";
    primary: { kind: "default" | "preset" | "custom"; presetId?: string; custom?: string };
  };
  mustChangePassword: boolean;
}

/**
 * 会话与权限：登录后 me 一次返回权限点全量集合，路由表按此过滤
 * 菜单与按钮（后端不下发菜单树）。
 */
export const useAuthStore = defineStore("auth", {
  state: () => ({
    me: null as Me | null,
    /** 首次路由守卫只探一次，避免每个导航都打 /me */
    checked: false,
  }),
  getters: {
    loggedIn: (state) => state.me !== null,
    hasPermission: (state) => (permission: string) =>
      state.me?.permissions.includes(permission) ?? false,
  },
  actions: {
    /** 路由守卫用：未探过才探；401 视为未登录（不弹错）。 */
    async ensureMe(): Promise<Me | null> {
      if (this.checked) {
        return this.me;
      }
      try {
        this.me = await api.get<Me>("/auth/me");
      } catch {
        this.me = null;
      } finally {
        this.checked = true;
      }
      /* 偏好同步器：服务端真源 → html 属性 + 本地存储（下次首屏防闪） */
      applyPreference(this.me?.preference);
      return this.me;
    },
    async login(username: string, password: string) {
      this.me = await api.post<Me>("/auth/login", { username, password });
      this.checked = true;
      applyPreference(this.me.preference);
    },
    async logout() {
      await api.post("/auth/logout");
      this.me = null;
      this.checked = false;
    },
    reset() {
      this.me = null;
      this.checked = false;
    },
  },
});
