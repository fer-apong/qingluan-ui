import { ref } from "vue";
import { BRAND_ICON_PATHS, UI_ICON_PATHS } from "../../icons/data.generated";

/* ============================================================
   图标注册表 —— 在自己项目里加图标，不用改依赖包
   ─────────────────────────────────────────────────────────
   内置精选集不够用时，把图标数据写在自己项目的源码里注册进来 ——
   不进 node_modules，重装依赖、升级版本都不会丢。

   ⚠️ 传入的是「符号内部标记」，不是 data URI、也不是文件路径。
      从 Tabler 复制时去掉 stroke-width，它写在元素上会压过 CSS
      的描边控制，让这个图标一律按 2px 渲染。

   ⚠️ 填充路径要标出来。默认按描边渲染（.icon 有 fill:none +
      stroke:currentColor），把填充路径按描边渲染会被描出一圈多余的边。
      要么传 { body, viewBox } 并在 body 里保留 fill="currentColor"，
      UiIcon 会自己认出来；要么在标签上加 filled。
   ============================================================ */

/** 单个图标的注册数据。字符串是最短写法，对象用于非 24×24 视框。 */
export type IconInput =
  | string
  | {
      /** 符号内部标记 */
      body: string;
      /** 视框，默认 "0 0 24 24" */
      viewBox?: string;
    };

/** 注册表内部统一形态 */
export interface RegisteredIcon {
  body: string;
  viewBox: string;
}

export interface RegisterIconsOptions {
  /** true 时写进品牌表（填充渲染），默认写界面表（描边） */
  brand?: boolean;
}

export const DEFAULT_VIEW_BOX = "0 0 24 24";

/* 注册表是模块级可变对象。版本号让 UiIcon 的 computed 能追踪到变化 ——
   否则「挂载之后才注册」（按路由懒加载、从后端拉配置）会静默不生效：
   表里查得到，DOM 不更新。 */
const version = ref(0);

const tables = {
  ui: new Map<string, RegisteredIcon>(),
  brand: new Map<string, RegisteredIcon>(),
};

/* 内置数据先铺进表里；注册同名图标时后写的覆盖先前。 */
for (const [name, body] of Object.entries(UI_ICON_PATHS)) {
  tables.ui.set(name, { body, viewBox: DEFAULT_VIEW_BOX });
}
for (const [name, body] of Object.entries(BRAND_ICON_PATHS)) {
  tables.brand.set(name, { body, viewBox: DEFAULT_VIEW_BOX });
}

function tableOf(options: RegisterIconsOptions) {
  return options.brand ? tables.brand : tables.ui;
}

/**
 * 注册额外的图标。同名会覆盖内置图标。
 *
 * ```ts
 * import { registerIcons } from 'ui-standards'
 *
 * registerIcons({ 'shield-check': '<path d="…"/>' })
 *
 * // 非 24×24 视框
 * registerIcons({ 'wide': { body: '<path d="…"/>', viewBox: '0 0 32 24' } })
 *
 * // 品牌 logo（填充渲染）
 * registerIcons({ 'my-brand': '<path fill="currentColor" d="…"/>' }, { brand: true })
 * ```
 */
export function registerIcons(
  icons: Record<string, IconInput>,
  options: RegisterIconsOptions = {},
): void {
  const table = tableOf(options);
  let changed = 0;

  for (const [name, input] of Object.entries(icons)) {
    const icon =
      typeof input === "string"
        ? { body: input.trim(), viewBox: DEFAULT_VIEW_BOX }
        : {
            body: (input?.body ?? "").trim(),
            viewBox: input?.viewBox?.trim() || DEFAULT_VIEW_BOX,
          };
    if (!icon.body) continue;
    table.set(name, icon);
    changed += 1;
  }

  if (changed) version.value += 1;
}

/** 查某个图标是否已注册（内置 + 你注册的） */
export function hasIcon(name: string, options: RegisterIconsOptions = {}): boolean {
  void version.value;
  return tableOf(options).has(name);
}

/** 读图标数据（标记 + 视框）；没有则返回 undefined */
export function getIcon(
  name: string,
  options: RegisterIconsOptions = {},
): RegisteredIcon | undefined {
  void version.value;
  return tableOf(options).get(name);
}

/** 读已注册的图标标记；没有则返回 undefined */
export function getIconMarkup(name: string, options: RegisterIconsOptions = {}): string | undefined {
  return getIcon(name, options)?.body;
}

/** 已注册的全部图标名，按字典序。用于「我加了哪些」这类查询。 */
export function listIcons(options: RegisterIconsOptions = {}): string[] {
  void version.value;
  return [...tableOf(options).keys()].sort();
}
