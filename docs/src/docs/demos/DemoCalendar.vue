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

  <!-- 场景一：日程。点某天 → 抽屉列出当天的日程，可点进详情 -->
  <div v-else-if="variant === 'scene-schedule'" class="cademo">
    <UiCalendar v-model="scenePicked" @pick="onSchedulePick">
      <template #day="{ cell }">
        <span class="calendar__day">{{ cell.day }}</span>
        <span v-if="cell.lunar" class="calendar__lunar">{{ lunarLine(cell) }}</span>
        <!-- 有条目就把数量写出来。只画一个点的话，读者不知道是 1 条还是 5 条 -->
        <span v-if="eventsOn(cell.iso).length" class="cademo__count">
          {{ eventsOn(cell.iso).length }}
        </span>
      </template>
    </UiCalendar>

    <UiDrawer
      :open="drawerOpen"
      :title="drawerTitle"
      :description="drawerDesc"
      size="sm"
      @update:open="drawerOpen = $event"
    >
      <ul class="cademo__agenda">
        <li v-for="ev in currentEvents" :key="ev.id" class="cademo__agenda-item">
          <span class="cademo__agenda-time">{{ ev.from }}–{{ ev.to }}</span>
          <span class="cademo__agenda-body">
            <span class="cademo__agenda-title">{{ ev.title }}</span>
            <span class="cademo__agenda-meta">{{ ev.place }} · {{ ev.owner }}</span>
          </span>
        </li>
      </ul>
      <template #footer>
        <button type="button" class="btn btn--outline" @click="drawerOpen = false">关闭</button>
        <button type="button" class="btn btn--primary">新建日程</button>
      </template>
    </UiDrawer>
  </div>

  <!-- 场景二：预订。点某天 → 抽屉列出房型与余量，售罄的不可选 -->
  <div v-else-if="variant === 'scene-booking'" class="cademo">
    <UiCalendar v-model="bookingPicked" :is-disabled="(iso: string) => soldOut(iso)" @pick="onBookingPick">
      <template #day="{ cell }">
        <span class="calendar__day">{{ cell.day }}</span>
        <span v-if="soldOut(cell.iso)" class="cademo__soldout">满</span>
        <span v-else class="cademo__price">¥{{ lowestPrice(cell.iso) }}</span>
      </template>
    </UiCalendar>

    <UiDrawer
      :open="drawerOpen"
      :title="drawerTitle"
      :description="drawerDesc"
      size="sm"
      @update:open="drawerOpen = $event"
    >
      <ul class="cademo__agenda">
        <li v-for="room in currentRooms" :key="room.id" class="cademo__agenda-item">
          <span class="cademo__agenda-body">
            <span class="cademo__agenda-title">{{ room.name }}</span>
            <span class="cademo__agenda-meta">{{ room.bed }} · 剩 {{ room.left }} 间</span>
          </span>
          <span class="cademo__agenda-price">¥{{ room.price }}</span>
        </li>
      </ul>
      <template #footer>
        <button type="button" class="btn btn--outline" @click="drawerOpen = false">关闭</button>
        <button type="button" class="btn btn--primary">去下单</button>
      </template>
    </UiDrawer>
  </div>

  <!-- 场景三：热力图。点某天 → 抽屉列出当天的提交明细 -->
  <div v-else-if="variant === 'scene-heatmap'" class="cademo">
    <UiCalendar :lunar="false" v-model="heatPicked" @pick="onHeatPick">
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

    <UiDrawer
      :open="drawerOpen"
      :title="drawerTitle"
      :description="drawerDesc"
      size="sm"
      @update:open="drawerOpen = $event"
    >
      <ul class="cademo__agenda">
        <li v-for="c in currentCommits" :key="c.id" class="cademo__agenda-item">
          <span class="cademo__agenda-time">{{ c.time }}</span>
          <span class="cademo__agenda-body">
            <span class="cademo__agenda-title">{{ c.title }}</span>
            <span class="cademo__agenda-meta">{{ c.repo }} · {{ c.author }}</span>
          </span>
        </li>
      </ul>
      <template #footer>
        <button type="button" class="btn btn--outline" @click="drawerOpen = false">关闭</button>
      </template>
    </UiDrawer>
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
import UiDrawer from "../../../../src/vue/components/UiDrawer.vue";
import type { CalendarPickInfo } from "../../../../src/vue/components/UiCalendar.vue";

defineProps<{ variant?: string }>();

const picked = ref("");
/* 三个场景各自给一个「点开就有内容」的默认值：
   日程 / 热力图用 11 月 13 日（3 场日程、提交最多）；
   预订不能用 13 日 —— 那天售罄，默认值自己不可点（踩过）。 */
