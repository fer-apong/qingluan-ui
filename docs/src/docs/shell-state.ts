import { computed, ref, watch } from "vue";

/* ============================================================
   文档站外壳状态
   ------------------------------------------------------------
   侧栏、工具条、页内目录是三个独立的 createApp 实例，
   彼此传不了 props。这里用模块级响应式状态把它们连起来：

     DocsSidebar  读 mode 决定形态
     DocsToolbar  读 mode 决定要不要显示「展开导航」按钮
     遮罩 / Esc   调 closeSidebar

   ⚠️ 只属于文档站。发布包里的 UiSideNav 三态由使用方自己管 ——
      那种场景通常只有一个根应用，props 够用。
   ============================================================ */

export type SidebarMode = "full" | "mini" | "hidden";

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

const STORAGE_KEY = "docs-sidebar-mode";
const NARROW_QUERY = "(max-width: 879px)";

function isNarrow(): boolean {
  return typeof window !== "undefined" && window.matchMedia(NARROW_QUERY).matches;
}

function readStoredMode(): SidebarMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "full" || raw === "mini" || raw === "hidden") return raw;
  } catch {
    /* 隐私模式 */
  }
  return "full";
}

/* 窄屏强制 hidden：侧栏是覆盖层，默认不该占着屏幕 */
const mode = ref<SidebarMode>(isNarrow() ? "hidden" : readStoredMode());

/* 初始值也同步一次：SSR/首次挂载时 <html> 上可能还没有这个属性 */
if (typeof document !== "undefined") {
  document.documentElement.setAttribute("data-sidebar-mode", mode.value);
}

watch(mode, (next) => {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-sidebar-mode", next);
  }
});

/** 供侧栏与工具条共同读取 */
export const sidebarMode = computed(() => mode.value);

export function setSidebarMode(next: SidebarMode): void {
  mode.value = next;
  /* 同步到 <html> —— 栅格列宽读这个属性，而不是 :has()。
     :has() 要等组件挂载才成立，首帧会先按 full 渲染再收缩。 */
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-sidebar-mode", next);
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* 隐私模式 */
  }
}

export function toggleSidebar(): void {
  setSidebarMode(mode.value === "hidden" ? "full" : "hidden");
}

export function closeSidebar(): void {
  if (mode.value !== "hidden") setSidebarMode("hidden");
}

/** 侧栏当前是不是覆盖层（窄屏 + 展开） */
export const sidebarIsOverlay = computed(() => isNarrow() && mode.value !== "hidden");

/* 视口变化时重新判断：宽屏展开、窄屏收起 */
if (typeof window !== "undefined") {
  window.matchMedia(NARROW_QUERY).addEventListener("change", (event) => {
    if (event.matches) {
      /* 变窄：收起，避免覆盖层挡住正文 */
      if (mode.value !== "hidden") mode.value = "hidden";
    } else {
      /* 变宽：恢复上次记住的形态 */
      mode.value = readStoredMode();
    }
  });
}
