# UiCalendar 日历

月历与周历，带农历、节气、传统节日。

**只做日期表面。** 格子里放什么由 `#day` 插槽决定，组件不认识日程、排班、
订单、任务 —— 这些是产品，不是组件。八种后台场景（日程、排班、预订、
考勤、热力图、里程碑、结账周期、营销排期）都能用「格子 + 点击 + 禁用 +
插槽」拼出来，③ 段给了三个可复制的写法。

## ① 外观

<!-- demo-layout: stack -->
<!-- demo: calendar-basic -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCalendar } from "ui-standards";
import type { CalendarPickInfo } from "ui-standards";

const picked = ref("");

function onPick(info: CalendarPickInfo) {
  // info 里带农历，不用自己再算
}
</script>

<template>
  <UiCalendar v-model="picked" @pick="onPick" />
</template>
```

每格两行：公历日在上，农历信息在下。农历那行只显示**一个**
（节日 > 节气 > 农历日）—— 一格四十来像素宽，塞两行就什么都读不出。

| 位置 | 显示 |
|---|---|
| 上 | 公历日 |
| 下 | **节日**（国庆节、中秋）> **节气**（立冬）> **农历月份**（仅初一，如「十月」）> **农历日**（廿三） |
| 网格下方 | 选中日期的完整农历：**干支年（生肖）**、月、日、节气、节日 |

第二行的权重是四级，从上往下压：

1. **节日** —— 这天的身份，最该被看到
2. **节气** —— 同样是身份，但优先级低于节日（清明偶尔两者都有）
3. **农历月份** —— **只在初一出现**。不写月份时，一串「初一、初二、初三」
   的月份边界无从判断：读者只看到「初一」，不知道是几月的初一。
4. **农历日** —— 其余日子的默认内容

初一的月份用更重的字色与字重（`.calendar__lunar--month`），它是月份的
边界标记；与农历日同色时，一串「初一」里那个「十月」会被略过。

农历日按**干支**纪年，不是公历数字：2026 年是**丙午年（马）**，不写
「2026 年」。两套纪年混着写，中文读者一眼就知道不对。

前后补的日子（上月末、下月初）整格退到背景里，但仍然可点 —— 点它会
选中并跳到那个月。弱化分三层：公历日降到最淡的可读档、农历行再叠一层
透明度、非本月的假日红也一起退。

**为什么不用禁用色。** 那些格子是**可点**的 —— 用禁用档（更淡、更灰）
等于把「可选」画成「不可选」。所以最淡只到 `--text-faint`，它压在
白卡片上仍有 4.54:1。

### 节假日

法定节假日用红色标出：公历日与农历行都是红的。

<!-- demo-layout: stack -->
<!-- demo: calendar-holiday -->

```vue
<UiCalendar v-model="picked" />
```

红色的这套规则：

| 项 | 说明 |
|---|---|
| 哪些日子标红 | 元旦、春节、清明、劳动节、端午、中秋、国庆 |
| 不含调休 | **只标固定日期当天**，不标「放假七天」的区间 |
| 关掉农历也标 | 国庆是公历事实，`:lunar="false"` 时仍然标红 |
| 选中时换信号 | 已选中的格子用品牌实心底，不再套假日红（红字压品牌底会糊） |

**调休为什么不做。** 清明、国庆这类假日的实际放假区间由国务院每年公布，
每年都不同（调休补班、连休天数都要另查）。内置一张「某年放几天」的表
等于每年都要改一次代码，而且改错时没有任何东西会报错。需要放假日历时，
在 `#day` 插槽里自己标。

**节日清单**（内置的，不含调休）：

| 按农历 | 按公历 |
|---|---|
| 春节、元宵、龙抬头、端午、七夕、中元、中秋、重阳、腊八、小年 | 元旦、情人节、妇女节、植树节、愚人节、劳动节、青年节、儿童节、建党节、建军节、教师节、国庆节、圣诞节 |

闰月不过农历节日 —— 闰五月初五不是端午。公历节日不受影响。

### 跳到任意年月

月视图的标题是个按钮，点开出现「年 + 十二月」面板，可以直接跳过去。

<!-- demo-layout: stack -->
<!-- demo: calendar-picker -->

```vue
<UiCalendar v-model="picked" />
```

点开标题、翻到某一年、点某个月 —— 不需要额外属性，这是月视图的默认行为。

