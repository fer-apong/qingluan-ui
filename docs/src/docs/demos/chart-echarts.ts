/* ============================================================
   图表运行时 · ECharts 注册
   ------------------------------------------------------------
   ⚠️ 这个模块**只能被动态 import**（见 chart-runtime.ts）。
      静态引入它会让 17 个文档站页面全部下载 ECharts。

   ⚠️ 这里必须用**具名导入**，不能写 `import * as charts from
      "echarts/charts"`。命名空间对象会让打包器无法摇树 —— 实测同一份
      注册表，命名空间写法产出约 1.1 MB（地图解析、自定义图形全被拖进来），
      具名写法约 580 KB 原始体积，差近一倍。

   只注册演示用到的东西，同时给页面上的可复制代码当范例：
   按需注册是 ECharts 官方推荐的最小体积做法。
   ============================================================ */

import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart } from "echarts/charts";
import {
  AriaComponent,
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import VChart from "vue-echarts";

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  /* AriaComponent 必须显式注册：漏掉时 aria 选项被静默忽略，
     容器上既没有 role="img" 也没有描述，而画面完全正常。 */
  AriaComponent,
  CanvasRenderer,
]);

export { VChart };
