import { BRAND_ICON_PATHS, UI_ICON_PATHS } from "../../icons/data.generated";

/* ============================================================
   图标注册表 —— 在自己项目里加图标，不用改依赖包
   ─────────────────────────────────────────────────────────
   精选集是 400 个，不够用时有两种加法：

     ① 在规范仓库里加（会进包，所有使用方共享）
        node scripts/build-icons.mjs --add=xxx
        node scripts/build-icon-data.mjs
        npm run build

     ② 在自己项目里加（只影响本项目，重装依赖不丢）
        registerIcons({ 'my-logo': '<path d="…"/>' })
        在应用根组件 setup 里同步调用一次。

   ② 的图标数据写在你的项目源码里，所以 node_modules 被替换、
   升级、重装都不影响它。这也是这一层存在的原因。

   ⚠️ 传入的是「符号内部标记」，不是 data URI、也不是文件路径。
      直接抄 Tabler / Simple Icons 里 <symbol> 里的内容即可，
      但要去掉 stroke-width —— 否则会压过 CSS 的描边控制。
   ============================================================ */

export interface RegisterIconsOptions {
  /** true 时写进品牌表（填充渲染），默认写界面表（描边） */
  brand?: boolean;
}

/**
 * 注册额外的图标。同名会覆盖内置图标。
 *
 * ```ts
 * import { registerIcons } from 'ui-standards'
 *
 * registerIcons({
 *   'my-logo': '<path d="M4 4h16v16H4z" fill="currentColor"/>',
 * })
 *
 * registerIcons({
 *   'my-brand': '<path d="…" fill="currentColor"/>',
 * }, { brand: true })
 * ```
 */
export function registerIcons(
  icons: Record<string, string>,
  options: RegisterIconsOptions = {},
): void {
  const table = options.brand ? BRAND_ICON_PATHS : UI_ICON_PATHS;
  for (const [name, markup] of Object.entries(icons)) {
    if (typeof markup !== "string" || !markup.trim()) continue;
    table[name] = markup;
  }
}

/** 查某个图标是否已注册（内置 + 你注册的） */
export function hasIcon(name: string, options: RegisterIconsOptions = {}): boolean {
  const table = options.brand ? BRAND_ICON_PATHS : UI_ICON_PATHS;
  return Object.prototype.hasOwnProperty.call(table, name);
}

/** 读已注册的图标标记；没有则返回 undefined */
export function getIconMarkup(name: string, options: RegisterIconsOptions = {}): string | undefined {
  const table = options.brand ? BRAND_ICON_PATHS : UI_ICON_PATHS;
  return table[name];
}
