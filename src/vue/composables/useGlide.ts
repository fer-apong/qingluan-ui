/* 挂载 / 卸载时机由调用方管理：在组件的 onMounted（nextTick 之后）调用
   attachGlide，onBeforeUnmount 里调 handle.detach()。这里不注册生命周期
   钩子 —— 在别的 onMounted 回调里调用本函数时，活动实例已不存在，
   钩子注册会静默失效。 */

/* ============================================================
   useGlide —— 滑块家族的当前项指示器
   ------------------------------------------------------------
   成员：UiSideNav（大）/ UiTabs pill 变体（中）/ UiSegmented（小）。
   机制：一个绝对定位的胶囊元素挂在定位容器里，激活项变化时测量新
   位置，用 CSS transition 滑过去（FLIP 式两步定位）：
     · 只动 transform（合成器动画）与 width/height（胶囊自身布局），
       严禁过渡 left/top —— 布局属性逐帧重排是卡顿的根因（走查实测）
     · 缓动用减速曲线（接近目标渐停），无形变、无拉长、无回弹
       —— 形变弹动经走查对照后放弃（维护者裁定，见 12-09 存档）
     · 时长随距离插值，钳制在 200–300ms（动效红线：入场 ≤ 300ms）
   行为规约：
     · 同级滑、跨层切 —— mayAnimate 返回 false 即跳切
     · 结构运动优先 —— 展开 / 收起 / 形态切换后调 move(false) 跳切，
       绝不与滑行叠加
     · 可中断重定向 —— 连点时 CSS transition 自动从当前插值位置
       重新过渡，是原生行为，无需额外处理
     · 「减少动效」—— 一律跳切（全局兜底已把时长压到瞬时，这里
       再跳切一层，不依赖运行环境的动画实现）
   环境兜底（SSR / happy-dom）：无 window、无 ResizeObserver 时退化为
   直接定位 —— 功能不受损，只是不滑。
   ============================================================ */

export interface GlideOptions {
  /** 取定位容器。指示器是它的直接子元素，随容器内容滚动 */
  getContainer(): HTMLElement | null;
  /**
   * 目标选择器，按优先级在容器内尝试。
   * 文档顺序可能让父级先于子级命中（SideNav 的父级也带 --active），
   * 需要区分父子时按优先级给多条。
   */
  selectors: string[];
  /** 指示器元素类名（造型写在各家族成员的样式里） */
  pillClass: string;
  /** 返回 false 时不播滑行动画（跨层级、结构性场景）；不传则总是滑 */
  mayAnimate?(from: Element, to: Element): boolean;
  /** 目标在滚动容器视口外时，用最小距离把它滚进来（只动容器自己） */
  followScroll?: boolean;
  /**
   * 胶囊到位回调：滑行结束（或跳切落位）时触发。配合「语义立即、
   * 视觉滞后」的选择态——语义（aria）点击即更新，视觉选中样式等
   * 胶囊到位才交给目标项，避免「目标先变色、滑块再压过去」的重影。
   */
  onArrive?: () => void;
}

