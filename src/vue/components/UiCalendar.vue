<template>
  <div class="calendar">
    <!-- 标题行：上一页 + 标题 + 下一页 -->
    <div class="calendar__head">
      <UiIconButton
        icon="chevron-left"
        :label="isWeek ? t('calendar.prevWeek') : t('date.prevMonth')"
        size="sm"
        @click="shift(-1)"
      />

      <!-- 月视图：标题是个按钮，点开「年 + 十二月」快速跳转。
           ⚠️ 只有前后翻页时，从 2026 跳到 2023 要按 36 次 —— 后台系统
              查历史数据、看几个月后的排期都会撞上这件事。
           ⚠️ 周视图不给这个按钮：选「某年某月」对一个七天的切片没有意义，
              选了落到哪一周也不明确。
           不用 <h2>：日历不知道自己被放在第几层，标题级别只能由使用方定。
           aria-live 让翻页后读屏能听到换了哪个月。 -->
      <button
        v-if="!isWeek"
        type="button"
        class="calendar__title calendar__title--button"
        :aria-label="t('calendar.pickMonth')"
        :aria-expanded="pickerOpen"
        aria-live="polite"
        @click="pickerOpen = !pickerOpen"
      >
        {{ monthLabel }}<span class="calendar__caret" aria-hidden="true" />
      </button>
      <div v-else class="calendar__title" aria-live="polite">{{ weekLabel }}</div>

      <UiIconButton
        icon="chevron-right"
        :label="isWeek ? t('calendar.nextWeek') : t('date.nextMonth')"
        size="sm"
        @click="shift(1)"
      />
    </div>

    <!-- 年月快速跳转。锚点年份单独一个 ref：翻年不该顺手把面板也翻过去，
         要等点了具体月份才跳 —— 与 UiDatePicker 的月份选择同一个套路。 -->
    <div v-if="pickerOpen && !isWeek" class="calendar__picker">
      <div class="calendar__picker-head">
        <UiIconButton
          icon="chevron-left"
          :label="t('date.prevYear')"
          size="sm"
          @click="pickerYear -= 1"
        />
        <span class="calendar__picker-year">{{ pickerYear }}</span>
        <UiIconButton
          icon="chevron-right"
          :label="t('date.nextYear')"
          size="sm"
          @click="pickerYear += 1"
        />
      </div>
      <div class="calendar__picker-grid">
        <button
          v-for="(name, index) in monthNames"
          :key="name"
          type="button"
          class="calendar__picker-month"
          :class="{ 'calendar__picker-month--current': pickerYear === year && index === month }"
          @click="jumpTo(pickerYear, index)"
        >
          {{ name }}
        </button>
      </div>
    </div>

    <!-- 星期行 -->
    <div class="calendar__dow" aria-hidden="true">
      <span v-for="(d, i) in weekdays" :key="i" class="calendar__dow-cell">{{ d }}</span>
    </div>

    <!-- 日期网格。roving tabindex：只有当前焦点那格可 Tab 进入，其余 -1，
         方向键在格间移动。这是 WAI-ARIA 的 grid 模式，比每格都可 Tab
         （一个月 42 个停靠点）可用得多。 -->
    <div
      ref="gridEl"
      class="calendar__grid"
      :class="{ 'calendar__grid--week': view === 'week' }"
      role="grid"
      :aria-label="gridLabel"
      @keydown="onGridKeydown"
    >
      <div
        v-for="(week, wi) in weeks"
        :key="wi"
        class="calendar__row"
        role="row"
      >
        <div
          v-for="cell in week"
          :key="cell.iso"
          class="calendar__cell"
          :class="cellClasses(cell)"
          role="gridcell"
          :aria-selected="cell.iso === modelValue"
          :aria-disabled="cell.disabled || undefined"
          :aria-current="cell.isToday ? 'date' : undefined"
          :aria-label="cellLabel(cell)"
          :tabindex="cell.iso === focusIso ? 0 : -1"
          :data-iso="cell.iso"
          @click="onCellClick(cell)"
        >
          <!-- 内容交给 #day 插槽。组件只给日期，不认业务 -->
          <slot name="day" :cell="cell">
            <span class="calendar__day">{{ cell.day }}</span>
            <span
              v-if="lunarEnabled && lunarLineOf(cell)"
              class="calendar__lunar"
              :class="{ 'calendar__lunar--month': isMonthLine(cell) }"
            >
              {{ lunarLineOf(cell) }}
            </span>
          </slot>
        </div>
      </div>
    </div>

    <!-- 选中日期的完整信息。窄屏下格子里只留公历 + 农历日，
         完整信息挪到这里 —— 否则三行字塞进 40px 的格子会挤成一团。
         ⚠️ 农历年用干支不写数字：2026 年是丙午年，不是「2026 年」。
            两套纪年混着写，中文读者一眼就知道不对。 -->
    <div v-if="selectedInfo" class="calendar__detail">
      <span class="calendar__detail-label">{{ t('calendar.lunar') }}</span>
      <span class="calendar__detail-text">
        {{ selectedInfo.lunar.ganzhi }}年（{{ selectedInfo.lunar.zodiac }}）{{
          selectedInfo.lunar.monthName
        }}{{ selectedInfo.lunar.dayName }}
        <template v-if="selectedInfo.term"> · {{ selectedInfo.term }}</template>
        <template v-if="selectedInfo.festival"> · {{ selectedInfo.festival }}</template>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import UiIconButton from "./UiIconButton.vue";
