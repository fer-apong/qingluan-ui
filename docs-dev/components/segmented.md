# UiSegmented 分段控件

切换状态用的分段按钮：点了只是换个视图或筛选条件，不提交、不跳转。

## ① 外观

整体是一个容器，选中项是品牌浅染底（`--surface-tint-2` + `--text-on-tint`）—— 和
树选中、筛选胶囊选中态、药丸式标签页选中态用同一套视觉语言；品牌实心全站只留给
主按钮与控件态（勾选 / 开关 / 滑杆）。每种形式都配有产出它的代码，左右并排；
窄屏时自动上下堆叠。

选中态只靠底色区分，不画描边、不投影。轨道用 `--control-track`（控件轨道档，
与开关同源），外接盒高度钉在控制件档上（md = 36px = 轨道 3 + 内件 30 + 轨道 3，
全整数）—— 与输入框、按钮放同一行必然齐平。浅染配对由主题生成器保证对比度，
深浅两模式同语言。

### 三项

最常见的用法：列表的「全部 / 在售 / 已下架」这类状态切换。

<!-- demo: segmented-md -->

```vue
<UiSegmented v-model="view" label="商品状态" :options="views" />
```

```ts
const views = [
  { value: "all", label: "全部" },
  { value: "on", label: "在售" },
  { value: "off", label: "已下架" },
];
```

### 四项

上限建议 5 项；再多会被容器宽度挤压换行。

<!-- demo: segmented-wide -->

```vue
<UiSegmented v-model="region" label="区域" :options="regions" />
```

```ts
const regions = [
  { value: "north", label: "华北" },
  { value: "east", label: "华东" },
  { value: "south", label: "华南" },
  { value: "west", label: "西南" },
];
```

### 单项禁用

选项里带 `disabled: true` 的那一项点不动，其余照常。禁用项整体降到 45%
不透明度、光标变成禁止符，和「只是没被选中」的暗色文字区分得开。

<!-- demo: segmented-option-disabled -->

```vue
<UiSegmented v-model="scope" label="数据范围" :options="scopes" />
```

```ts
const scopes = [
  { value: "7d", label: "近 7 天" },
  { value: "30d", label: "近 30 天" },
  { value: "quarter", label: "本季度", disabled: true },
];
```

### 计数角标

`#option` 作用域插槽（`{ option, active }`）自定义按钮内容。通知类
红点是标准形态：叠在文字右上角的小圆点（`UiBadge` 是带文字的标签，
放在分段文字后面不是角标）；计数为 0 时不渲染。

<!-- demo: segmented-badge -->

```vue
<UiSegmented v-model="box" label="站内信视角" :options="boxes">
  <template #option="{ option }">
    <span class="segmented__label">
      {{ option.label }}
      <i v-if="option.value === 'received' && unread > 0" class="seg-dot" />
    </span>
  </template>
</UiSegmented>
```

```ts
const boxes = [
  { value: "received", label: "收到的" },
  { value: "sent", label: "我发送的" },
];
const unread = ref(1);
```

红点样式自备（三行要点：绝对定位出文字右上角 + `--color-error-main`
纯色圆点）：

```css
.segmented__label { position: relative; }
.seg-dot {
  position: absolute;
  top: -3px;
  right: -9px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-error-main);
}
```

## ② 基础用法

`v-model` 绑选中项的 `value`。必须有一项被选中 —— 它没有「空」状态。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSegmented } from "ui-standards";
import type { SegmentedOption } from "ui-standards";

const views: SegmentedOption[] = [
  { value: "all", label: "全部" },
  { value: "on", label: "在售" },
  { value: "off", label: "已下架" },
];

const view = ref("all");
</script>

<template>
  <UiSegmented v-model="view" label="商品状态" :options="views" />
