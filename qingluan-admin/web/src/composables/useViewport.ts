import { ref } from "vue";

/* ============================================================
   useViewport —— 视口断点（单例）
   ------------------------------------------------------------
   表格行操作的形态开关：≥1280px 大屏直出动作按钮，<1280px
   中屏收敛 ⋮。1280 口径的依据：一屏密度优先的 1440 笔记本
   （主流办公设备）落在直出档；半屏 / 分屏 / 老屏进中屏档。

   模块级单例：监听器常驻（admin SPA 生命周期 = 应用生命周期），
   多个页面共用同一份状态，不随组件卸载反复绑定。
   ============================================================ */

const mq = matchMedia("(min-width: 1280px)");
const isWide = ref(mq.matches);

mq.addEventListener("change", (e) => {
  isWide.value = e.matches;
});

export function useViewport() {
  return { isWide };
}