- 面板里翻年**不会**改动背后的日历，点了具体月份才跳。
- 每次打开面板都同步成当前面板的年份，不会停在上一回看过的那一年。
- 当前面板所在的月份在面板里是实心主色块，那是「日历正停在哪个月」，
  与「选中了哪一天」是两件事。
- 点任意日期会把面板收起来。

**周视图没有这个按钮。** 「选某年某月」对一个七天的切片没有意义 ——
选了落到哪一周也不明确。周视图要跳远，先切回月视图选日期（`v-model`
会让周视图跟过去）。

### 周历

周历是**单周切片**，不是「一周七列、可滚动」。翻页一次走七天。

<!-- demo-layout: stack -->
<!-- demo: calendar-week -->

```vue
<UiCalendar v-model="picked" view="week" @pick="onPick" />
```

周历格子高一档（108px，月历 68px），因为周视图的价值就是每格能放东西 ——
一周一屏放得下，格子就不用为「一个月六行」节省高度。

### 关掉农历

<!-- demo: calendar-lunar-off -->

```vue
<UiCalendar v-model="picked" :lunar="false" />
```

关掉后格子里只有公历日，网格下方那条农历信息也不出现。用于纯日期选择的场景。

### 每周从周几开始

<!-- demo-layout: stack -->
<!-- demo: calendar-week-start -->

```vue
<UiCalendar :model-value="fixed" />
<UiCalendar :model-value="fixed" :week-starts-on="0" />
```

默认周一起始（与 `UiDatePicker` 一致）。`:week-starts-on="0"` 改成周日起始，
星期行会跟着一起转 —— 不会出现表头说周一、格子从周日排。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCalendar } from "ui-standards";

const picked = ref("");
</script>

<template>
  <UiCalendar v-model="picked" />
</template>
```

`v-model` 是 ISO 字符串 `"2026-11-13"`，和 `UiDatePicker` 同一个格式 ——
两者可以共用一个 ref。

### 选中某天：`pick` 事件

`pick` 比 `v-model` 多带一份完整的日期信息，包括农历：

```vue
<script setup lang="ts">
import type { CalendarPickInfo } from "ui-standards";

function onPick(info: CalendarPickInfo) {
  const title = [
    `${info.year} 年 ${info.month} 月 ${info.monthDay} 日`,
    info.lunar && `农历${info.lunar.monthName}${info.lunar.dayName}`,
    info.term,
    info.festival,
  ].filter(Boolean).join(" · ");

  // 打开日程详情、填进表单……
}
</script>

<template>
  <UiCalendar v-model="picked" @pick="onPick" />
</template>
```

点某天弹日程详情时，标题里几乎总要写「十一月十三 · 农历十月初五」。
这些字段组件已经算好，不用调用方再去算一遍农历。

### 禁用某些天

<!-- demo-layout: stack -->
<!-- demo: calendar-disabled -->

```vue
<script setup lang="ts">
function isWeekend(iso: string) {
  const dow = new Date(`${iso}T00:00:00`).getDay();
  return dow === 0 || dow === 6;
}
</script>

<template>
  <UiCalendar v-model="picked" :is-disabled="isWeekend" />
</template>
```

`isDisabled` 收到 ISO 字符串，返回 `true` 的日子：不可点、不在 Tab / 方向键
的落点里、`aria-disabled="true"`。**但它仍然显示** —— 禁用的日子要看得见，
「这个周末不能约」本身就是信息。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string` | `""` | 选中日期，ISO `"YYYY-MM-DD"`。空串表示未选 |
| `view` | `"month" \| "week"` | `"month"` | 月历（固定 6 行）/ 周历（单周） |
| `lunar` | `boolean` | `true` | 是否显示农历、节气、传统节日 |
| `isDisabled` | `(iso: string) => boolean` | — | 禁用某天 |
| `weekStartsOn` | `0 \| 1` | `1` | 0 = 周日，1 = 周一 |

## ④ 事件与插槽

| 事件 | 载荷 | 何时触发 |
|---|---|---|
| `update:modelValue` | `iso: string` | 选中某天 |
| `pick` | `CalendarPickInfo` | 选中某天，带完整信息（含农历） |
| `panel-change` | `{ year: number; month: number }` | 翻页（月视图翻月 / 周视图翻周） |

