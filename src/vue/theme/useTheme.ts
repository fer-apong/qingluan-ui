import { computed, onMounted, onUnmounted, ref, watch, type Ref } from "vue";

/* ============================================================
   主题模式 —— 浅色 / 深色 / 跟随系统
   ------------------------------------------------------------
   写的是 <html data-theme="…">。框架的深色令牌按这个属性切换：

     :root                              → 浅色
     :root[data-theme="light"]          → 强制浅色
     :root[data-theme="dark"]           → 强制深色
     :root:not([data-theme="light"])  + @media (prefers-color-scheme: dark)
                                        → 跟随系统

   ⚠️ 「跟随系统」不是写 data-theme="system"，而是**不写这个属性**
      或写 light 之外的值 —— 媒体查询才会生效。这里选「移除属性」。

   ⚠️ 首屏闪白：本 composable 在 onMounted 才跑，那时页面可能已经
      渲染过一帧。要彻底避免，把 THEME_INIT_SCRIPT 内联进 index.html
      的 <head>（在样式之后、内容之前），见同目录导出的常量。
   ============================================================ */

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/* 常量在 init-script.ts 里定义 —— 那个文件零依赖，构建配置也能 import。
   这里只是转出，保持使用方从 useTheme 拿到的 API 不变。 */
export { THEME_STORAGE_KEY, THEME_ATTRIBUTE, THEME_INIT_SCRIPT } from "./init-script";
import { THEME_STORAGE_KEY, THEME_ATTRIBUTE } from "./init-script";

export interface UseThemeOptions {
  /** 默认模式。用户没手动切过时用它，默认 "system" */
  defaultMode?: ThemeMode;
  /** localStorage 键名，默认 "ui-theme-mode" */
  storageKey?: string;
  /** 是否同步 <meta name="theme-color"> */
  themeColor?: { light?: string; dark?: string };
}

export interface UseThemeReturn {
  /** 用户选择的模式 */
  mode: Ref<ThemeMode>;
  /** 实际生效的浅 / 深（跟随系统时是系统的值） */
  resolved: Ref<ResolvedTheme>;
  /** 切换模式 */
  setMode: (next: ThemeMode) => void;
  /** 在三个模式之间循环（按钮用） */
  cycle: () => void;
}

interface ThemeStore {
  mode: Ref<ThemeMode>;
  systemDark: Ref<boolean>;
}

/* 同一存储键一个共享仓。一页常有多个明暗控制点（顶栏钮、个人中心、
   命令面板动作……），各自 useTheme() 若各持一份 mode，一处切换别处
   的图标与文字就停在旧值 —— 状态必须同源，切一处处处跟上。
   服务端不进缓存：SSR 每个请求要独立，模块仓会跨请求泄漏。 */
const themeStores = new Map<string, ThemeStore>();

function getThemeStore(storageKey: string, defaultMode: ThemeMode): ThemeStore {
  if (typeof window === "undefined") {
    return { mode: ref(defaultMode), systemDark: ref(systemPrefersDark()) };
  }
  let store = themeStores.get(storageKey);
  if (!store) {
    store = {
      mode: ref(readStored(storageKey, defaultMode)),
      systemDark: ref(systemPrefersDark()),
    };
    themeStores.set(storageKey, store);
  }
  return store;
}

function systemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function readStored(storageKey: string, fallback: ThemeMode): ThemeMode {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {
    /* 隐私模式下 localStorage 可能抛错，忽略 */
  }
  return fallback;
}

export function useTheme(options: UseThemeOptions = {}): UseThemeReturn {
  const { defaultMode = "system", storageKey = THEME_STORAGE_KEY, themeColor } = options;

  const store = getThemeStore(storageKey, defaultMode);
  const mode = store.mode;
  const systemDark = store.systemDark;

  const resolved = computed<ResolvedTheme>(() => {
    if (mode.value === "system") return systemDark.value ? "dark" : "light";
    return mode.value;
  });

  const prefersQuery =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

  function apply(): void {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (mode.value === "light" || mode.value === "dark") {
      root.setAttribute(THEME_ATTRIBUTE, mode.value);
    } else {
      /* 跟随系统：移除属性，让 @media 生效 */
      root.removeAttribute(THEME_ATTRIBUTE);
    }

    if (themeColor) {
      const color = resolved.value === "dark" ? themeColor.dark : themeColor.light;
      if (color) {
        let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
        if (!meta) {
          meta = document.createElement("meta");
          meta.name = "theme-color";
          document.head.appendChild(meta);
        }
        meta.content = color;
      }
    }
  }

  function persist(next: ThemeMode): void {
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      /* 隐私模式等，忽略 */
    }
  }

  function setMode(next: ThemeMode): void {
    mode.value = next;
    persist(next);
  }

  function cycle(): void {
    const order: ThemeMode[] = ["light", "dark", "system"];
    const index = order.indexOf(mode.value);
    setMode(order[(index + 1) % order.length]!);
  }

  function onSystemChange(event: MediaQueryListEvent): void {
    systemDark.value = event.matches;
    if (mode.value === "system") apply();
  }

  /* 发起方之外的同键实例也要重放属性与 meta：属性写入幂等，
     theme-color 各实例按自己的配置带。不放在 setMode 里是因为
     改 mode 的可能是任何一个实例。 */
  watch(mode, apply);

  onMounted(() => {
    apply();
    prefersQuery?.addEventListener("change", onSystemChange);
  });

  onUnmounted(() => {
    prefersQuery?.removeEventListener("change", onSystemChange);
  });

  return { mode, resolved, setMode, cycle };
}