const scenePicked = ref("2026-11-13");
const bookingPicked = ref("2026-11-20");
/* 热力图默认选 11 月 12 日 —— 那天哈希到 9 条提交，
   点开就是满的。13 日哈希到 0，空列表看不出这个场景。 */
const heatPicked = ref("2026-11-12");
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

/* ---------- 场景一：日程 ---------- */

interface ScheduleEvent {
  id: string;
  iso: string;
  from: string;
  to: string;
  title: string;
  place: string;
  owner: string;
}

/* 11 月 13 日刻意排了三场，点进去就能看到「一天的样子」 */
const events: ScheduleEvent[] = [
  { id: "e1", iso: "2026-11-03", from: "10:00", to: "10:30", title: "周会", place: "三号会议室", owner: "李四" },
  { id: "e2", iso: "2026-11-06", from: "14:00", to: "15:00", title: "需求评审", place: "线上", owner: "王五" },
  { id: "e3", iso: "2026-11-11", from: "09:30", to: "10:00", title: "站会", place: "工位", owner: "张三" },
  { id: "e4", iso: "2026-11-11", from: "15:00", to: "16:30", title: "客户演示", place: "一号会议室", owner: "张三" },
  { id: "e5", iso: "2026-11-13", from: "09:30", to: "10:00", title: "站会", place: "工位", owner: "张三" },
  { id: "e6", iso: "2026-11-13", from: "11:00", to: "12:00", title: "季度 OKR 对齐", place: "二号会议室", owner: "赵六" },
  { id: "e7", iso: "2026-11-13", from: "16:00", to: "17:00", title: "面试 · 前端", place: "线上", owner: "王五" },
  { id: "e8", iso: "2026-11-18", from: "13:30", to: "14:00", title: "1:1", place: "工位", owner: "李四" },
  { id: "e9", iso: "2026-11-26", from: "10:00", to: "11:00", title: "月度复盘", place: "三号会议室", owner: "赵六" },
];

function eventsOn(iso: string): ScheduleEvent[] {
  return events.filter((e) => e.iso === iso);
}

/* ---------- 场景二：预订 ---------- */

interface RoomType {
  id: string;
  name: string;
  bed: string;
  price: number;
  /** 该日余量。0 表示售罄 */
  left: number;
}

/* 只有 11-13 / 11-14 / 11-21 全部售罄，其余日子按房型有余量 ——
   少量售罄才看得出「满」与「有房」的差别；整月大片禁用看不出这是库存日历。 */
const SOLD_OUT_DAYS = new Set(["2026-11-13", "2026-11-14", "2026-11-21"]);

function roomsOn(iso: string): RoomType[] {
  const d = new Date(`${iso}T00:00:00`);
  const weekend = d.getDay() === 0 || d.getDay() === 6;
  const sold = SOLD_OUT_DAYS.has(iso);
  /* 用日期数字做事先安置的「余量」，同一天每次渲染都一样 */
  const seed = d.getDate();
  return [
    { id: "std", name: "标准大床房", bed: "1.8m 大床", price: weekend ? 680 : 480, left: sold ? 0 : 6 - (seed % 4) },
    { id: "twin", name: "双床房", bed: "两张 1.2m", price: weekend ? 720 : 520, left: sold ? 0 : 4 - (seed % 3) },
    { id: "suite", name: "行政套房", bed: "1.8m 大床 + 客厅", price: weekend ? 1280 : 980, left: sold ? 0 : 2 - (seed % 2) },
  ];
}

function soldOut(iso: string): boolean {
  return roomsOn(iso).every((r) => r.left === 0);
}

function lowestPrice(iso: string): number {
  const avail = roomsOn(iso).filter((r) => r.left > 0);
  return Math.min(...(avail.length ? avail : roomsOn(iso)).map((r) => r.price));
}

/* ---------- 场景三：热力图 ---------- */

interface Commit {
  id: string;
  time: string;
  title: string;
  repo: string;
  author: string;
}

const repos = ["ui-standards", "web-console", "api-gateway"];
const authors = ["张三", "李四", "王五", "赵六"];
const commitTitles = [
  "修正表格卡片模式的断点",
  "补齐上传组件的重试路径",
  "调整导航分组的顺序",
  "修复日期面板的月份边界",
  "优化首屏字体加载",
  "给表单字段补上错误关联",
  "重构筛选栏的状态管理",
  "补全图标目录的索引",
];

function heatOf(iso: string): number {
  let h = 0;
  for (let i = 0; i < iso.length; i += 1) h = (h * 31 + iso.charCodeAt(i)) % 10;
  return h;
}

