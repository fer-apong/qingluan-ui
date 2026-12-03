/* ============================================================
   图表运行时 · 按需加载
   ------------------------------------------------------------
   ⚠️ 这个文件的存在本身是一条硬约束：**echarts 不能静态 import**。

   文档站是 18 个页面共用一份入口（docs/src/docs/main.ts），静态引入
   echarts 会让每个页面都下载约 200 KB gzip —— 包括从不看图表的人。
   这里只写一个动态 import，Vite 会切出独立 chunk，只有图表演示真正
   挂载时才去取。

   ⚠️ 漏了这一条不会报错：构建照常成功、页面照常工作，只是全站变慢。
      所以这里宁可多写一行注释，也不把 import 提到顶层。

   ⚠️ 真正的注册表在 chart-echarts.ts，那个文件用了具名导入。
      写在这个文件里也可以，但 import() 的目标必须是另一个模块 ——
      否则本文件自己就成了「被静态引入的那一个」。
   ============================================================ */

import type { Component } from "vue";

export interface ChartRuntime {
  /** vue-echarts 的图表组件 */
  VChart: Component;
}

let loading: Promise<ChartRuntime> | null = null;

/** 取图表运行时。三次调用共用同一个 Promise —— 三个演示岛只下载一次。 */
export function loadChartRuntime(): Promise<ChartRuntime> {
  if (!loading) {
    loading = import("./chart-echarts").then(
      (mod) => ({ VChart: mod.VChart as Component }),
      (error: unknown) => {
        /* 加载失败时复位，下次挂载还能重试；
           否则一次网络抖动会让图表区永久空白。 */
        loading = null;
        throw error;
      },
    );
  }
  return loading;
}