</template>
```

**`label` 要有内容。** 它不显示在界面上，只作为组的可访问名称给读屏用。
不传时取语言包的「视图切换」—— 一页里有两组分段控件时，读屏会听到两个「视图切换」，
分不清哪个是哪个。所以每组的 `label` 都该写具体（「商品状态」「区域」）。

**和 `UiTabs` 怎么选。** 分段控件不切换内容面板，只是换个筛选条件；
有对应面板时用 `UiTabs`，它带 `role="tablist"` 与方向键导航。

**和 `UiFilterChips` 怎么选。** 看**能不能空**：

- 几个互斥视图、选了就一定要有一个 → 分段控件。它没有「未选」状态，
  点当前项没有反应。
- 筛选栏、选项多到要换行、允许「不限」→ `UiFilterChips`。传 `:multiple="false"`
  就是单选胶囊，再点当前项回到「不限」；而且它是表单字段，带 `label` /
  `hint` / `error` / `required`。

两者单选时长得相似，试试点一下当前项：没反应的是分段控件，会取消的是胶囊。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 当前选中值（配 `v-model`） |
| `options` | `SegmentedOption[]` | 必填 | 选项列表，字段见 ③ 段末尾的第二张表 |
| `label` | `string` | 语言包的「视图切换」 | 组的可访问名称，不显示在界面上 |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 外接盒 32 / 36 / 40（默认 36 = 控制件档），与按钮、输入件同排齐平 |

`options` 数组里每一项（`SegmentedOption`）的字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `value` | `string \| number` | 是 | 选中后写进 `v-model` 的值 |
| `label` | `string` | 是 | 按钮上的文字 |
| `disabled` | `boolean` | 否 | 该项不可点 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string \| number)` | 点击非当前项时。**点当前项不发事件** |

```vue
<UiSegmented v-model="view" label="商品状态" :options="views" @update:model-value="reload" />
```

```ts
function reload(value: string | number) {
  // 只在真的换了一项时才走到这里 —— 重复点当前项不会触发
  console.log("切到", value);
}
```

### 插槽

| 插槽 | 作用域 | 说明 |
|---|---|---|
| `option` | `{ option, active }` | 自定义按钮内容（计数角标这类附带信息）。不传时渲染 `label` 文字。`active` 是语义选中，与 `aria-pressed` 同源；选中底色的视觉交接归滑块管，内容别跟着闪 |

自定义时包一层 `span.segmented__label` 保持文字排版，徽标用 `UiBadge`。

## ⑤ 边界

- **不是按钮组。** 动作按钮请用普通 `<button>` 或 `UiIconButton`。给动作按钮挂
  `aria-pressed` 会让读屏念成「可开关的按钮」。
- **不是标签页。** 选项不对应独立面板，所以没有 `role="tablist"`，也不带面板切换
  与方向键导航。需要「点标签换内容」请用 `UiTabs`。
- **插槽只管内容，不管行为。** `#option` 能放徽标（见 ① 计数角标），
  但按钮的语义属性（`aria-pressed`、`disabled`）归组件管，插槽替换
  不了；滑钮几何量在按钮元素上，插槽内容不影响滑行。
- **不支持多选。** 单选语义；多选筛选用 `UiFilterChips`。
- **不支持横向滚动。** 选项多时会被容器宽度挤压换行，而不是滚动 ——
  适合 3–5 项，更多请改用 `UiFilterChips`。
- **必须有选中值。** 没有「一个都没选」的状态；`modelValue` 与所有 `value` 都不匹配时，
  所有项都显示为未选中，但这不是设计支持的用法。

## ⑥ 交互与键盘

- **点击某项切换选中态**，点当前项没有反应（也不发事件）。
- **按钮都是 `type="button"`**，在表单里不会误触发提交。
- **键盘**：`Tab` 逐个聚焦，`Enter` / `Space` 触发。焦点环是品牌色的 3px 外圈。
- **读屏**：容器 `role="group"` + `aria-label`；每项带 `aria-pressed`，播报为
  「按下的按钮」或「未按下的按钮」。
- **禁用项不响应点击**，也会被 `Tab` 跳过，光标是禁止符；视觉上整块压到 45%
  不透明度，与非活动项的暗色文字明显不同。
- **当前值恰好被禁用时**，选中块仍然显示（只是整体变淡）—— 数据变化导致
  当前选项失效时，用户仍能看出当前停在哪一项，而不是以为一项都没选。
