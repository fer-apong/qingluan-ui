import { api } from "@/api/client";
import { THEME_PRESETS, useToast } from "ui-standards";

/**
 * 偏好写入助手（2026-12-29 裁定：写口政策从「个人中心唯一写路径」改为
 * 「唯一契约端点、多入口写入」）——顶栏个性化抽屉、命令面板主题动作、
 * 个人中心三个入口都走同一个端点（PUT /profile/preference）与同一份
 * 取值逻辑（当前 html 状态折回 Preference 形状）。
 *
 * ⚠️ PUT 是全量对象：colorMode 与 primary 必须一起带上——只改一个维度
 *    会把另一个维度清零。取值从 html 属性读（data-theme / data-brand），
 *    所有入口写 html 属性后调用本助手即可。
 *
 * 反馈口径：失败 toast（罕见路径，符合「反馈一律提示」）；成功不提示
 * ——主题即时变化本身就是反馈。
 */
export function colorModeNow(): "light" | "dark" | "system" {
  const theme = document.documentElement.getAttribute("data-theme");
  return theme === "dark" ? "dark" : theme === "light" ? "light" : "system";
}

export function primaryNow(): {
  kind: "default" | "preset" | "custom";
  presetId?: string;
  custom?: string;
} {
  const brand = document.documentElement.getAttribute("data-brand");
  if (!brand) return { kind: "default" };
  const preset = THEME_PRESETS.find((p) => p.id === brand);
  return preset
    ? { kind: "preset" as const, presetId: brand }
    : { kind: "custom" as const, custom: brand };
}

export async function persistPreference(): Promise<void> {
  const toast = useToast();
  try {
    await api.put("/profile/preference", {
      colorMode: colorModeNow(),
      primary: primaryNow(),
    });
  } catch (e) {
    toast.error(e instanceof Error && e.message ? e.message : "偏好保存失败，请稍后重试");
  }
}
