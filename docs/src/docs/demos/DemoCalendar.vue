<template>
  <!-- 基础月历：只有公历 + 农历，没有业务内容 -->
  <div v-if="variant === 'basic'" class="cademo">
    <UiCalendar v-model="picked" @pick="onPick" />
    <p class="sub">选中：{{ picked || "（未选）" }}</p>
    <p v-if="pickInfo" class="sub">pick 事件带的农历：{{ pickInfo }}</p>
  </div>

  <!-- 节假日：法定假日标红（不含调休） -->
  <div v-else-if="variant === 'holiday'" class="cademo">
    <UiCalendar v-model="picked" @pick="onPick" />
    <p class="sub">红色是法定节假日（只标固定日期当天，不含调休）</p>
  </div>

  <!-- 年月跳转：点标题打开「年 + 十二月」面板 -->
  <div v-else-if="variant === 'picker'" class="cademo">
    <UiCalendar v-model="picked" @pick="onPick" />
    <p class="sub">点标题里的月份可以选择年月</p>
  </div>

  <!-- 周历：单周切片 -->
  <div v-else-if="variant === 'week'" class="cademo">
    <UiCalendar v-model="picked" view="week" @pick="onPick" />
    <p class="sub">选中：{{ picked || "（未选）" }}</p>
  </div>

  <!-- 农历开关：关掉后格子只留公历 -->
  <div v-else-if="variant === 'lunar-off'" class="cademo">
    <UiCalendar v-model="picked" :lunar="false" />
  </div>

  <!-- 禁用：周末不可选（预约、营业时间这类场景的最小写法） -->
  <div v-else-if="variant === 'disabled'" class="cademo">
    <UiCalendar v-model="picked" :is-disabled="isWeekend" @pick="onPick" />
    <p class="sub">周末不可选。选中：{{ picked || "（未选）" }}</p>
  </div>

  <!-- 周一 / 周日起始 -->
  <div v-else-if="variant === 'week-start'" class="cademo">
    <div class="cademo__pair">
      <div>
        <p class="sub">周一起始（默认）</p>
        <UiCalendar :model-value="fixed" />
      </div>
      <div>
        <p class="sub">周日起始</p>
        <UiCalendar :model-value="fixed" :week-starts-on="0" />
      </div>
    </div>
  </div>

  <!-- 菜谱一：日程。格子里塞条目数，满了给个点 -->
  <div v-else-if="variant === 'recipe-schedule'" class="cademo">
    <UiCalendar v-model="picked" @pick="onPick">
      <template #day="{ cell }">
        <span class="calendar__day">{{ cell.day }}</span>
        <span v-if="cell.lunar" class="calendar__lunar">{{ lunarLine(cell) }}</span>
        <span v-if="eventsOf(cell.iso)" class="cademo__dot" :title="`${eventsOf(cell.iso)} 条日程`" />
      </template>
    </UiCalendar>
    <p class="sub">选中：{{ picked || "（未选）" }}{{ picked && eventsOf(picked) ? ` · ${eventsOf(picked)} 条日程` : "" }}</p>
  </div>

  <!-- 菜谱二：预订 / 库存。没房的日子禁用 + 价格 -->
  <div v-else-if="variant === 'recipe-booking'" class="cademo">
    <UiCalendar v-model="picked" :is-disabled="(iso: string) => remaining(iso) === 0" @pick="onPick">
      <template #day="{ cell }">
        <span class="calendar__day">{{ cell.day }}</span>
        <span v-if="remaining(cell.iso) > 0" class="cademo__price">¥{{ priceOf(cell.iso) }}</span>
        <span v-else class="cademo__soldout">满</span>
      </template>
    </UiCalendar>
    <p class="sub">灰色为已满。选中：{{ picked || "（未选）" }}</p>
  </div>

  <!-- 菜谱三：热力图。用透明度表达强度，格子只留数字 -->
  <div v-else-if="variant === 'recipe-heatmap'" class="cademo">
    <UiCalendar :lunar="false" :model-value="fixed">
      <template #day="{ cell }">
        <span
          class="cademo__heat-cell"
          :class="{ 'cademo__heat-cell--blank': !cell.inMonth }"
          :style="{ '--heat': cell.inMonth ? heatOf(cell.iso) : 0 }"
        >
          <span class="calendar__day">{{ cell.day }}</span>
        </span>
      </template>
    </UiCalendar>
    <p class="sub">颜色越深表示当天提交越多（0–9）</p>
  </div>

  <!-- 键盘：说明 roving tabindex 的实际操作 -->
  <div v-else class="cademo">
    <UiCalendar v-model="picked" @pick="onPick" />
    <ul class="cademo__keys">
      <li><kbd>←</kbd> <kbd>→</kbd> 前后一天</li>
      <li><kbd>↑</kbd> <kbd>↓</kbd> 前后一周</li>
      <li><kbd>Home</kbd> <kbd>End</kbd> 行首 / 行尾</li>
      <li><kbd>PageUp</kbd> <kbd>PageDown</kbd> 上一页 / 下一页</li>
      <li><kbd>Enter</kbd> <kbd>Space</kbd> 选中</li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import UiCalendar from "../../../../src/vue/components/UiCalendar.vue";
import type { CalendarPickInfo } from "../../../../src/vue/components/UiCalendar.vue";

defineProps<{ variant?: string }>();

const picked = ref("");
const fixed = ref("2026-11-13");

