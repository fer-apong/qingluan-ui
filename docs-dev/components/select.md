# UiSelect 下拉选择

从一组固定选项里选一个。带标签、帮助文字、错误提示，键盘可完整操作。

## ① 外观

选中值显示在触发器里，未选择时显示占位文字。每种形式都配有产出它的代码，
左右并排；窄屏时自动上下堆叠。

### 默认

已选中一项。

<!-- demo: select-md -->

```vue
<UiSelect v-model="category" label="选择品类" :options="categories" />
```

### 未选择 · 占位

传 `placeholder` 后，值为空时显示占位文字并使用次要文字色。

<!-- demo: select-placeholder -->

```vue
<UiSelect
  v-model="category"
  label="选择品类"
  :options="categories"
  placeholder="请选择品类"
/>
```

### 必填

标签后出现红色星号。星号只是视觉标记，不产生浏览器原生校验。

<!-- demo: select-required -->

```vue
<UiSelect v-model="category" label="选择品类" required :options="categories" />
```

### 选填

标签后出现「选填」二字。用于「大部分字段必填、个别选填」的表单。

<!-- demo: select-optional -->

```vue
<UiSelect v-model="category" label="选择品类" optional :options="categories" />
```

### 错误态

传 `error` 即显示错误行，下拉框描边变红并带 `aria-invalid="true"`。

<!-- demo: select-error -->

```vue
<UiSelect
  v-model="category"
  label="选择品类"
  required
  error="请选择一个品类"
  :options="categories"
/>
```

### 禁用

整个控件不可展开、不可聚焦。

<!-- demo: select-disabled -->

```vue
<UiSelect
  v-model="category"
  label="可用品类"
  :options="[{ value: '', label: '暂无可用品类' }]"
  disabled
/>
```

### 单项禁用

选项里带 `disabled: true` 的那一项显示为灰、点不动，其余照常。

<!-- demo: select-option-disabled -->

```vue
<UiSelect
  v-model="category"
  label="选择品类"
  :options="categories"
  hint="「网络设备」当前缺货"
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

`options` 是一个数组，每项要有 `value` 与 `label`；`value` 存进 `v-model`，
`label` 是给人看的文字。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSelect } from "ui-standards";
import type { SelectOption } from "ui-standards";

const categories: SelectOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const picked = ref("");
</script>

<template>
  <UiSelect v-model="picked" label="选择品类" placeholder="请选择品类" :options="categories" />
</template>
```

**选项从接口来时。** 把接口数据映射成 `{ value, label }` 即可，组件不认识你的业务字段：

```ts
const res = await fetch("/api/categories").then((r) => r.json());
const options = res.map((item) => ({ value: item.id, label: item.name }));
```

**值什么时候确定。** `v-model` 在选中那一项时立即更新，不需要点确认。
需要「选完再查数据」时监听 `@change`。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 当前值（配 `v-model`） |
| `options` | `SelectOption[]` | 必填 | 选项列表，每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字，显示在控件下方 |
| `error` | `string` | `""` | 错误文字。非空时控件标红并设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `placeholder` | `string` | `""` | 未选择时显示的占位文字，同时启用占位样式 |
| `disabled` | `boolean` | `false` | 禁用整个控件 |
| `name` | `string` | — | 表单字段名 |
| `id` | `string` | 自动生成 | 覆盖自动 id，一般不要传 |

`SelectOption` 的字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `value` | `string \| number` | 是 | 选中后写进 `v-model` 的值 |
| `label` | `string` | 是 | 下拉里显示的选项文字 |
| `disabled` | `boolean` | 否 | 该项不可选 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string \| number)` | 选中某一项时 |
| `change` | `(value: string \| number)` | 与上一个同一时刻发出，便于只监听变化 |

```vue
<UiSelect v-model="picked" label="品类" :options="categories" @change="loadProducts" />
```

```ts
function loadProducts(value: string | number) {
  // 选中即触发，不需要额外确认
  console.log("按", value, "加载商品");
}
```

### 插槽

**没有插槽。** 选项由 `options` 数据决定，不支持自定义某一项的渲染（比如在选项里
放图标或多行文字）。需要富选项时用 `UiCardSelect`（卡片式、带说明）或
`UiMultiSelect`（多选）。下拉面板本身由组件渲染，样式与结构不可替换。

## ⑤ 边界

- **不支持搜索。** 选项多到需要输入筛选时，用 `UiMultiSelect`（它带搜索框）或
  自己做筛选。
- **不支持多选。** 需要选多个用 `UiMultiSelect`。
- **不支持自定义选项渲染。** 选项只能是一行文字 `label`，不能放图标或富内容。
- **过长的标签不会被截断成省略号。** 面板宽度随内容增长，超过视口会被压窄并出现
  滚动条 —— 标签建议自己在数据里缩短。
- **不做值校验。** `v-model` 里放一个不在 `options` 中的值不会报错，触发器显示为空，
  而这个值仍会原样提交。切换数据源时要记得同时清空或校正当前值。

## ⑥ 交互与键盘

- **点击触发器展开面板**，再点一次、点外部或按 `Esc` 关闭。
- **`↑` `↓`** 在选项间移动，**`Enter`** 确认当前项，**`Home` / `End`** 跳首尾。
- **展开后焦点在面板内**，不随鼠标移动跳到页面上。
- **禁用项会被跳过**，`↑` `↓` 不会停在上面。
- **读屏**：触发器带 `aria-expanded` / `aria-haspopup`，选中项带 `aria-selected`；
  标签通过 `for` / `id` 关联，帮助与错误文字进 `aria-describedby`。
- **禁用态**整体不可聚焦，Tab 会跳过它。