function commitsOn(iso: string): Commit[] {
  const n = heatOf(iso);
  return Array.from({ length: n }, (_, i) => {
    const seed = iso.charCodeAt(9) * 7 + i * 13;
    return {
      id: `${iso}-${i}`,
      time: `${String(9 + (seed % 9)).padStart(2, "0")}:${String((seed * 7) % 60).padStart(2, "0")}`,
      title: commitTitles[seed % commitTitles.length] ?? "",
      repo: repos[seed % repos.length] ?? "",
      author: authors[seed % authors.length] ?? "",
    };
  });
}

/* ---------- 抽屉状态（三个场景共用） ---------- */

const drawerOpen = ref(false);
const drawerTitle = ref("");
const drawerDesc = ref("");
const currentEvents = ref<ScheduleEvent[]>([]);
const currentRooms = ref<RoomType[]>([]);
const currentCommits = ref<Commit[]>([]);

/** 把某天拆成「几月几日 · 农历」这样的标题 */
function dayTitle(info: CalendarPickInfo): string {
  const head = `${info.month} 月 ${info.monthDay} 日`;
  if (!info.lunar) return head;
  return `${head} · 农历${info.lunar.monthName}${info.lunar.dayName}`;
}

function onSchedulePick(info: CalendarPickInfo): void {
  currentEvents.value = eventsOn(info.iso);
  drawerTitle.value = dayTitle(info);
  drawerDesc.value = `${currentEvents.value.length} 场日程`;
  drawerOpen.value = true;
}

function onBookingPick(info: CalendarPickInfo): void {
  currentRooms.value = roomsOn(info.iso);
  const avail = currentRooms.value.filter((r) => r.left > 0);
  drawerTitle.value = dayTitle(info);
  drawerDesc.value = avail.length
    ? `${avail.length} 种房型可订`
    : "当日已满，换一天试试";
  drawerOpen.value = true;
}

function onHeatPick(info: CalendarPickInfo): void {
  currentCommits.value = commitsOn(info.iso);
  drawerTitle.value = dayTitle(info);
  drawerDesc.value = `${currentCommits.value.length} 个提交`;
  drawerOpen.value = true;
}

/* 插槽里第二行的权重必须与组件一致：节日 > 节气 > 初一月份 > 农历日。
   少写「初一月份」那一段，格子里的月份边界就消失了。 */
function lunarLine(cell: { festival: string | null; term: string | null; lunar: { day: number; monthName: string; dayName: string } | null }): string {
  if (cell.festival) return cell.festival;
  if (cell.term) return cell.term;
  if (!cell.lunar) return "";
  return cell.lunar.day === 1 ? cell.lunar.monthName : cell.lunar.dayName;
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

/* 有日程的日子显示条目数。
   ⚠️ 不画圆点：一个点看不出是 1 条还是 5 条，而「这天多忙」正是读者
      看日历要判断的事。数字占的空间与农历行同一档。 */
.cademo__count {
  min-width: 16px;
  padding: 0 4px;
  border-radius: var(--radius-pill);
  background: var(--surface-tint-2);
  color: var(--text-on-tint);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
  line-height: 15px;
  text-align: center;
}

/* 选中格里数量块要跟着反色，否则灰底灰字压在品牌实心上糊成一片 */
.calendar__cell--selected .cademo__count {
  background: rgba(255, 255, 255, 0.24);
  color: var(--text-on-primary);
}

/* 抽屉里的当日清单。右侧是时间 / 价格，左侧是主体。 */
.cademo__agenda {
  margin: 0;
  padding: 0;
  list-style: none;
}

.cademo__agenda-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) 0;
  border-bottom: var(--border-width) solid var(--border-subtle);
}

.cademo__agenda-item:first-child {
  padding-top: 0;
}

.cademo__agenda-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.cademo__agenda-time {
  flex: none;
  width: 72px;
  padding-top: 1px;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.cademo__agenda-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.cademo__agenda-title {
  font-weight: var(--fw-medium);
  color: var(--text-heading);
}

.cademo__agenda-meta {
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}

.cademo__agenda-price {
  flex: none;
  font-variant-numeric: tabular-nums;
  font-weight: var(--fw-semibold);
  color: var(--text-heading);
}

.cademo__price {
  font-size: var(--fs-xs);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

/* 选中格里价格要跟着反色。--text-secondary 压品牌实心只有 1.4:1，
   扫一眼全是糊的 —— 组件只给 .calendar__day / __lunar 写了继承，
   插槽里自己加的类得自己接上。 */
.calendar__cell--selected .cademo__price,
.calendar__cell--selected .cademo__soldout {
  color: inherit;
}

/* 售罄用禁用色是对的 —— 这一天真的选不了（isDisabled 已生效） */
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