import { useUiLocale } from "../i18n";
import { lunarInfoOf, type LunarDate } from "../lunar";

/* ============================================================
   UiCalendar —— 日历
   ---------------------------------------------------------
   **只做日期表面**：格子里的东西全由 `#day` 插槽决定，组件不认识
   日程、排班、订单这些概念。八种后台场景（日程 / 排班 / 预订 /
   考勤 / 热力图 / 里程碑 / 结账周期 / 营销排期）收敛到同一组能力：
   给格子 + 点击 + 禁用 + 区间。

   ⚠️ 不做事件模型（`events` 属性）。每个产品的日程字段都不一样，
      给了模型使用者就要跟它打架。要内容就传 `#day`。

   ⚠️ 网格无障碍用 roving tabindex + role="grid"。实测 Naive UI 的
      日历 28 个日期格里零个可聚焦 —— 键盘完全进不去。一个月 42 格
      如果每格都 Tab，使用者要按 42 次才能穿过去，所以只让当前格可
      Tab、方向键在格间移动（WAI-ARIA grid 模式）。

   ⚠️ 窄屏不自动切周视图。周视图是使用方的选择（`view="week"`），
      不是「屏幕窄了就变」。格子里只保留公历 + 农历日，选中日期的
      完整农历信息显示在网格下方。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 选中日期，ISO "YYYY-MM-DD"。空串表示未选 */
    modelValue?: string;
    /** 视图：月历（6 行）或周历（单周切片） */
    view?: "month" | "week";
    /** 是否显示农历、节气、传统节日 */
    lunar?: boolean;
    /** 禁用某天。返回 true 则该天不可点、不可聚焦 */
    isDisabled?: (iso: string) => boolean;
    /** 每周从周几开始，0 = 周日，1 = 周一（默认） */
    weekStartsOn?: 0 | 1;
  }>(),
  {
    modelValue: "",
    view: "month",
    lunar: true,
    isDisabled: undefined,
    weekStartsOn: 1,
  },
);

const emit = defineEmits<{
  "update:modelValue": [iso: string];
  /**
   * 点了某天。带上完整的日期信息，省得调用方自己再算一遍农历 ——
   * 点某天弹日程详情时，标题里往往要写「九月十七 · 中秋」。
   */
  pick: [payload: CalendarPickInfo];
  /** 翻页（月视图翻月 / 周视图翻周）。面板内容换了就该重新取数据 */
  "panel-change": [payload: { year: number; month: number }];
}>();

export interface CalendarCell {
  iso: string;
  /** 公历日 */
  day: number;
  /** 是否属于当前显示的这个月（月视图里前后补的格子为 false） */
  inMonth: boolean;
  isToday: boolean;
  selected: boolean;
  disabled: boolean;
  lunar: LunarDate | null;
  term: string | null;
  festival: string | null;
  /**
   * 是否法定节假日（固定日期口径，不含调休）。
   * 用于格子的假日色 —— 红色在中文日历里表示「放假」，不是「出错」。
   */
  holiday: boolean;
}

export interface CalendarPickInfo extends CalendarCell {
  /** 公历年、月（1 起）、日 */
  year: number;
  month: number;
  monthDay: number;
}

