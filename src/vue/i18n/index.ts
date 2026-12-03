import { computed, getCurrentInstance, inject, provide, shallowRef, type App, type InjectionKey, type Ref } from "vue";
import type { UiMessageKey, UiMessages } from "./messages";
import { zhCN } from "./zh-CN";
import { en } from "./en";

/* ============================================================
   i18n —— 组件内置文案
   ------------------------------------------------------------
   只覆盖"组件自己会说的话"：aria-label、默认标题、占位提示。
   业务文案由使用方传入，不进语言包 —— 否则语言包会变成第二份业务数据。

   用法（应用根挂一次）：
     <UiLocaleProvider locale="zh-CN"> … </UiLocaleProvider>

   或程序化切换：
     import { setUiLocale } from "ui-standards";
     setUiLocale("en");

   组件内部：
     const { t } = useUiLocale();
     t("pagination.prev")

   ⚠️ 没有 Provider 时回退到模块级当前语言（默认 zh-CN），
      所以不配置也能用，只是切换到英文需要显式设置。
   ============================================================ */

export const uiLocales: Record<string, UiMessages> = {
  "zh-CN": zhCN,
  en,
};

export type UiLocaleName = keyof typeof uiLocales;

const FALLBACK: UiLocaleName = "zh-CN";

/** 模块级当前语言。没有 Provider 时组件读它。 */
const globalLocale = shallowRef<UiLocaleName>(FALLBACK);

interface LocaleContext {
  locale: Ref<UiLocaleName>;
  messages: Ref<UiMessages>;
  setLocale: (name: UiLocaleName) => void;
}

const LOCALE_KEY: InjectionKey<LocaleContext> = Symbol("ui-locale");

/** 全局设置语言。有 Provider 时以 Provider 为准。 */
export function setUiLocale(name: UiLocaleName): void {
  if (!uiLocales[name]) {
    console.warn(`[ui-standards] 未知语言 "${name}"，可用的有：${Object.keys(uiLocales).join(", ")}`);
    return;
  }
  globalLocale.value = name;
}

/** 当前全局语言名。 */
export function getUiLocale(): UiLocaleName {
  return globalLocale.value;
}

/** 在应用根提供语言上下文。 */
export function provideUiLocale(locale: Ref<UiLocaleName>): void {
  const messages = computed(() => uiLocales[locale.value] ?? uiLocales[FALLBACK]!);
  provide(LOCALE_KEY, {
    locale,
    messages,
    setLocale: (name) => {
      if (uiLocales[name]) locale.value = name;
    },
  });
}

/** Vue 插件形式：app.use(uiI18n, { locale: "en" })。 */
export const uiI18n = {
  install(app: App, options: { locale?: UiLocaleName } = {}) {
    if (options.locale) globalLocale.value = options.locale;
    /* 插件只设全局默认值；需要运行时切换的应用用 Provider 或 setUiLocale。 */
    void app;
  },
};

export interface UseUiLocaleReturn {
  locale: Ref<UiLocaleName>;
  /** 翻译一个键，支持 {name} 占位替换 */
  t: (key: UiMessageKey, params?: Record<string, string | number>) => string;
  setLocale: (name: UiLocaleName) => void;
}

export function useUiLocale(): UseUiLocaleReturn {
  /* 在组件外调用时 inject 会打警告并返回 null；先判断有没有实例，
     让「在 setup 之外取一次翻译」这种用法安静地回退到全局语言。 */
  const ctx = getCurrentInstance() ? inject(LOCALE_KEY, null) : null;

  const locale = ctx ? ctx.locale : globalLocale;
  const messages = ctx
    ? ctx.messages
    : computed(() => uiLocales[globalLocale.value] ?? uiLocales[FALLBACK]!);

  function t(key: UiMessageKey, params?: Record<string, string | number>): string {
    /* 当前语言缺这个键时回退到中文，再回退到键名本身。
       回退链保证升级后新增的键不会在旧语言包里变成 undefined。 */
    const raw =
      messages.value[key] ??
      uiLocales[FALLBACK]![key] ??
      key;
    if (!params) return raw;
    return raw.replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );
  }

  return {
    locale,
    t,
    setLocale: ctx ? ctx.setLocale : setUiLocale,
  };
}

/** 取一份语言包的只读副本，用于检查或扩展。 */
export function getUiMessages(name: UiLocaleName): UiMessages {
  return { ...(uiLocales[name] ?? uiLocales[FALLBACK]!) };
}

/** 注册自定义语言包（在 uiLocales 之外的语言）。 */
export function registerUiLocale(name: string, messages: UiMessages): void {
  uiLocales[name] = messages;
}

export type { UiMessageKey, UiMessages };
