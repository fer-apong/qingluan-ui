# UiProgress 进度条

长任务的进度。传 `value` 是确定进度，不传就是「在跑，但不知道多久」。

## ① 外观

### 两档高度与三种语义色

<!-- demo-layout: stack -->
<!-- demo: progress-tone -->

```vue
<UiProgress :value="62" label="上传中" />
<UiProgress :value="100" tone="success" label="已完成" />
<UiProgress :value="38" tone="error" label="失败" />
<UiProgress :value="62" size="md" label="大号" />
```

| 档位 | 高度 | 用于 |
|---|---|---|
| `sm`（默认） | 4px | 表格行内、文件列表 —— 挤在文字旁边 |
| `md` | 8px | 整页加载、批量导入 —— 大面积等待 |

### 不确定态

不传 `value` 就是不确定态：一条扫描线来回跑。

<!-- demo-layout: stack -->
<!-- demo: progress-indeterminate -->

```vue
<p class="sub">正在连接服务器…</p>
<UiProgress label="正在连接服务器" />

<p class="sub">正在校验文件…</p>
<UiProgress label="正在校验文件" size="md" />
```

**「不传 `value`」和「传 `value=0`」是两件事。** 前者说「不知道还要多久」，
后者说「确定进度是 0%」。用哪个由你知道多少决定，不是由样式决定。

### 按步数而不是百分比

`max` 改变满值。传 `max="5"` 就是「5 步里走了几步」：

<!-- demo-layout: stack -->
<!-- demo: progress-steps -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiButton, UiProgress } from "ui-standards";

const stepTotal = 5;
const stepDone = ref(2);
</script>

<template>
  <p class="sub">已完成 {{ stepDone }} / {{ stepTotal }} 项</p>
  <UiProgress :value="stepDone" :max="stepTotal" label="导入进度" />
  <UiButton size="sm" :disabled="stepDone >= stepTotal" @click="stepDone += 1">
    再完成一项
  </UiButton>
</template>
```

`max` 不是 100 时，读屏念的是「3 / 5」而不是百分比 —— 分不清「3/5」和
「60%」对用的人是负担。

### 旁边有可见读数时

<!-- demo-layout: stack -->
<!-- demo: progress-label -->

```vue
<div class="desc-demo__row">
  <span class="sub">导入订单.xlsx</span>
  <span class="sub desc-demo__pct">{{ pct }}%</span>
</div>
<UiProgress :value="pct" label="导入订单.xlsx" />
```

**有可见文字时仍然要传 `label`。** 可见文字与读屏名称是两套：读屏只念
`aria-label`，看不到旁边那行。「导入订单.xlsx」在这儿既是给人看的，
也是读屏唯一能知道「这是哪个文件的进度条」的来源。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiProgress } from "ui-standards";

const pct = ref(0);

async function upload(file: File) {
  /* 上传逻辑由你负责；这里只假设它回调进度 */
  await uploadWithProgress(file, (value) => {
    pct.value = value;
  });
}
</script>

<template>
  <UiProgress :value="pct" label="上传附件" />
</template>
```

**不内置请求逻辑。** 进度从哪来由你决定 —— 可以是 `XMLHttpRequest` 的
`upload.onprogress`、`fetch` + `ReadableStream` 的已读字节数，或者一个
轮询接口返回的百分比。

```vue
<!-- 不确定态：接口还没返回总大小的时候 -->
<UiProgress label="正在准备上传" />

<!-- 完成 -->
<UiProgress :value="100" tone="success" label="上传完成" />

<!-- 失败 -->
<UiProgress :value="pct" tone="error" label="上传失败" />
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `value` | `number` | `undefined` | 当前进度。**不传即不确定态**；传 `0` 是「确定进度为 0」 |
| `max` | `number` | `100` | 满值。传 5 表示按「第几步 / 共几步」用 |
| `size` | `"sm" \| "md"` | `"sm"` | 高度档位，4px / 8px |
| `tone` | `"brand" \| "success" \| "error"` | `"brand"` | 语义色。成功表示完成、失败表示出错 |
| `label` | `string` | `""` | 可访问名称。**旁边有可见文字时也要传** |
| `text` | `string` | `""` | 覆盖读屏读数，如「已完成 3 / 5 项」 |

**越界值会被钳住。** `value` 小于 0 按 0、大于 `max` 按 `max`；
画出来的宽度与读出来的数值用的是同一个钳过的值，不会出现
「条满了但读屏念 120%」。

## ④ 事件与插槽

**没有事件，也没有插槽。** 它是纯展示结构：给数值，画出来。

需要「进度条右边跟一个取消按钮」这类组合时，用布局包一层：

```vue
<div class="row">
  <UiProgress :value="pct" label="导入订单.xlsx" />
  <UiButton size="sm" tone="secondary" @click="cancel">取消</UiButton>
</div>
```

不做成插槽是刻意的：插槽一开，每条进度条都会长出自己的排版，
而进度条的排版只有一种合理形态。

## ⑤ 边界

- **不做请求。** 不内置上传、不轮询、不知道数据从哪来。它只接收一个数。
- **不做动画过渡的配置。** 宽度变化走 `--motion-progress`；系统开了
  「减少动态效果」时由 CSS 直接关掉，没有单独开关。
- **不做分段进度。** 多段（成功 / 失败 / 剩余）用三根进度条叠放，
  或自己画；组件只有一条填充。
- **不做环形。** 只有条形。环形进度在中文后台里几乎没有真实用途，
  而它要单独一套几何与动画。
- **不自动转 `success`。** 到 100 时仍是你配的色调。完成感由文案
  （`tone` + 旁边一句「上传完成」）表达，不是由组件猜。
- **没有可见的百分比文字。** 组件只画条；读数位置（右侧、下方、居中）
  取决于版面，由你摆。这也是为什么 `label` 必须传 —— 不加可见文字时，
  读屏唯一的名称来源就是它。
- **`value` 是 `undefined` 时不能传 `text`。** 不确定态没有数值可读，
  传了也不会播报（`aria-valuetext` 在不确定态下没有意义）。

## ⑥ 交互与键盘

- **没有交互。** 不可点、不可聚焦、不进 Tab 顺序。
- **读屏**：容器是 `role="progressbar"`，确定态带 `aria-valuemin="0"`、
  `aria-valuemax`、`aria-valuenow`、`aria-valuetext`。
  不确定态**省略 `aria-valuenow`** —— 这是 ARIA 表达「不知道进度」的标准做法。
- **数值变化时会播报**（取决于读屏设置，多数会节流到每秒一次），
  所以不必自己再写一个 `aria-live` 区域。
- **减少动效**：不确定态的扫描动画会停止，条停在靠左位置并降低不透明度 ——
  仍然看得出「这里在等」，而不是一条空白。