`CalendarPickInfo` 的字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `iso` | `string` | `"2026-11-13"` |
| `year` / `month` / `monthDay` | `number` | 公历年、月（1 起）、日 |
| `day` | `number` | 同上，`monthDay` 的别名 |
| `inMonth` | `boolean` | 是否属于当前月（周历恒为 `true`） |
| `isToday` | `boolean` | 是否今天 |
| `selected` | `boolean` | 恒为 `true`（`pick` 只在选中时触发） |
| `disabled` | `boolean` | 恒为 `false` |
| `lunar` | `LunarDate \| null` | 农历。超出 1900–2100 为 `null` |
| `term` | `string \| null` | 节气名，不是节气日为 `null` |
| `festival` | `string \| null` | 节日名（农历 + 公历两套都算），不是节日为 `null` |
| `holiday` | `boolean` | 是否法定节假日（固定日期口径，不含调休） |

`LunarDate`：`{ year, ganzhi, zodiac, month, day, isLeap, monthName, dayName }`。

其中 `year` 是农历**数字**年份（用于计算与排序），显示给读者的是
`ganzhi`（如「丙午」）与 `zodiac`（如「马」）。

### `#day` 插槽

格子里的一切都由它决定。作用域参数是 `cell`（类型 `CalendarCell`，
字段同上表去掉 `year` / `month` / `monthDay`）。

不写插槽时组件给默认内容：公历日 + 农历那行。

### 农历函数

农历不绑在日历上，单独导出 —— 表单项里要显示「九月十七」、表头要显示
「丙午年」时，不该为了两个函数渲染一整个日历。

```ts
import {
  solarToLunar,   // 公历 → 农历（含干支、生肖）
  solarTermOf,    // 某天的节气名，不是节气日返回 null
  festivalOf,     // 某天的节日名（农历 + 公历两套都算）
  isHolidayOf,    // 某天是否法定节假日（固定日期口径）
  lunarInfoOf,    // 一次拿齐上面四样
  ganzhiOf,       // 农历年 → { ganzhi, zodiac }
  LUNAR_RANGE,    // { from: 1900, to: 2100 }
} from "ui-standards";

const lunar = solarToLunar(2026, 11, 13);
// { year: 2026, ganzhi: "丙午", zodiac: "马",
//   month: 10, day: 5, isLeap: false,
//   monthName: "十月", dayName: "初五" }

solarTermOf(2026, 11, 7);   // "立冬"
festivalOf(2026, 9, 25);    // "中秋"
festivalOf(2026, 10, 1);    // "国庆节"
isHolidayOf(2026, 10, 1);   // true
lunarInfoOf(2026, 9, 25);   // { lunar, term, festival, holiday }
ganzhiOf(2026);             // { ganzhi: "丙午", zodiac: "马" }
```

**超出 1900–2100 时农历相关的返回 `null`** —— 不猜。调用方必须降级为
只显示公历：

```ts
const lunar = solarToLunar(2150, 1, 1);
if (lunar) {
  label.textContent = `${lunar.ganzhi}年${lunar.monthName}${lunar.dayName}`;
} else {
  label.textContent = "农历数据超出范围";
}
```

⚠️ **公历节日不受这个范围限制。** `festivalOf(2150, 1, 1)` 仍然返回
「元旦」，`isHolidayOf` 仍然是 `true` —— 它们不看农历表。春节、中秋这类
农历节日在范围外才返回 `null`。

`festivalOf` 同时认两套日期体系：农历节日（春节、中秋、端午…）与公历
节日（元旦、国庆、五一…）。**只认一半就得到半年历** —— 只标农历节日时，
国庆和五一看起来像普通工作日。
闰月不过农历节日 —— 闰五月初五不是端午。

### 菜谱一：日程

格子里加一个点表示「这天有安排」，数量不进格子（格子放不下）。

<!-- demo-layout: stack -->
<!-- demo: calendar-recipe-schedule -->

```vue
<script setup lang="ts">
const schedule = new Map<string, number>([
  ["2026-11-04", 2],
  ["2026-11-11", 5],
  ["2026-11-13", 3],
]);

function eventsOf(iso: string) {
  return schedule.get(iso) ?? 0;
}
</script>

<template>
  <UiCalendar v-model="picked" @pick="onPick">
    <template #day="{ cell }">
      <span class="calendar__day">{{ cell.day }}</span>
      <span v-if="cell.lunar" class="calendar__lunar">
        {{ cell.festival || cell.term || (cell.lunar.day === 1 ? cell.lunar.monthName : cell.lunar.dayName) }}
      </span>
      <span v-if="eventsOf(cell.iso)" class="dot" />
    </template>
  </UiCalendar>
</template>
```