export interface GlideHandle {
  /** animate=false：跳切。结构变化后必须用它，不与滑行叠加 */
  move(animate?: boolean): void;
  detach(): void;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/* 减速曲线：极致黏——前 10% 时间冲完绝大部分路程，
   剩余时间几乎全程贴着目标缓缓蹭入 */
const DECEL_EASING = "cubic-bezier(0.05, 0.9, 0.06, 1)";

export function attachGlide(options: GlideOptions): GlideHandle {
  const { getContainer, selectors } = options;
  let pill: HTMLElement | null = null;
  let prev: Element | null = null;
  let lastPos: { x: number; y: number; w: number; h: number } | null = null;
  let observer: ResizeObserver | null = null;
  let arriveTimer: ReturnType<typeof setTimeout> | null = null;

  function clearArrive(): void {
    if (arriveTimer !== null) {
      clearTimeout(arriveTimer);
      arriveTimer = null;
    }
  }

  /* 目标查找：按优先级试选择器，跳过不可见的命中（offsetHeight 0）。
     ⚠️ 形态切换（full→mini）会把叶子项重构进浮层：主选择器查得到
     元素但不可见、甚至整条消失——此时必须落给下一条选择器（浮层
     触发器），全部不可见才算退场。此前 ResizeObserver 只认第一条
     选择器，mini 化后叶子消失，观察器每次空转，胶囊冻在旧几何上
     ——轨道横滚条与「半截青块」的根因（2026-12-22 实测：
     对照观察器 25 次点火、胶囊 0 次重测）。 */
  function findTarget(c: HTMLElement): HTMLElement | null {
    for (const selector of selectors) {
      const el = c.querySelector<HTMLElement>(selector);
      if (el && el.offsetHeight > 0) return el;
    }
    return null;
  }

  function arrive(): void {
    clearArrive();
    options.onArrive?.();
  }

  function move(animate = false): void {
    const c = getContainer();
    if (!c || !pill) return;

    const target = findTarget(c);
    /* 目标不存在（浮层收起、hidden 态、列表为空）→ 指示器退场。
       故意不改 prev：目标回来时还能从旧位置接着滑。 */
    if (!target) {
      pill.style.opacity = "0";
      clearArrive();
      return;
    }

    const from = prev;
    const cRect = c.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const targetX = tRect.left - cRect.left + c.scrollLeft;
    const targetY = tRect.top - cRect.top + c.scrollTop;

    /* 旧锚点必须还活着才能从它出发：软导航重建列表后旧元素可能
       已脱离文档，此时 getBoundingClientRect 全零，滑出去就是废片。 */
    const prevEl = from instanceof HTMLElement ? from : null;
    const prevAlive = !!prevEl && prevEl.isConnected && prevEl.offsetHeight > 0;
    const canSlide =
      animate &&
      !prefersReducedMotion() &&
      prevAlive &&
      from !== target &&
      (!options.mayAnimate || options.mayAnimate(prevEl as Element, target));

    /* 落位用 transform（合成器动画，不触发布局），尺寸用 width/height
       （绝对定位元素自身布局，开销仅限胶囊这一小块）。
       ⚠️ 严禁改回 left/top 过渡 —— 那是走查实测「卡顿不丝滑」的根因。 */
    const p = pill;
    const applyGeometry = (x: number, y: number, w: number, h: number): void => {
      p.style.transform = `translate(${x}px, ${y}px)`;
      p.style.width = `${w}px`;
      p.style.height = `${h}px`;
      lastPos = { x, y, w, h };
    };

    if (!canSlide) {
      /* 跳切：无过渡直接落位（结构运动优先，规约第 1 条）。
         跳切没有行程，视觉选中态同步跟上。 */
      pill.style.transition = "none";
      applyGeometry(targetX, targetY, tRect.width, tRect.height);
      void pill.offsetWidth; // 立即生效，恢复过渡
      pill.style.transition = "";
      pill.style.opacity = "1";
      prev = target;
      arrive();
    } else {
      /* 滑行：先把胶囊无过渡摆回旧位置，再开减速过渡滑向新几何。
         连点时浏览器自动从当前插值位置重新过渡 —— 可中断重定向
         是 CSS transition 的原生行为。 */
      const dist = lastPos
        ? Math.hypot(
            lastPos.x + lastPos.w / 2 - (targetX + tRect.width / 2),
            lastPos.y + lastPos.h / 2 - (targetY + tRect.height / 2),
          )
        : 0;
      /* 「黏」档位：时长给满，减速段尽兴；随距离自适应 */
      const duration = Math.round(Math.min(850, Math.max(600, 350 + dist * 1.2)));
      pill.style.transition = "none";
      applyGeometry(
        prevEl!.getBoundingClientRect().left - cRect.left + c.scrollLeft,
        prevEl!.getBoundingClientRect().top - cRect.top + c.scrollTop,
        prevEl!.getBoundingClientRect().width,
        prevEl!.getBoundingClientRect().height,
      );
      void pill.offsetWidth;
      pill.style.transition =
        `transform ${duration}ms ${DECEL_EASING}, ` +
        `width ${duration}ms ${DECEL_EASING}, height ${duration}ms ${DECEL_EASING}`;
      applyGeometry(targetX, targetY, tRect.width, tRect.height);
      pill.style.opacity = "1";
      prev = target;
      /* 到位回调与过渡同频：胶囊停稳，视觉选中态才交接 */
      clearArrive();
      if (options.onArrive) {
        arriveTimer = setTimeout(() => {
          arriveTimer = null;
          arrive();
        }, duration);
      }
    }

    /* 视口外目标：最小距离滚入。只动容器自己的 scrollTop / scrollLeft，
       绝不 scrollIntoView —— 那会把页面一起拽走（SideNav 滚动逻辑
       里有实测记录：当前项离得远时整页被拽下一屏）。 */
    if (options.followScroll) {
      const view = c.getBoundingClientRect();
      if (tRect.top < view.top) c.scrollTop -= view.top - tRect.top;
      else if (tRect.bottom > view.bottom) c.scrollTop += tRect.bottom - view.bottom;
      if (tRect.left < view.left) c.scrollLeft -= view.left - tRect.left;
      else if (tRect.right > view.right) c.scrollLeft += tRect.right - view.right;
    }
  }

  function attach(): void {
    const c = getContainer();
    if (!c || typeof document === "undefined") return;
    pill = document.createElement("span");
    pill.className = options.pillClass;
    pill.setAttribute("aria-hidden", "true");
    c.appendChild(pill);
    /* 容器尺寸变化 → 仅在「当前项几何真的变了」时跳切重定位。
       ⚠️ 不能无条件 move(false)：软导航换页的瞬间，右侧内容先删后插
          会让页面滚动条闪现/消失，容器宽度随之抖动，RO 在滑行途中
          被触发——无条件跳切等于把每一次滑行都掐死（走查实测）。 */
    if (typeof ResizeObserver === "function") {
      observer = new ResizeObserver(() => {
        const cc = getContainer();
        if (!cc || !lastPos) return;
        const target = findTarget(cc);
        if (!target) return;
        const cRect = cc.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        const x = tRect.left - cRect.left + cc.scrollLeft;
        const y = tRect.top - cRect.top + cc.scrollTop;
        const moved =
          Math.abs(lastPos.x - x) > 0.5 ||
          Math.abs(lastPos.y - y) > 0.5 ||
          Math.abs(lastPos.w - tRect.width) > 0.5 ||
          Math.abs(lastPos.h - tRect.height) > 0.5;
        if (moved) move(false);
      });
      observer.observe(c);
    }
    move(false);
  }

  function detach(): void {
    clearArrive();
    observer?.disconnect();
    observer = null;
    pill?.remove();
    pill = null;
    prev = null;
    lastPos = null;
  }

  attach();

  return { move, detach };
}
