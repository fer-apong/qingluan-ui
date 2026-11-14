<template>
  <!-- KPI 卡：典型仪表盘用法。点「重新播放」再看一遍动画 -->
  <div v-if="variant === 'kpi'" class="kpi">
    <div class="kpi-shell">
      <div class="card card--pad">
        <div class="kpi-card">
          <p class="kpi-card__label">本月销售额</p>
          <p class="kpi-card__value">
            <span class="kpi-card__unit">¥</span>
            <UiNumberAnimation :key="kpiRound" :from="0" :to="1248000" label="本月销售额" />
          </p>
          <p class="kpi-card__meta">较上月 +12.4%</p>
        </div>
      </div>
    </div>
    <button type="button" class="btn btn--outline btn--sm" @click="kpiRound += 1">
      重新播放
    </button>
  </div>

  <!-- 百分比：precision + 单位放在外面 -->
  <div v-else-if="variant === 'percent'" class="kpi">
    <div class="kpi-shell">
      <div class="card card--pad">
        <div class="kpi-card">
          <p class="kpi-card__label">任务完成率</p>
          <p class="kpi-card__value">
            <UiNumberAnimation :key="percentRound" :from="0" :to="96.4" :precision="1" />
            <span class="kpi-card__unit">%</span>
          </p>
          <!-- 进度条自己不滚，用同一个目标值直接定宽 -->
          <div class="kpi-bar" aria-hidden="true"><span :style="{ width: '96.4%' }" /></div>
        </div>
      </div>
    </div>
    <button type="button" class="btn btn--outline btn--sm" @click="percentRound += 1">
      重新播放
    </button>
  </div>

  <!-- 金额：formatter 接管格式，币种与小数位由业务决定 -->
  <div v-else-if="variant === 'currency'" class="kpi">
    <div class="kpi-shell">
      <div class="card card--pad">
        <div class="kpi-card">
          <p class="kpi-card__label">客单价</p>
          <p class="kpi-card__value">
            <UiNumberAnimation :key="currencyRound" :from="0" :to="386.5" :formatter="formatCny" />
          </p>
          <p class="kpi-card__meta">formatter 拿到的永远是数字，格式完全由你决定</p>
        </div>
      </div>
    </div>
    <button type="button" class="btn btn--outline btn--sm" @click="currencyRound += 1">
      重新播放
    </button>
  </div>

  <!-- 静态数字：不传 from 就不播 —— 仪表盘上大多数数字应该是这一种 -->
  <div v-else-if="variant === 'static'" class="kpi-grid">
    <div class="card card--pad">
      <div class="kpi-card">
        <p class="kpi-card__label">累计用户</p>
        <p class="kpi-card__value"><UiNumberAnimation :to="84213" /></p>
      </div>
    </div>
    <div class="card card--pad">
      <div class="kpi-card">
        <p class="kpi-card__label">待处理工单</p>
        <p class="kpi-card__value"><UiNumberAnimation :to="37" /></p>
      </div>
    </div>
    <div class="card card--pad">
      <div class="kpi-card">
        <p class="kpi-card__label">平均响应</p>
        <p class="kpi-card__value">
          <UiNumberAnimation :to="2.4" :precision="1" /><span class="kpi-card__unit">h</span>
        </p>
      </div>
    </div>
  </div>

  <!-- 数字变化：目标值在动画中改了，从当前值接到新目标 -->
  <div v-else-if="variant === 'change'" class="kpi">
    <div class="kpi-shell">
      <div class="card card--pad">
        <div class="kpi-card">
          <p class="kpi-card__label">在线人数（每秒刷新）</p>
          <p class="kpi-card__value">
            <UiNumberAnimation :to="online" :from="1200" :duration="600" />
          </p>
          <p class="kpi-card__meta">目标值变了：动画中从当前值接到新目标，不回到起点</p>
        </div>
      </div>
    </div>
    <div class="kpi-actions">
      <button type="button" class="btn btn--outline btn--sm" @click="bump(180)">涨到更高</button>
      <button type="button" class="btn btn--outline btn--sm" @click="bump(-260)">降到更低</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiNumberAnimation } from "@/vue";

defineProps<{ variant: string }>();

const kpiRound = ref(0);
const percentRound = ref(0);
const currencyRound = ref(0);

/* 用 Intl 做货币格式。⚠️ 实例建在外面：formatter 每帧都会被调用，
   在里面 new Intl.NumberFormat 会把插值本身的开销比下去。 */
const cny = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
});
const formatCny = (value: number) => cny.format(value);

/* 目标值变化演示：从一个稳定的起点开始，每次点按钮把目标推远 */
const online = ref(1200);

function bump(delta: number): void {
  online.value = Math.max(0, online.value + delta);
}
</script>

<style scoped>
/* 舞台：只负责竖排与间距，类名带 kpi 前缀，不进任何示例代码。 */
.kpi {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}
/* 下面这些类与组件页示例代码里写的完全一致 —— 示例教的就是这几行 CSS。
   ⚠️ .card 只负责外观（底色、边框、圆角、内边距），宽度与竖排写在
      内层。演示样式不许改发布类的任何属性，改了就说明示例在教错的写法。 */
.kpi-shell {
  width: min(320px, 100%);
}
.kpi-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  /* 不写死宽度：宽度由卡片所在栅格决定，位数由内容决定 */
  min-width: 0;
}
.kpi-card__label {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
/* 大数字的排版权在使用方这里：字号、字重都写在这一层，
   组件只负责让数字等宽（见 components.css 的 .number-anim）。 */
.kpi-card__value {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin: 0;
  /* 允许在极窄卡片里收缩，而不是把卡片撑破 */
  min-width: 0;
  font-size: var(--fs-h1);
  font-weight: var(--fw-bold);
  line-height: 1.1;
  color: var(--text-heading);
}
.kpi-card__unit {
  font-size: var(--fs-h4);
  font-weight: var(--fw-medium);
  color: var(--text-secondary);
}
.kpi-card__meta {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.kpi-bar {
  height: 6px;
  margin-top: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--surface-subtle);
  overflow: hidden;
}
.kpi-bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--action-primary);
  transition: width var(--motion-progress);
}
.kpi-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
/* ⚠️ 列宽下限不能用 160px：卡里是**可变的数字**，位数一变就撑破。
   实测「84,213」在 44px 字号下数字宽 150px，而 160px 列减掉内边距只剩
   148px —— 已经顶满；再多一位（1,248,000）直接溢出到相邻卡片。
   下限收到 200px，并给数值行 min-width: 0，极窄时才能收缩。 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
  gap: var(--space-3);
  max-width: 720px;
}
</style>
