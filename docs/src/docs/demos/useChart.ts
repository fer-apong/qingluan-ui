/* ============================================================
   图表演示 · 共用的挂载外壳
   ------------------------------------------------------------
   三处演示（柱状 / 深色折线 / 卡片内组合）只差 option 与舞台，
   主题、字体、重绘这些「每个使用方都会写错一遍」的部分在这里做一次。

   四条内部行为，对应 charts.html 里写明的约束：

   ① **字体就绪后才初始化。** canvas 画完不会因为字体加载而自动重绘
      （实测：字体就绪前后同一段文字的像素差为 0，而 measureText 从
      180 变成 217.86 —— 字体确实生效了，只是没重画）。先初始化等于
      把回退字体的字形度量永久画进图里；setTheme 只能换颜色，换不了
      已经画好的字形。

   ② **主题变了走 setTheme，不销毁重建。** ECharts 6 的 setTheme 会重建
      模型并保留交互状态；重建实例会丢选中态并闪一帧空白。

   ③ **减少动效时关掉动画。** `tokens.css` 的全局 `animation-duration`
      兜底只作用于 CSS 动画，ECharts 的动画画在 canvas 里，CSS 一条都
      拦不住（与 UiCarousel 同一条判例：动效是表现，状态推进是契约）。

   ④ **主题对象每次重算，不缓存。** 换预置主色时变量的值本身变了，
      缓存一份就等于换肤不生效。
   ============================================================ */

import { computed, onBeforeUnmount, onMounted, ref, shallowRef, type Component } from "vue";
import { buildChartTheme, motionAllowed, watchTheme } from "./chart-theme";
import { loadChartRuntime } from "./chart-runtime";

/**
 * 挂载一个图表。返回的 ref 交给模板。
 *
 * @param buildOption 返回 ECharts option 的函数。它应当**只**依赖
 *                    演示自己的数据 —— 主题与动画开关由这里统一叠加，
 *                    写进 option 里会在换肤时被旧值压回去。
 */
export function useChart(buildOption: () => Record<string, unknown>) {
  const host = ref<HTMLElement | null>(null);
  const VChart = shallowRef<Component | null>(null);
  const theme = shallowRef<Record<string, unknown>>({});
  const ready = ref(false);
  const failed = ref(false);

  let stopWatchTheme: (() => void) | null = null;

  /* option 只在这里求值一次。若每次渲染都新建对象，vue-echarts 的
     option 监听会认为「变了」，在换肤时再跑一遍 setOption —— 动画会
     重播一遍。 */
  const option = computed(() => ({
    animation: motionAllowed(),
    animationDuration: 400,
    ...buildOption(),
  }));

  function refreshTheme(): void {
    if (!host.value) return;
    theme.value = buildChartTheme(host.value);
  }

  onMounted(async () => {
    const el = host.value;
    if (!el) return;

    /* 字体没就绪时先不画。没有 document.fonts 的环境直接放行，
       不为了一个观感问题阻塞渲染。 */
    try {
      await document.fonts?.ready;
    } catch {
      /* 字体加载失败不该让图表整块消失 */
    }

    try {
      const runtime = await loadChartRuntime();
      VChart.value = runtime.VChart;
    } catch (error) {
      failed.value = true;
      console.warn("[docs] 图表运行时加载失败", error);
      return;
    }

    /* 两个 await 之间组件可能已被卸载（软导航切页） */
    if (!host.value) return;

    refreshTheme();
    ready.value = true;

    /* 深浅 / 主色变化时重算主题。vue-echarts 监听 theme 的深度变化，
       会调 setTheme 重建模型并保留交互状态。 */
    stopWatchTheme = watchTheme(refreshTheme);
  });

  onBeforeUnmount(() => {
    stopWatchTheme?.();
    stopWatchTheme = null;
  });

  return { host, VChart, theme, ready, failed, option };
}
