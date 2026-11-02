# UiFilterChips 行内筛选胶囊

筛选栏用的胶囊，一排十几个也不占半行。默认多选，传 `multiple` 可切成单选。

## ① 外观

高度固定 32px，选中态整块填色、不画勾。每种形式都配有产出它的代码，
左右并排；窄屏时自动上下堆叠。

### 多选 · 默认

默认就是多选，可以同时选任意几个。

<!-- demo: chips-md -->

```vue
<UiFilterChips v-model="picked" label="品类筛选" :options="categories" />
```

### 单选

传 `:multiple="false"`，一次只能选一颗。

<!-- demo: chips-single -->

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  :multiple="false"
  :options="categories"
/>
```

### 单选 · 未选

单选模式可以一个都不选（= 不限）。再点一次当前项即取消。

<!-- demo: chips-single-cleared -->

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  :multiple="false"
  :options="categories"
  hint="再点一次当前项可取消，回到「不限」"
/>
```

### 必填

<!-- demo: chips-required -->

```vue
<UiFilterChips v-model="picked" label="筛选条件" required :options="categories" />
```

### 错误态

<!-- demo: chips-error -->

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  required
  error="至少选择一个品类"
  :options="categories"
/>
```

### 整组禁用

<!-- demo: chips-disabled -->

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  disabled
  hint="当前无筛选权限"
  :options="categories"
/>
```

### 单项禁用

`options` 里某一项传 `disabled: true`，那颗胶囊整体降到 45% 不透明度、光标变成
禁止符，其余照常。

<!-- demo: chips-option-disabled -->

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  :options="categories"
  hint="「网络设备」暂停供应"
/>
```

```ts
const categories = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "network", label: "网络设备", disabled: true },
  { value: "mouse", label: "键鼠外设" },
];
```

## ② 基础用法

`v-model` 绑数组，和 `UiCheckboxGroup` 一样；区别只在视觉形态与占用高度。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiFilterChips } from "ui-standards";
import type { ChipOption } from "ui-standards";

const categories: ChipOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const picked = ref<(string | number)[]>(["laptop"]);
</script>

<template>
  <UiFilterChips v-model="picked" label="品类筛选" :options="categories" />
</template>
```

**单选模式的模型也是数组。** 传 `:multiple="false"` 后 `v-model` 仍然是数组，
只是长度在 0 和 1 之间：

```vue
<script setup lang="ts">
import { computed, ref } from "vue";

const picked = ref<(string | number)[]>([]);

/* 交给接口时取这一个值，空数组就是「不限」 */
const selected = computed(() => picked.value[0] ?? null);
</script>

<template>
  <UiFilterChips v-model="picked" label="品类筛选" :multiple="false" :options="categories" />
</template>
```

`v-model` 的类型不随 `multiple` 改变，是为了让两种模式能共用同一份数据与同一段
查询逻辑 —— 切换模式时不用改绑定的变量，也不用写类型守卫。

**和 `UiCheckboxGroup` 怎么选。** 胶囊横排、更紧凑、不画勾，适合筛选栏；
复选框组纵向、带方框勾选，适合表单。两者 `v-model` 都是数组，换组件不用改数据。

**和 `UiSegmented` 怎么选。** 看**能不能空**，而不是看单选还是多选：

- 几个互斥视图、选了就一定要有一个 → `UiSegmented`。它没有「未选」状态，
  默认不换行，也不带标签与校验（不是表单字段）。
- 筛选栏、选项可能多到要换行、允许「不限」→ 筛选胶囊。单选多选都行，
  单选时再点一次当前项就回到「不限」。

两者单选时长得相似，差别在「点当前项」：分段控件没反应（它必须有一项），
胶囊会取消（回到不限）。用户试一下就知道了。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `(string \| number)[]` | `[]` | 已选值数组（配 `v-model`） |
| `options` | `ChipOption[]` | 必填 | 选项列表，字段见 ③ 段末尾的第二张表 |
| `label` | `string` | `""` | 组标题。视觉上不显示，但读屏会播报 |
| `hint` | `string` | `""` | 帮助文字，显示在胶囊下方 |
| `error` | `string` | `""` | 错误文字。非空时显示在胶囊下方，并给组设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `multiple` | `boolean` | `true` | 多选。传 `false` 切单选：只能选一颗，再点当前项取消 |
| `disabled` | `boolean` | `false` | 整组禁用 |

`options` 数组里每一项（`ChipOption`）的字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `value` | `string \| number` | 是 | 选中后进数组的值 |
| `label` | `string` | 是 | 胶囊上的文字 |
| `disabled` | `boolean` | 否 | 该项不可点 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: (string \| number)[])` | 任一胶囊被选中或取消时，传出完整的已选数组 |

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  :options="categories"
  @update:model-value="filter"
/>
```

```ts
function filter(value: (string | number)[]) {
  // 每次都是完整数组；空数组表示「不限」
  console.log("筛选条件", value);
}
```

单选模式的回调签名**完全一样** —— 拿到的是长度 0 或 1 的数组。两种模式可以共用
同一个处理函数。

### 插槽

**没有插槽。** 胶囊内容只有 `label` 文字，放不了图标或计数。需要带计数的筛选
标签请看 `UiTabs`（药丸式，支持 `count`）。

## ⑤ 边界

- **不画勾。** 选中就是整块填色。加勾会把每项撑宽、文字左移，点选时整条筛选栏
  跟着跳动。需要明确的勾选语义请用 `UiCheckboxGroup`。
- **单选模式不会强制有值。** 再点当前项即取消，回到「不限」。要「必须选一个」的
  场景请用 `UiSegmented`，或者用 `required` 配自己的提交校验。
- **单选模式的语义是 toggle 按钮，不是 radiogroup。** 读屏播报「按下的按钮」，
  不会说「4 选 1」。原因是 `role="radio"` 会让读屏用户期待方向键在选项间移动，
  而本组件是 `Tab` 逐个走 —— 给出一个做不到的承诺不如给一个粗略的语义。
  `UiSegmented` 也是这个口径。
- **不支持「+N」折叠。** 选项太多时自己控制显示哪些。
- **不支持搜索。** 选项超过 10 个又需要搜索时，用 `UiPopover` 自己搭搜索面板。
- **不支持图标或计数。** 只有文字。

## ⑥ 交互与键盘

- **点击胶囊切换选中。** 多选模式各自独立；单选模式选中新的会替换旧的。
- **单选模式再点当前项 = 取消**，回到「不限」。这是它和 `UiSegmented` 最根本的
  区别 —— 分段控件点当前项没有反应。
- **`Tab`** 逐个聚焦，**`Space`** 切换（单选模式下 button 原生就是空格触发）。
- **读屏**：容器 `role="group"` + `aria-labelledby` 指向组标题；多选模式每项是
  复选框，播报「已选中 / 未选中」；单选模式每项是 `aria-pressed` 的切换按钮，
  播报「按下 / 未按下」。
- **高度固定 32px，触摸设备上不变**；点击区用伪元素撑到 44px —— 看起来紧凑、
  点起来够大。
- **禁用项**不响应点击，也会被 `Tab` 跳过；整颗胶囊压到 45% 不透明度、光标是
  禁止符，与「只是没选中」的暗色胶囊明显不同。
