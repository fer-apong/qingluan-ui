import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";

/* ============================================================
   useSticky —— 吸附状态检测
   ─────────────────────────────────────────────────────────
   为什么需要它：CSS 没有 `:stuck` 选择器，纯 CSS 无法知道
   一个 sticky 元素「现在是不是已经吸住了」。而绝大多数设计
   都要在吸住后换样式（加阴影、缩高度、显示 logo）。

   做法：在元素前插一个 1px 的哨兵，用 IntersectionObserver
   观察它是否离开视口顶部；离开即表示元素已吸附。

   ⚠️ 哨兵必须是普通（非 fixed）元素。fixed 元素永远在视口内，
      observer 要么一直触发要么永不触发 —— 这一点在「实现要点」
      页第 08 节记录过，是别人踩过的坑。

   ⚠️ sticky 在任一祖先有 overflow: hidden/auto/scroll 时失效。
      这里附带检测，开发期打印警告并指出是哪个祖先。

   SSR：所有 DOM 操作在 onMounted 之后。
   ============================================================ */

export interface UseStickyReturn {
  /** 是否已吸附 */
  stuck: Ref<boolean>;
  /** 找到的第一个会让 sticky 失效的祖先（无则为 null） */
  blockingAncestor: Ref<HTMLElement | null>;
}

export function useSticky(target: Ref<HTMLElement | null | undefined>): UseStickyReturn {
  const stuck = ref(false);
  const blockingAncestor = ref<HTMLElement | null>(null);

  let observer: IntersectionObserver | null = null;
  let sentinel: HTMLElement | null = null;

  /** 找出会让 sticky 失效的 overflow 祖先 */
  function findBlockingAncestor(el: HTMLElement): HTMLElement | null {
    let node = el.parentElement;
    while (node && node !== document.body) {
      const { overflow, overflowY } = getComputedStyle(node);
      const blocks = [overflow, overflowY].some((v) => v === "hidden" || v === "auto" || v === "scroll");
      if (blocks) return node;
      node = node.parentElement;
    }
    return null;
  }

  onMounted(() => {
    const el = target.value;
    if (!el) return;

    blockingAncestor.value = findBlockingAncestor(el);
    if (blockingAncestor.value) {
      console.warn(
        "[ui-standards] useSticky: sticky 已失效 —— 祖先元素有 overflow: hidden/auto/scroll。",
        "阻塞元素：",
        blockingAncestor.value,
      );
    }

    sentinel = document.createElement("div");
    sentinel.style.cssText = "position:absolute;top:0;left:0;width:1px;height:1px;pointer-events:none;";
    sentinel.setAttribute("aria-hidden", "true");

    // 哨兵放在目标前面同一父级内，这样它随内容一起滚动
    el.parentElement?.insertBefore(sentinel, el);

    observer = new IntersectionObserver(
      ([entry]) => {
        // 哨兵离开视口 = 目标已经吸住
        stuck.value = entry ? !entry.isIntersecting : false;
      },
      { rootMargin: "0px", threshold: 0 },
    );
    observer.observe(sentinel);
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
    sentinel?.remove();
    sentinel = null;
  });

  return { stuck, blockingAncestor };
}