/* pick 比 v-model 多的是农历 —— 这里把它念出来，读者才知道不用自己算 */
const pickInfo = ref("");

function onPick(info: CalendarPickInfo): void {
  const parts = [`${info.year} 年 ${info.month} 月 ${info.monthDay} 日`];
  /* 农历年写干支 —— 和组件详情条保持同一个口径 */
  if (info.lunar) {
    parts.push(`农历${info.lunar.ganzhi}年（${info.lunar.zodiac}）${info.lunar.monthName}${info.lunar.dayName}`);
  }
  if (info.term) parts.push(info.term);
  if (info.festival) parts.push(info.festival);
  pickInfo.value = parts.join(" · ");
}

/* ---------- 禁用：周末 ---------- */
function isWeekend(iso: string): boolean {
  const d = new Date(`${iso}T00:00:00`);
  const dow = d.getDay();
  return dow === 0 || dow === 6;
}

/* ---------- 菜谱一：日程 ---------- */
/* 固定的几条，按「离今天几天」铺开 —— 演示不依赖真实当前日期，
   但看起来像有真实数据。 */
const schedule = new Map<string, number>([
  ["2026-11-04", 2],
  ["2026-11-11", 5],
  ["2026-11-13", 3],
  ["2026-11-18", 1],
  ["2026-11-26", 4],
]);

function eventsOf(iso: string): number {
  return schedule.get(iso) ?? 0;
}

/* 插槽里第二行的权重必须与组件一致：节日 > 节气 > 初一月份 > 农历日。
   少写「初一月份」那一段，格子里的月份边界就消失了。 */
function lunarLine(cell: { festival: string | null; term: string | null; lunar: { day: number; monthName: string; dayName: string } | null }): string {
  if (cell.festival) return cell.festival;
  if (cell.term) return cell.term;
  if (!cell.lunar) return "";
  return cell.lunar.day === 1 ? cell.lunar.monthName : cell.lunar.dayName;
}

/* ---------- 菜谱二：预订 ---------- */
const stock = new Map<string, number>([
  ["2026-11-13", 0],
  ["2026-11-14", 0],
  ["2026-11-20", 2],
  ["2026-11-21", 0],
  ["2026-11-27", 4],
]);

function remaining(iso: string): number {
  /* 未登记的日子当作有房 —— 否则整月大片禁用，看不出这是「少量售罄」 */
  return stock.has(iso) ? (stock.get(iso) ?? 0) : 9;
}

function priceOf(iso: string): number {
  const d = new Date(`${iso}T00:00:00`);
  const dow = d.getDay();
  /* 周末贵一点，让格子里的数字不是一片相同 */
  return dow === 0 || dow === 6 ? 680 : 480;
}

/* ---------- 菜谱三：热力图 ---------- */
function heatOf(iso: string): number {
  let h = 0;
  for (let i = 0; i < iso.length; i += 1) h = (h * 31 + iso.charCodeAt(i)) % 10;
  return h;
}
</script>

<style scoped>
.cademo {
  width: 100%;
}

/* 两版对比时并排；容器窄了自动换成上下 */
.cademo__pair {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-6);
}

.cademo__pair > div {
  flex: 1 1 240px;
  min-width: 0;
}

/* 有日程的日子在农历行下方点一个点。
   ⚠️ 只加一个小圆点，不写条目文字 —— 格子 40px 宽，
      写「3 条」会把农历行挤没。 */
.cademo__dot {
  width: 4px;
  height: 4px;
  border-radius: var(--radius-full);
  background: var(--action-primary);
}

.cademo__price {
  font-size: var(--fs-xs);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.cademo__soldout {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

/* 热力图格：整格铺一层主色，透明度随强度走。
   ⚠️ 用 opacity 而不是 color-mix —— 色值由运行时算，组件不认识
      业务强度，混多少只能由使用方给。 */
.cademo__heat-cell {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  width: 100%;
  border-radius: var(--radius-xs);
  /* ⚠️ 用 color-mix 而不是整块的 opacity —— opacity 会把公历日
      一起调淡，读数靠猜。混的只是底色。
      --heat 是 0–9 的整数，换算成 12%–91% 的透明度。 */
  background: color-mix(
    in srgb,
    var(--action-primary) calc(12% + var(--heat) * 8.8%),
    transparent
  );
}

/* 非本月不给色 —— 前后补的日子本来就没有那天的数据，
   给它上色等于在演示里编造不存在的记录。 */
.cademo__heat-cell--blank {
  background: transparent;
}

/* 热力图整格铺色会盖住组件的选中底色（选中态画在格子上、色块在它上面），
   所以选中时用一圈内描边把它露出来。
   ⚠️ 这不是组件的缺陷：插槽本来就接管了格子内容，使用方铺满就得自己把
      选中态画出来。组件页 ④ 段写了这一条。 */
.calendar__cell--selected .cademo__heat-cell {
  box-shadow: inset 0 0 0 2px var(--text-on-primary);
}

.cademo__keys {
  margin-top: var(--space-3);
  padding-left: var(--space-5);
  font-size: var(--fs-sm);
  color: var(--text-secondary);
  list-style: none;
}

.cademo__keys li {
  margin-top: var(--space-1);
}

.cademo__keys kbd {
  display: inline-block;
  min-width: 20px;
  padding: 1px 4px;
  border: var(--border-width) solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--surface-subtle);
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
  text-align: center;
}
</style>
