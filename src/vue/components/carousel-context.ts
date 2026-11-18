import type { InjectionKey, Ref } from "vue";

/** 一张 slide 在「可见区间」里的位置。组件算好之后交给每一张。 */
export interface CarouselSlotScope {
  /** 这一张在数据里的序号，从 0 开始 */
  index: number;
  /** 是否是当前那张（`perView > 1` 时指「第一张可见的」） */
  active: boolean;
  /** 与当前位置的距离（有符号，可以为负）。写自定义过渡效果用它 */
  distance: number;
}

export interface CarouselContext {
  /** 当前位置（已按范围钳过） */
  current: Ref<number>;
  /** 实际生效的每屏张数（容器宽度与 perView 取小） */
  perView: Ref<number>;
  /** 总张数 */
  count: Ref<number>;
  /** 结构变化计数。每张收到后重新从 DOM 读自己的序号 */
  revision: Ref<number>;
  /** 当前的效果 */
  effect: Ref<"slide" | "fade" | "card">;
  /**
   * 是否环形（卡片模式且 loop 为真时才有意义）。
   *
   * ⚠️ 卡片模式的距离要按环形算：首尾相邻，所以一开始左右都露一张。
   *    这是「卡片效果不回卷」那条旧结论被推翻的地方 —— 逐张定位
   *    本身就能环形，不需要克隆节点，也就不存在克隆带来的
   *    aria 与焦点重复。
   */
  circular: Ref<boolean>;
  /** 某一张挂载 / 卸载时通知父组件重算张数 */
  notify: () => void;
}

/* UiCarousel 与 UiCarouselItem 之间只传这六个值，不传翻页方法：
   翻页由父组件的箭头、指示点与键盘处理，item 不承担控制职责，
   也就不需要反向依赖 —— 那是最容易长成循环引用的地方。 */
export const CAROUSEL_KEY: InjectionKey<CarouselContext> = Symbol("ui-carousel");

/** slide 的类名。父组件数张数、item 找自己的序号都靠它。 */
export const SLIDE_CLASS = "carousel__slide";

/**
 * 一张 slide 在同一父元素下所有 slide 里的序号（从 0 开始）。
 *
 * ⚠️ 序号只能从 DOM 位置取，不能由 props 传：使用方在中间插一张时
 *    不该回去改后面所有的 index，而 `v-for` / `v-if` 生成的顺序
 *    只有渲染完才知道。
 * ⚠️ 找不到时返回 -1，调用方必须当成「还没就位」处理 ——
 *    返回 0 会让第一张在首帧被当成自己。
 */
export function slideIndexOf(el: Element | null): number {
  const siblings = el?.parentElement?.children;
  if (!siblings) return -1;
  let n = 0;
  for (const child of Array.from(siblings)) {
    if (!child.classList.contains(SLIDE_CLASS)) continue;
    if (child === el) return n;
    n++;
  }
  return -1;
}

/** 同一个父元素下有多少张 slide。 */
export function slideCount(el: Element | null): number {
  let n = 0;
  for (const child of Array.from(el?.children ?? [])) {
    if (child.classList.contains(SLIDE_CLASS)) n++;
  }
  return n;
}