写插槽时第二行要照抄组件的四段权重（节日 > 节气 > 初一月份 > 农历日）。
少了「初一写月份」那一段，格子里的月份边界就消失了。

```css
.dot {
  width: 4px;
  height: 4px;
  border-radius: var(--radius-full);
  background: var(--action-primary);
}
```

三个类名可直接复用：`.calendar__day`、`.calendar__lunar`、
`.calendar__detail` —— 它们是发布类，写进插槽就与默认外观一致。

### 菜谱二：预订 / 库存

没房的日子禁用，格子里标价格。禁用与插槽是同一件事的两面：
`isDisabled` 管「能不能点」，插槽管「看起来是什么」。

<!-- demo-layout: stack -->
<!-- demo: calendar-recipe-booking -->

```vue
<script setup lang="ts">
const stock = new Map<string, number>([["2026-11-13", 0], ["2026-11-20", 2]]);

function remaining(iso: string) {
  return stock.has(iso) ? (stock.get(iso) ?? 0) : 9;
}
function priceOf(iso: string) {
  const dow = new Date(`${iso}T00:00:00`).getDay();
  return dow === 0 || dow === 6 ? 680 : 480;
}
</script>

<template>
  <UiCalendar
    v-model="picked"
    :is-disabled="(iso: string) => remaining(iso) === 0"
  >
    <template #day="{ cell }">
      <span class="calendar__day">{{ cell.day }}</span>
      <span v-if="remaining(cell.iso) > 0" class="price">¥{{ priceOf(cell.iso) }}</span>
      <span v-else class="soldout">满</span>
    </template>
  </UiCalendar>
</template>
```

```css
.price { font-size: var(--fs-xs); color: var(--text-secondary); }
.soldout { font-size: var(--fs-xs); color: var(--text-muted); }
```

### 菜谱三：热力图

用底色深浅表达强度。整格铺色时**关掉农历** —— 深色块上的两行小字读不出来。

<!-- demo-layout: stack -->
<!-- demo: calendar-recipe-heatmap -->

```vue
<script setup lang="ts">
function heatOf(iso: string) {
  // 0–9，来自你自己的数据
  return 5;
}
</script>

<template>
  <UiCalendar :lunar="false" :model-value="fixed">
    <template #day="{ cell }">
      <span class="heat" :style="{ '--heat': heatOf(cell.iso) }">
        <span class="calendar__day">{{ cell.day }}</span>
      </span>
    </template>
  </UiCalendar>
</template>
```

```css
.heat {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  width: 100%;
  border-radius: var(--radius-xs);
  background: color-mix(
    in srgb,
    var(--action-primary) calc(12% + var(--heat) * 8.8%),
    transparent
  );
}
```

用 `color-mix` 而不是整块的 `opacity`：`opacity` 会把公历日一起调淡，
数字在浅色格子里靠猜。

**铺满整格的代价是盖住选中底色。** 选中态画在格子上、插槽内容在它上面，
所以铺满时要自己把选中画出来 —— 演示用的是内描边：

```css
.calendar__cell--selected .heat {
  box-shadow: inset 0 0 0 2px var(--text-on-primary);
}
```

### 不写 `#day` 时

不写插槽，组件用默认内容。想改一点又不想丢掉农历逻辑时，在插槽里复用
`.calendar__day` / `.calendar__lunar` 两个类，如上面三个菜谱。

## ⑤ 边界

- **不做事件模型。** 没有 `events` 属性、没有 `range` 属性。每个产品的日程
  字段都不一样（标题、颜色、参与人、冲突检测、拖拽），给了模型就要跟它打架。
  格子里要什么就传 `#day` 插槽，点击用 `pick`。
- **不做拖拽改期。** 拖拽要处理跨月滚动、碰撞、乐观更新与失败回滚，
  是排程产品的核心工作量，不是日历组件的。
- **周视图没有年月跳转。** 月视图点标题能跳到任意年月；周视图没有这个
  按钮 —— 「选某年某月」对一个七天的切片没有意义，选了落到哪一周也不明确。
  周视图要跳远只能一周周翻，真要跳得远就切回月视图选日期（`v-model` 会让
  周视图跟过去）。