const { t } = useUiLocale();

/* ---------- 当前面板 ---------- */

const todayIso = isoOf(new Date());

/* 面板锚点：月视图是「某年某月」，周视图是「含这个日期的周」。
   用同一个 ref 存「当前聚焦/显示的日期」最省事 —— 两种视图都从它推。 */
const anchor = ref<Date>(props.modelValue ? (parseIso(props.modelValue) ?? new Date()) : new Date());
const focusIso = ref<string>(props.modelValue || todayIso);

watch(
  () => props.modelValue,
  (v) => {
    if (!v) return;
    const d = parseIso(v);
    if (d) {
      anchor.value = d;
      focusIso.value = v;
    }
  },
);

const year = computed(() => anchor.value.getFullYear());
const month = computed(() => anchor.value.getMonth());
const isWeek = computed(() => props.view === "week");
const lunarEnabled = computed(() => props.lunar);

/* ---------- 年月快速跳转 ----------
   只有前后翻页时，从 2026 跳到 2023 要按 36 次。后台查历史、看几个月后
   的排期都会撞上这件事，所以标题做成按钮，点开是「年 + 十二月」面板。

   ⚠️ 年份是独立状态：在面板里翻年不该顺手把背后的日历也翻过去 ——
      要等点了具体月份才跳。与 UiDatePicker 的月份选择同一个套路。
   ⚠️ 打开面板时把年份同步成当前面板的年份，否则上次看过 2023 再打开
      会从 2023 开始，读者以为日历跳错了。 */
const pickerOpen = ref(false);
const pickerYear = ref(year.value);

watch(pickerOpen, (open) => {
  if (open) pickerYear.value = year.value;
});

const monthNames = computed(() => t("date.months").split(","));

/* 星期行的顺序跟着 weekStartsOn 转。
   ⚠️ 语言包里的 date.weekdays 固定从周一起排，直接用会在周日开头时
      把「日」排到最后一格 —— 表头说周一，格子从周日开始。 */
const weekdays = computed(() => {
  const list = t("date.weekdays").split(",");
  return props.weekStartsOn === 1 ? list : [...list.slice(6), ...list.slice(0, 6)];
});

const monthLabel = computed(() =>
  t("calendar.monthTitle", {
    year: year.value,
    month: monthNames.value[month.value] ?? String(month.value + 1),
  }),
);

const weekLabel = computed(() => {
  const days = weekDays();
  const fmt = (d: Date): string =>
    t("calendar.dayShort", {
      month: monthNames.value[d.getMonth()] ?? String(d.getMonth() + 1),
      day: d.getDate(),
    });
  return `${fmt(days[0]!)} – ${fmt(days[6]!)}`;
});

/** 网格的可访问名称。翻页后它跟着变，读屏据此知道换了面板 */
const gridLabel = computed(() => (isWeek.value ? weekLabel.value : monthLabel.value));

/* ---------- 网格 ---------- */

