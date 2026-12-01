import { ref, watch } from "vue";
import type { SideNavMode } from "@/vue";

/* ============================================================
   文档站外壳状态
   ------------------------------------------------------------
   侧栏、工具条、页内目录是三个独立的 createApp 实例，
   彼此传不了 props。这里用模块级响应式状态把它们连起来。

   当前页
     DocsSidebar / DocsToc / docs-nav  读写 currentFile

   侧栏形态
     侧栏的形态与开合由 UiSideNav 的 responsive 状态机管理
     （≥1024 full、640–1023 mini、<640 drawer，断点的唯一真相
     在组件里）。这里只落两份「影子状态」，把组件状态桥接给
     另外两个 app 实例：

     drawerOpen  抽屉开合（v-model）。工具条的把手按钮写它；
                 侧栏绑给组件，遮罩 / Esc / 点导航的关闭请求
                 经 update:drawer-open 写回来。
     sidenavMode 当前档位，来自组件的 update:mode（含初值）。
                 写到 <html data-sidebar-mode>，栅格列宽读它 ——
                 布局不再有自己的媒体查询（旧 880 断点已删）。

   ⚠️ full/mini 的 localStorage 记忆随 responsive 一并放弃：
      组件管理形态时不接受外部 mode，记忆无处安放。
   ⚠️ 只属于文档站。发布包里的 UiSideNav 由使用方自己接 ——
      那种场景通常只有一个根应用，props 够用。
   ============================================================ */

/* ------------------------------------------------------------
   当前页面
   ------------------------------------------------------------
   软导航只替换右侧内容，侧栏实例不重建，所以「当前页」必须是响应式的
   共享状态，不能再靠 createApp 的 props 传一次。

   id 的形状与导航数据一致：根页面是 "colors.html"，组件页是
   "components/card.html"。组件页带目录前缀，侧栏才能对上子项。
   ------------------------------------------------------------ */

function detectCurrentFile(): string {
  if (typeof location === "undefined") return "index.html";
  const parts = location.pathname.split("/").filter(Boolean);
  const file = parts[parts.length - 1] || "index.html";
  return parts[parts.length - 2] === "components" ? `components/${file}` : file;
}

export const currentFile = ref(detectCurrentFile());

export function setCurrentFile(next: string): void {
  currentFile.value = next;
}

/* ------------------------------------------------------------
   侧栏形态：组件 responsive 状态机的影子
   ------------------------------------------------------------ */

/** 抽屉是否滑入。工具条把手写 true，侧栏经 v-model 双向同步 */
export const drawerOpen = ref(false);

export function setDrawerOpen(next: boolean): void {
  drawerOpen.value = next;
}

/** 当前档位（full / mini / drawer），由侧栏的 update:mode 驱动 */
export const sidenavMode = ref<SideNavMode>("full");

export function setSidenavMode(next: SideNavMode): void {
  sidenavMode.value = next;
}

function applyModeAttribute(next: SideNavMode): void {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-sidebar-mode", next);
  }
}

/* 初值先落一帧「full」（安全默认值，与 .docs-root 的默认列宽一致）；
   侧栏挂载时组件会立刻发真实档位（含初值），同一个脚本周期内修正。 */
applyModeAttribute(sidenavMode.value);
watch(sidenavMode, applyModeAttribute);
