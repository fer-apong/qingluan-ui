import { ref, type Ref } from "vue";

/* ============================================================
   图标 sprite 路径 —— 已废弃，仅为兼容保留
   ─────────────────────────────────────────────────────────
   v1.5.2 起 UiIcon 不再通过 <use href="sprite.svg#id"> 引用图标，
   而是把符号内容直接渲染进 DOM（原因见 UiIcon.vue 顶部注释）。

   于是「sprite 放在哪个 URL」这个问题不再存在，这两个函数也失去
   了作用。保留导出是因为公共 API 在 v1.3.1 已冻结 —— 直接删除会让
   使用方的 import 立刻报错。它们现在是无操作的空壳，按原签名调用
   不会中断，也不产生任何效果。

   需要移除时走主版本号递增。

   ⚠️ 不要在新代码里调用它们。
   ============================================================ */

let warned = false;

function warnOnce(): void {
  if (warned) return;
  warned = true;
  if (typeof console !== "undefined") {
    console.warn(
      "[ui-standards] provideIconSprite / useIconSprite 已废弃且不再生效：" +
        "UiIcon 已内置图标数据，无需指定路径。可以安全删除这次调用。",
    );
  }
}

/** @deprecated 图标已内置，无需指定路径。保留仅为兼容旧代码。 */
export function provideIconSprite(_path: string): void {
  warnOnce();
}

/** @deprecated 图标已内置。返回空串仅为兼容旧代码。 */
export function useIconSprite(): Ref<string> {
  warnOnce();
  return ref("");
}