function isoOf(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIso(v: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** 周一为 0 的偏移。`weekStartsOn` 决定行首是周一还是周日。 */
function weekOffset(d: Date): number {
  const dow = d.getDay();
  return props.weekStartsOn === 1 ? (dow + 6) % 7 : dow;
}

/** 当前周视图的那 7 天 */
function weekDays(): Date[] {
  const base = new Date(anchor.value.getFullYear(), anchor.value.getMonth(), anchor.value.getDate());
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - weekOffset(base));
  return Array.from({ length: 7 }, (_, i) =>
    new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
}

function dayList(): Date[] {
  if (isWeek.value) return weekDays();
  /* 月视图固定 6 行 = 42 格。固定行数让翻月时高度不跳。 */
  const first = new Date(year.value, month.value, 1);
  const start = new Date(year.value, month.value, 1 - weekOffset(first));
  return Array.from({ length: 42 }, (_, i) =>
    new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
}

const weeks = computed<CalendarCell[][]>(() => {
  const list = dayList().map(toCell);
  const out: CalendarCell[][] = [];
  for (let i = 0; i < list.length; i += 7) out.push(list.slice(i, i + 7));
  return out;
});

const allCells = computed(() => weeks.value.flat());

function toCell(d: Date): CalendarCell {
  const iso = isoOf(d);
  /* 假日标记不受 lunar 开关影响：国庆、元旦是公历事实，关掉农历也仍是
     法定假日。lunar / term / festival 才是「农历那行」的内容，跟开关走。 */
  const info = lunarInfoOf(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const lunar = lunarEnabled.value ? info.lunar : null;
  return {
    iso,
    day: d.getDate(),
    inMonth: isWeek.value || d.getMonth() === month.value,
    isToday: iso === todayIso,
    selected: iso === props.modelValue,
    disabled: Boolean(props.isDisabled?.(iso)),
    lunar,
    term: lunarEnabled.value ? info.term : null,
    festival: lunarEnabled.value ? info.festival : null,
    holiday: info.holiday,
  };
}

/* 选中日期的完整农历信息（显示在网格下方）。
   类型上收敛成 lunar 非空 —— 模板里不再需要拿 ! 去哄编译器。 */
const selectedInfo = computed<{
  lunar: LunarDate;
  term: string | null;
  festival: string | null;
} | null>(() => {
  if (!props.modelValue || !lunarEnabled.value) return null;
  const d = parseIso(props.modelValue);
  if (!d) return null;
  const info = lunarInfoOf(d.getFullYear(), d.getMonth() + 1, d.getDate());
  if (!info.lunar) return null;
  return { lunar: info.lunar, term: info.term, festival: info.festival };
});

/* ---------- 交互 ---------- */

const gridEl = ref<HTMLElement | null>(null);

function cellClasses(cell: CalendarCell): Record<string, boolean> {
  return {
    "calendar__cell--muted": !cell.inMonth,
    "calendar__cell--today": cell.isToday,
    "calendar__cell--selected": cell.selected,
    "calendar__cell--disabled": cell.disabled,
    "calendar__cell--holiday": cell.holiday,
  };
}

/**
 * 格子里第二行显示什么。
 *
 * 权重：**节日 / 节气 > 农历月份（仅初一）> 农历日**。
 * 这是中文日历的通行写法 ——
 *   · 节日和节气是这天的「身份」，最该被看到；
 *   · 初一必须写月份，否则一串「初一、初二、初三」的月份边界无从判断
 *     （读者只看到「初一」，不知道是几月的初一，得点进去才知道）；
 *   · 其余日子写农历日，够用且省地方。
 */
function lunarLineOf(cell: CalendarCell): string {
  if (cell.festival) return cell.festival;
  if (cell.term) return cell.term;
  if (!cell.lunar) return "";
  if (cell.lunar.day === 1) return cell.lunar.monthName;
  return cell.lunar.dayName;
}

/** 第二行显示的是不是「月份」（初一、且没有节日节气压在它上面） */
function isMonthLine(cell: CalendarCell): boolean {
  return !cell.festival && !cell.term && cell.lunar?.day === 1;
}

/** 格子的可访问名称：日期 + 农历 + 今天/假日 状态 */
function cellLabel(cell: CalendarCell): string {
  const parts = [cell.iso];
  if (cell.lunar) {
    parts.push(`${cell.lunar.monthName}${cell.lunar.dayName}`);
  }
  if (cell.term) parts.push(cell.term);
  if (cell.festival) parts.push(cell.festival);
  if (cell.holiday) parts.push(t("calendar.holiday"));
  if (cell.isToday) parts.push(t("date.today"));
  return parts.join("，");
}

function onCellClick(cell: CalendarCell): void {
  if (cell.disabled) return;
  /* 点日期就把年月面板收起来 —— 选好了还开着，读者会以为没生效，
     而且面板挤在网格上方，下一步操作看不全。 */
  pickerOpen.value = false;
  focusIso.value = cell.iso;
  const d = parseIso(cell.iso);
  if (!d) return;
  emit("update:modelValue", cell.iso);
  emit("pick", {
    ...cell,
    selected: true,
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    monthDay: d.getDate(),
  });
}

/**
 * 翻页：月视图 ±1 月，周视图 ±7 天。
 * 翻页后焦点跟着走 —— 面板换了而焦点留在原地，键盘用户会掉出网格。
 */
function shift(dir: -1 | 1): void {
  if (isWeek.value) {
    /* 周视图：整周平移，焦点就是同一天的下一周 */
    const d = new Date(
      anchor.value.getFullYear(),
      anchor.value.getMonth(),
      anchor.value.getDate() + dir * 7,
    );
    anchor.value = d;
    focusIso.value = isoOf(d);
  } else {
    /* 月视图：记住「几号」，落在新月份的同一天。
       31 号翻到 2 月要收口到月末，否则会溢出到 3 月 3 号。 */
    const first = new Date(anchor.value.getFullYear(), anchor.value.getMonth() + dir, 1);
    const prev = parseIso(focusIso.value);
    const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const day = prev ? Math.min(prev.getDate(), lastDay) : 1;
    anchor.value = new Date(first.getFullYear(), first.getMonth(), day);
    focusIso.value = isoOf(anchor.value);
  }
  emit("panel-change", { year: anchor.value.getFullYear(), month: anchor.value.getMonth() + 1 });
}

/**
 * 跳到某年某月（年月面板用）。
 * 保留当前焦点日的「几号」，月末收口 —— 与 shift 同一套规则，
 * 否则从 1 月 31 日跳到 2 月会溢出到 3 月 3 日。
 */
function jumpTo(targetYear: number, targetMonth: number): void {
  const prev = parseIso(focusIso.value);
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  const day = prev ? Math.min(prev.getDate(), lastDay) : 1;
  anchor.value = new Date(targetYear, targetMonth, day);
  focusIso.value = isoOf(anchor.value);
  pickerOpen.value = false;
  emit("panel-change", { year: targetYear, month: targetMonth + 1 });
  void moveFocusLater();
}

/**
 * 网格键盘：方向键移动焦点（不选中），Enter / Space 选中。
 * 左右跨周、上下跨行，Home / End 到行首行尾，PageUp / PageDown 翻页。
 */
function onGridKeydown(e: KeyboardEvent): void {
  /* 焦点必须落在格子本身。使用方可以在 #day 里塞按钮 / 链接，
     那些元素上的按键归它们自己管 —— 冒泡到这里再选一次日期，
     等于「点链接顺带选中了那一天」。 */
  const from = e.target as HTMLElement | null;
  if (!from?.hasAttribute("data-iso")) return;

  /* Enter / Space 是「选中」，其余是「移动焦点」—— 两件事分开处理 */
  if (e.key === "Enter" || e.key === " ") {
    const cell = allCells.value.find((c) => c.iso === focusIso.value);
    if (!cell || cell.disabled) return;
    e.preventDefault();
    onCellClick(cell);
    return;
  }

  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];
  if (!keys.includes(e.key)) return;
  e.preventDefault();

  if (e.key === "PageUp" || e.key === "PageDown") {
    shift(e.key === "PageUp" ? -1 : 1);
    void moveFocusLater();
    return;
  }

  const cells = allCells.value;
  if (!cells.length) return;
  const idx = Math.max(0, cells.findIndex((c) => c.iso === focusIso.value));
  const rowStart = Math.floor(idx / 7) * 7;

  let next = idx;
  if (e.key === "ArrowLeft") next = idx - 1;
  else if (e.key === "ArrowRight") next = idx + 1;
  else if (e.key === "ArrowUp") next = idx - 7;
  else if (e.key === "ArrowDown") next = idx + 7;
  else if (e.key === "Home") next = rowStart;
  else if (e.key === "End") next = rowStart + 6;

  /* 越界：先翻页，焦点交给 shift 内部算出的「新面板同一天」。
     shift 会更新 anchor 与 focusIso，DOM 重算后再落焦点。 */
  if (next < 0) {
    shift(-1);
    void moveFocusLater();
    return;
  }
  if (next >= cells.length) {
    shift(1);
    void moveFocusLater();
    return;
  }

  /* 跳过禁用格：朝原方向继续找，找不到就停在原处 */
  const step = next > idx ? 1 : -1;
  let probe = next;
  let guard = 0;
  let target = cells[probe];
  while (target?.disabled && guard < 7) {
    probe += step;
    guard += 1;
    if (probe < 0 || probe >= cells.length) break;
    target = cells[probe];
  }
  if (target && !target.disabled) {
    focusIso.value = target.iso;
    void moveFocusLater();
  }
}

/** 等 DOM 更新后把真实焦点移到当前格 */
async function moveFocusLater(): Promise<void> {
  await nextTick();
  const el = gridEl.value?.querySelector<HTMLElement>(`[data-iso="${focusIso.value}"]`);
  el?.focus();
}

defineExpose({ shift });
</script>