- **不做时区处理。** 所有日期都是**本地日期**（`new Date(y, m, d)`），
  不碰 UTC。跨时区的排程（同一个会议在东京和纽约显示不同日期）需要
  `Intl.DateTimeFormat` + 明确的 IANA 时区，不在这层的职责里。
- **农历范围 1900–2100。** 超出范围时 `cell.lunar` 为 `null`，
  格子退化成只有公历 —— **不会显示错误日期**。要更早或更晚的农历，
  得换一张表并重新验证农历的逐日连续性。**公历节日与假日不受这个限制** ——
  它们不看农历表，2150 年的元旦照样标得出来。
- **节假日不含调休。** 只标固定日期当天。清明、国庆的实际放假区间每年
  由国务院公布（连休几天、哪天补班），内置一张「某年放几天」的表等于
  每年改一次代码，改错时没有任何东西会报错。需要放假日历时在 `#day`
  插槽里自己标。
- **只有内置清单里的节日。** 万圣夜、母亲节、教师节之外的行业节日都不在
  里面。`festivalOf` 返回 `null` 不代表那天不重要 —— 业务自己的节点
  由 `#day` 插槽表达。
- **节气按北京时间。** 节气是「太阳黄经到 15° 整数倍的那一刻」，
  那一刻落在哪一天取决于时区。这里固定北京时间，与中国的法定节气日期一致。
  西方用户的春分可能显示为前一天。
- **节气与节日不做二次校正。** 香港、台湾、韩国的农历节日与大陆有差异
  （例如韩国的除夕、中秋日期算法不同）。这张表是大陆口径。
- **不是日期选择器。** 需要「选一个日期填进表单」用 `UiDatePicker`
  （浮层、输入框、区间、清除）。日历是**页面级的表面**，铺在页面里长期
  显示、常与右侧详情联动。
- **`isDisabled` 返回 `true` 的日子仍然显示。** 禁用的日子要看得见 ——
  「这个周末不能约」本身就是信息。要隐藏就自己过滤 `#day`（不推荐：
  格子空着比灰着更让人困惑）。
- **格子高度是下限不是定值。** 默认 68px（周历 108px，窄容器 48px），
  插槽内容多了格子会长高，翻月时高度可能变 —— 所以月视图固定 6 行，
  只在同一页内变化，不会「翻页时整页跳动」。
- **宽度铺满父容器，没有 `max-width`。** 最好的观感在 420–760px。
  超过 900px 时一格超过 120px，农历那行会显得小得可怜 ——
  这时把日历放进卡片或两列布局里，而不是拉满整页。

## ⑥ 交互与键盘

- **点格子选中。** 点击任意非禁用格 → 更新 `v-model`、发 `pick`。
- **翻页**：标题行左右两个按钮。月视图 ±1 月，周视图 ±7 天。翻页发
  `panel-change`，需要按页取数据时监听它。
- **网格是 roving tabindex**：整张网格只有**一个** Tab 停靠点（当前焦点格），
  方向键在格间移动，Tab 再按一次就离开网格。一个月 42 格如果每格都能 Tab，
  用户要按 42 次才能穿过去。

| 键 | 作用 |
|---|---|
| `←` `→` | 前后一天 |
| `↑` `↓` | 前后一周 |
| `Home` `End` | 行首 / 行尾 |
| `PageUp` `PageDown` | 上一页 / 下一页 |
| `Enter` `Space` | 选中当前格 |

移动焦点**不选中**，`Enter` / `Space` 才选中 —— 与系统日历、Google 日历一致。
方向键走到面板边界时自动翻页，焦点落在新页的同一天（月末收口到当月最后一天）。

- **禁用的格子跳过。** 方向键路过禁用格时会继续朝同方向找下一个可用的，
  找不到就停在原处 —— 不会把焦点丢进一个不能选的格子里。
- **读屏**：每个格子是 `gridcell`，可访问名称是
  「2026-11-13，十月初五，立冬，今天」这样拼起来的；`aria-selected`
  标选中、`aria-current="date"` 标今天、`aria-disabled` 标禁用。
  网格本身有 `aria-label`（当前月份），翻页后读屏会念出新的月份。
- **`#day` 里的按钮 / 链接**：在格子里塞按钮时，在按钮上按 `Enter` 只触发
  按钮自己，不会顺带选中那一天。这时要选中日期，仍要点格子空白处或
  在格子获得焦点时按 `Enter`。
