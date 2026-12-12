import { THEME_ATTRIBUTE, THEME_STORAGE_KEY, BRAND_ATTRIBUTE, BRAND_STORAGE_KEY } from "ui-standards";
import type { Me } from "@/stores/auth";

/**
 * 偏好同步器（§8.8 胶水件）：把 me.preference（服务端真源）应用进
 * <html> 属性与本地存储 —— 属性管当前会话，存储管下次首屏防闪
 * （框架的 init 脚本按同一对键读）。
 *
 * 边界：custom 主色不在预置清单时，本次会话生效、下次首屏被框架
 * init 脚本剥回默认 —— 与框架口径一致，不在胶水层另造第二套持久化。
 */
export function applyPreference(preference: Me["preference"] | null | undefined): void {
  try {
    const colorMode = preference?.colorMode;
    if (colorMode === "light" || colorMode === "dark") {
      document.documentElement.setAttribute(THEME_ATTRIBUTE, colorMode);
      localStorage.setItem(THEME_STORAGE_KEY, colorMode);
    } else {
      document.documentElement.removeAttribute(THEME_ATTRIBUTE);
      localStorage.setItem(THEME_STORAGE_KEY, "system");
    }

    const primary = preference?.primary;
    if (primary?.kind === "preset" && primary.presetId) {
      document.documentElement.setAttribute(BRAND_ATTRIBUTE, primary.presetId);
      localStorage.setItem(BRAND_STORAGE_KEY, primary.presetId);
    } else if (primary?.kind === "custom" && primary.custom) {
      document.documentElement.setAttribute(BRAND_ATTRIBUTE, primary.custom);
      localStorage.setItem(BRAND_STORAGE_KEY, primary.custom);
    } else {
      document.documentElement.removeAttribute(BRAND_ATTRIBUTE);
      localStorage.removeItem(BRAND_STORAGE_KEY);
    }
  } catch {
    /* 隐私模式 localStorage 可能抛错 —— 与框架 init 脚本同一口径 */
  }
}
