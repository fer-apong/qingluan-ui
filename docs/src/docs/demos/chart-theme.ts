/* ============================================================
   图表演示 · 令牌 → ECharts 主题
   ------------------------------------------------------------
   这一份是 charts.html 上那段「可复制代码」的真实来源，演示岛直接
   调它渲染 —— 演示与代码同源（DEVELOPMENT.md §2）。

   为什么需要这么一层：

   ① **ECharts 认不了 CSS 变量。** 实测 canvas 下 `itemStyle.color:
      "var(--chart-1)"` 画出来是默认灰（像素 84,85,90），SVG 下同一个值
      直接 `fill="none"`（图形消失），两种渲染器都不报错。所以必须用
      getComputedStyle 把变量读成十六进制再交给 ECharts。

   ② **色板不能用 ECharts 的默认值。** 默认九色压白卡片的对比度是
      4.47 / 1.66 / 7.44 / 2.12 / 2.73 / 1.46 / 2.91 / 5.26 / 2.33 ——
      九个里六个低于图形对象要求的 3:1（WCAG 1.4.11）。这里用一组
      固定色相、浅深两套都过 4.5:1 的值。

   ③ **字体要显式传。** ECharts 默认字体在 Windows 上是「Microsoft
      YaHei」、其他平台是 sans-serif，与本库的 Geist → 苹方 → 思源
      不是一套。而 canvas 在字体加载完成后**不会自动重绘**（实测：
      字体就绪前后同一段文字的像素差为 0），所以初始化前必须等
      `document.fonts.ready`，否则图表里是回退字体画出来的字。

   ④ **深浅色的依据是 DOM 属性，不是 useTheme()。** useTheme() 的
      各实例之间不同步（它只监听系统偏好，没有 storage / 自定义事件），
      所以这里直接观察 <html> 的 data-theme 与 data-brand —— 换预置
      主题走的是 data-brand 并且会派发 brandchange，两个都要看。
      跟随系统时 data-theme 是被**移除**的，观察属性收不到系统切换，
      因此另挂一条 matchMedia 监听。
   ============================================================ */

/** 浅色色板 —— 压白卡片 4.62–5.24:1 */
const PALETTE_LIGHT = [
  "#1f74bf", // 蓝
  "#b54b41", // 橙
  "#7f5bb6", // 紫
  "#00837e", // 青
  "#a54c8b", // 品红
  "#867000", // 橄榄
];

/** 深色色板 —— 压卡片 #2c2e2f 5.60–6.25:1 */
const PALETTE_DARK = [
  "#6db0f4",
  "#ed8c80",
  "#b699eb",
  "#2ac3bb",
  "#dd8cc3",
  "#c3aa48",
];

export type ChartMode = "light" | "dark";

/**
 * 当前生效的深浅。与 tokens.generated.css 的选择器一一对应。
 *
 * @param el 可选的参照元素。图表放进局部深色区块（`.dark-panel` 上挂
 *           `data-theme="dark"`）时，它继承到的是深色令牌，而
 *           `documentElement` 上还是浅色 —— 只读根部会把这类图表判成浅色，
 *           画出来是白底深字的颜色配在深底上。
 */
