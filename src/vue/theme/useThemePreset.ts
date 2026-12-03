import { computed, onMounted, onUnmounted, ref, type ComputedRef, type Ref } from "vue";
import {
  BRAND_ATTRIBUTE,
  BRAND_STORAGE_KEY,
  THEME_PRESETS,
  type ThemePreset,
} from "./presets";

/* ============================================================
   主题选择 —— 「默认」槽 + 若干预置
   ------------------------------------------------------------
   两件事，两个值：

     默认槽   current === ""          → 页面上没有 data-brand，
                                        用项目自己生成的 tokens 色值
     预置     current === "<preset id>" → 写 <html data-brand="<id>">

   「默认」不是预置里的一员。使用方换了自己的品牌色，回到默认就是回到
   自己的色；预置是可选的其他配色。早期版本把默认绑在碧青上，用户
   一改 theme.config.json 就没有「回到我的品牌色」这一项了。

   ⚠️ 首屏闪色：本 composable 在 onMounted 才跑。要彻底避免，
      把 THEME_BRAND_INIT_SCRIPT 内联进 <head>。

   ⚠️ 与自定义主色（ThemeLive / ?primary=）的关系：
      自定义主色写的是另一套变量，会清掉 data-brand。本模块只管
      data-brand，不碰自定义色的存储键。
   ============================================================ */

export interface UseThemePresetOptions {
  /** 可选预置列表，默认取包内的 13 套 */
  presets?: ThemePreset[];
  /** localStorage 键名，默认 "ui-theme-brand" */
  storageKey?: string;
}

export interface UseThemePresetReturn {
  /** 当前生效的预置 id；空串表示「默认槽」（项目自己的主色） */
  current: Ref<string>;
  /** 当前预置对象；默认槽时为 undefined */
  preset: ComputedRef<ThemePreset | undefined>;
  /** 当前生效项的展示名；默认槽时是空串（由组件用语言包补「默认」） */
  presetName: ComputedRef<string>;
  /** 可选预置 */
  presets: ThemePreset[];
  /** 切换到预置；传空串回到默认槽 */
  setPreset: (id: string) => void;
}

/* 过渡守卫：属性带 transition、值又来自会变的 CSS 变量时，
   该属性会卡在旧值（背景色、文字色、边框色都会）。换主题的瞬间
   加一个类后同步强制重排再移除 —— 不用 requestAnimationFrame：
   后台标签页里 rAF 不触发，守卫类会永久挂着。 */
function applyAttribute(id: string | null): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  root.classList.add("theme-switching");
  if (id) root.setAttribute(BRAND_ATTRIBUTE, id);
  else root.removeAttribute(BRAND_ATTRIBUTE);
  void root.offsetHeight;
  root.classList.remove("theme-switching");
}

function readStored(storageKey: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    /* 隐私模式等，忽略 */
    return null;
  }
}

function writeStored(storageKey: string, id: string | null): void {
  try {
    if (id) window.localStorage.setItem(storageKey, id);
    else window.localStorage.removeItem(storageKey);
  } catch {
    /* 同上 */
  }
}

/** 读 <html data-brand>。首帧由内联脚本写入，这里只读不写。 */
function readAttribute(): string | null {
  if (typeof document === "undefined") return null;
  return document.documentElement.getAttribute(BRAND_ATTRIBUTE);
}

export function useThemePreset(options: UseThemePresetOptions = {}): UseThemePresetReturn {
  const presets = options.presets ?? THEME_PRESETS;
  const storageKey = options.storageKey ?? BRAND_STORAGE_KEY;

  const isKnown = (id: string | null): id is string =>
    !!id && presets.some((item) => item.id === id);

  /* 当前项只认**实际写在 DOM 上的** data-brand。
     没有属性就是默认槽（空串）—— 不拿存储值或某套预置来凑：
     硬高亮一套预置等于告诉用户「现在是碧青」，而实际跑的是
     项目自己的主色。 */
  const current = ref<string>(isKnown(readAttribute()) ? readAttribute()! : "");

  const preset = computed(() => presets.find((item) => item.id === current.value));
  const presetName = computed(() => preset.value?.name ?? "");

  function setPreset(id: string): void {
    /* 空串 = 回到默认槽；其余必须是已知预置 */
    if (id !== "" && !isKnown(id)) return;
    if (id === current.value) return;

    current.value = id;
    applyAttribute(id || null);
    writeStored(storageKey, id || null);

    const picked = presets.find((item) => item.id === id);
    document.dispatchEvent(
      new CustomEvent("brandchange", {
        detail: { id: id || null, preset: picked ?? null },
      }),
    );
  }

  /* <head> 内联脚本在首帧前已经写过一次属性。这里补一次是为了
     「没有内联脚本」的接入方式 —— 只有确实存过选择才动 DOM。 */
  onMounted(() => {
    const stored = readStored(storageKey);
    if (isKnown(stored) && readAttribute() !== stored) applyAttribute(stored);
  });

  /* 跨标签页同步：另一个标签页换了主题，本页跟着换 */
  function onStorage(event: StorageEvent): void {
    if (event.key !== storageKey) return;
    /* newValue 为 null 表示另一个标签页回到了默认槽 */
    if (event.newValue === null) {
      current.value = "";
      applyAttribute(null);
      return;
    }
    if (!isKnown(event.newValue)) return;
    current.value = event.newValue;
    applyAttribute(event.newValue);
  }

  /* 同文档内的多实例同步：文档站工具条与演示岛各有一个选择器，
     同一个页面里选了一处，另一处的高亮也要跟上。DOM 已经由发起方
     写过，这里只更新状态，不重复写属性。 */
  function onBrandChange(event: Event): void {
    const id = (event as CustomEvent<{ id: string | null }>).detail?.id ?? null;
    current.value = isKnown(id) ? id : "";
  }

  /* 同标签页内的反向同步：自定义主色（ThemeLive / 颜色页）生效时会
     清掉预置，本组件要把高亮退回去 —— 退到默认槽而不是某套预置。 */
  function onSync(event: Event): void {
    const id = (event as CustomEvent<{ id: string | null }>).detail?.id ?? null;
    current.value = isKnown(id) ? id : "";
  }

  onMounted(() => {
    window.addEventListener("storage", onStorage);
    document.addEventListener("brandchange", onBrandChange);
    document.addEventListener("brandsync", onSync);
  });
  onUnmounted(() => {
    window.removeEventListener("storage", onStorage);
    document.removeEventListener("brandchange", onBrandChange);
    document.removeEventListener("brandsync", onSync);
  });

  return { current, preset, presetName, presets, setPreset };
}