export function currentMode(el?: Element | null): ChartMode {
  const scoped = el?.closest('[data-theme="dark"], [data-theme="light"]');
  const attr =
    scoped?.getAttribute("data-theme") ??
    document.documentElement.getAttribute("data-theme");
  if (attr === "dark") return "dark";
  if (attr === "light") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** 读一个令牌的实际值。读不到时返回空串 —— 由调用方决定怎么兜底。 */
function token(el: Element, name: string): string {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

/** 把 `1px solid #ededed` 这类简写里的颜色单独取出来（ECharts 要的是颜色）。 */
function colorOf(shorthand: string, fallback: string): string {
  if (!shorthand) return fallback;
  const hit = shorthand.match(/#[0-9a-f]{3,8}|rgba?\([^)]*\)|oklch\([^)]*\)/i);
  return hit ? hit[0] : shorthand;
}

/**
 * 按页面当前令牌生成 ECharts 主题对象。
 *
 * @param el 读令牌的参照元素。用图表**容器**而不是 documentElement：
 *           图表放进 `.dark-panel` 这类局部深色区块时，容器上的变量
 *           才是它真正继承到的值（实测内层 data-theme="dark" 的
 *           容器能正确拿到深色令牌，而 :root 还是浅色值）。
 */
export function buildChartTheme(el: Element): Record<string, unknown> {
  const dark = currentMode(el) === "dark";
  const text = token(el, "--text-secondary") || (dark ? "#c2c2c2" : "#6b6b6b");
  const heading = token(el, "--text-heading") || (dark ? "#f4f4f4" : "#0a0a0a");
  const body = token(el, "--text-body") || (dark ? "#d9d9d9" : "#262626");
  const card = token(el, "--surface-card") || (dark ? "#2c2e2f" : "#ffffff");
  const split = colorOf(token(el, "--border-subtle"), dark ? "rgba(255,255,255,0.10)" : "#ededed");
  const axis = colorOf(token(el, "--border-default"), dark ? "rgba(255,255,255,0.18)" : "#d9d9d9");
  const font = token(el, "--font-sans") || "sans-serif";

  const axisCommon = {
    axisLine: { lineStyle: { color: axis } },
    axisTick: { lineStyle: { color: axis } },
    axisLabel: { color: text, fontSize: 12 },
    splitLine: { lineStyle: { color: split } },
    nameTextStyle: { color: text, fontSize: 12 },
  };

  return {
    color: dark ? PALETTE_DARK : PALETTE_LIGHT,
    /* 背景交给页面：图表通常放在卡片里，画一块底色会露出矩形边界，
       与卡片的圆角与内边距对不上。 */
    backgroundColor: "transparent",
    textStyle: { fontFamily: font, fontSize: 12, color: text },

    title: {
      textStyle: { color: heading, fontSize: 14, fontWeight: 600 },
      subtextStyle: { color: text, fontSize: 12 },
    },
    legend: {
      textStyle: { color: text, fontSize: 12 },
      inactiveColor: dark ? "rgba(255,255,255,0.30)" : "#c2c2c2",
      itemWidth: 12,
      itemHeight: 8,
      icon: "roundRect",
    },
    tooltip: {
      backgroundColor: card,
      borderColor: split,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: body, fontSize: 12 },
      /* ⚠️ ECharts 把 tooltip 的 z-index 写死成 9999999（源码里的
         gCssText），而本库最高一档 --z-toast 是 130 —— 不覆盖的话
         一个图表提示会盖住 Toast 与模态框。这里从令牌减出来，
         不新造数字。
         ⚠️ 值是字符串拼进 style.cssText，calc() 能正常求值
         （实测 computed z-index = 125）。 */
      extraCssText: "z-index: calc(var(--z-modal) + 5);",
      axisPointer: {
        lineStyle: { color: axis },
        crossStyle: { color: axis },
        label: { backgroundColor: dark ? "#4b4e4e" : "#4a4a4a" },
      },
    },

    categoryAxis: axisCommon,
    valueAxis: axisCommon,
    logAxis: axisCommon,
    timeAxis: axisCommon,

    line: {
      symbolSize: 6,
      lineStyle: { width: 2 },
      smooth: false,
    },
    bar: {
      barMaxWidth: 28,
      itemStyle: { borderRadius: [4, 4, 0, 0] },
    },
    pie: {
      itemStyle: { borderColor: card, borderWidth: 2 },
      label: { color: body },
    },
  };
}

/**
 * 观察主题变化，返回取消函数。
 *
 * 三件事都得盯：
 *   · data-theme  —— 手动切深浅色（UiDarkModeToggle）
 *   · data-brand  —— 换预置主色（UiBrandPicker / 预置主题）
 *   · 系统偏好     —— 跟随系统时 data-theme 被移除，属性观察收不到
 *
 * @param onChange 变化后调用。回调里自己重建主题并 setTheme。
 */
export function watchTheme(onChange: () => void): () => void {
  let disposed = false;
  const root = document.documentElement;

  const observer = new MutationObserver(() => {
    if (!disposed) onChange();
  });
  observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-brand"] });

  /* 预置主色切换会派发 brandchange，但 data-brand 本身也会变 ——
     上面那条已经覆盖。这里额外听一次是为了「同一预置重复选中」这类
     属性没变、变量却重新注入的情况。 */
  const onBrand = () => {
    if (!disposed) onChange();
  };
  document.addEventListener("brandchange", onBrand);

  const query = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (!disposed) onChange();
  };
  query.addEventListener("change", onSystem);

  return () => {
    disposed = true;
    observer.disconnect();
    document.removeEventListener("brandchange", onBrand);
    query.removeEventListener("change", onSystem);
  };
}

/** 减少动效时不画入场与过渡动画 —— CSS 的全局兜底管不到 canvas。 */
export function motionAllowed(): boolean {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
