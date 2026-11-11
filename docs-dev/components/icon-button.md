# UiIconButton 图标按钮

只有图标、没有文字的按钮。图标 20px 太小不能直接点，本组件把它包成
40px 的点击区域，并强制要求可访问名称。

**带文字的按钮用 [UiButton](button.html)。** 两者不是替代关系，判据是
「这个按钮有没有可能带文字」：工具条上一排纯图标用本组件（`label` 必填，
一排五个不会有人漏写名称）；一个位置现在只有图标、将来可能加文字，或者
既要有图标版又要有「图标 + 文字」版，用 `UiButton`（换形态不用换组件）。
两侧的 `size` 档位、`tone` 命名、焦点环与禁用态约定是对齐的
（本组件的 `neutral` 对应 `UiButton` 的 `secondary`）。

## ① 外观

方形按钮，中间一颗 20px 图标。四种形态：

| 形态 | 怎么给 | 用在哪 |
|---|---|---|
| 默认 | — | 工具条、卡片角上的次要操作 |
| 小号 | `size="sm"` | 表格行内、紧凑工具条 |
| 危险 | `tone="danger"` | 删除、清空 |
| 禁用 | `disabled` | 操作不可用时 |

<!-- demo: icon-button -->

```vue
<UiIconButton icon="search" label="搜索" />
<UiIconButton icon="settings" label="设置" size="sm" />
<UiIconButton icon="trash" label="删除这条记录" tone="danger" />
<UiIconButton icon="copy" label="复制" disabled />
```

**盒子 40px，图标恒 20px。** `size` 只改盒子（40 → 32），不缩小图标 ——
切档时图标的视觉重量保持一致，变的只有点击区域。触摸设备（视口 ≤767px
或 `pointer: coarse`）由 CSS 把盒子升到 44px，没有第三档可选。

### 切换型

收藏、置顶、静音这类「开 / 关」按钮，用 `aria-pressed` 表达状态。
按下时整块变品牌底色，再点一次关掉：

<!-- demo: icon-button-toggle -->

```vue
<script setup lang="ts">
import { ref } from "vue";

const starred = ref(false);
</script>

<template>
  <UiIconButton
    icon="star-filled"
    :label="starred ? '取消收藏' : '收藏'"
    :aria-pressed="starred"
    @click="starred = !starred"
  />
</template>
```

两条要注意：

- **`label` 要跟着状态变。** 「收藏」与「取消收藏」是两件事，读屏用户
  需要知道点下去会发生什么。
- **按下态视觉是 CSS 给的**（`.icon-btn[aria-pressed="true"]`），
  不需要自己写样式。`aria-pressed` 传布尔值即可 —— Vue 会把它正确渲染成
  `"true"` / `"false"`。

### 三种图标来源

线性图标、实心变体、品牌 logo 的渲染方式不同 —— 后两者是填充路径：

<!-- demo: icon-button-icons -->

```vue
<UiIconButton icon="search" label="搜索（线性）" />
<UiIconButton icon="star-filled" label="收藏（实心）" />
<UiIconButton icon="github" label="GitHub（品牌）" brand />
```

`-filled` 变体不需要额外传参，`filled` 会自动识别。品牌图标必须传
`brand`，否则会去界面图标表里找、找不到就渲染空白。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiIconButton } from "ui-standards";
</script>

<template>
  <!-- 最常见的形态：图标名 + 可访问名称 -->
  <UiIconButton icon="search" label="搜索" />

  <!-- 破坏性操作用 tone="danger" -->
  <UiIconButton icon="trash" label="删除这条记录" tone="danger" />

  <!-- 紧凑场景（表格行内、工具条）用 size="sm" -->
  <UiIconButton icon="settings" label="设置" size="sm" />
</template>
```

`label` 不是可选的装饰：它写进 `aria-label`（读屏念的）也写进 `title`
（鼠标悬停看到的）。只有图标时，这两个是用户唯一能知道它是干什么的地方。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `icon` | `string` | — | **必需**。图标名，与 `UiIcon` 的 `name` 同一套 |
| `label` | `string` | — | **必需**。可访问名称，写进 `aria-label`；同时作为 `title` |
| `title` | `string` | 取 `label` | 悬停提示。切换型按钮可传动态文案（如「取消收藏」） |
| `size` | `"md" \| "sm"` | `"md"` | 盒子 40 / 32px。**不改变图标尺寸**，恒为 20px |
| `tone` | `"neutral" \| "danger"` | `"neutral"` | `danger` 换成语义错误色，用于删除、清空 |
| `brand` | `boolean` | `false` | 图标来自品牌库（填充路径） |
| `filled` | `boolean` | 自动判断 | 强制按填充渲染。**一般不要传** —— 传 `false` 会关掉自动识别，让 `-filled` 与品牌图标被多描一圈边 |
| `disabled` | `boolean` | `false` | 禁用：不可点、不可聚焦，颜色降到 `--text-muted` |
| `type` | `"button" \| "submit" \| "reset"` | `"button"` | 原生 `type`。默认 `button`，避免在 `<form>` 里误触发提交 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `click` | `MouseEvent` | 原生点击。禁用时不触发 |

**没有插槽。** 图标由 `icon` 决定。

其余属性（`aria-pressed`、`aria-expanded`、`data-*`、`class`）原样透传到
`<button>`，与写原生按钮时一致 —— 所以切换态、展开态这类 ARIA 状态直接
写在组件上即可。

## ⑤ 边界

- **图标不能换尺寸。** 两档 `size` 下图标都是 20px。要 24px 或 48px 图标
  配按钮，用 `UiButton` 的默认插槽 + `icon-size`。
- **不是带文字的按钮。** 需要「图标 + 文字」用 `UiButton`（`icon` 属性或
  `#icon` 插槽）。本组件的可访问名称完全由 `label` 承担，塞文字进去
  会让读屏念两遍。
- **只接受内置图标名。** 从内置精选集或 `registerIcons()` 注册过的表里按
  名字取。要放任意 SVG，用 `UiButton` 的 `#icon` 插槽。
- **`danger` 只改颜色。** 不做二次确认、不阻止点击 —— 删除确认由调用方
  自己接（通常是弹 `UiModal`）。
- **不做 tooltip。** 只有原生 `title`（单行、约 1 秒延迟、样式不可控）。
  需要多行提示、快捷键说明或跟随定位时，在外层包一个 `UiTooltip`。
- **`aria-pressed` 的视觉只有一种。** 按下 = 品牌底色，没有「部分按下」
  （`mixed`）的样式。

## ⑥ 交互与键盘

- **点击**：整个 40px（触摸 44px）方块可点，不只是图标那 20px。
- **Tab**：正常进入 Tab 顺序，`Enter` / `Space` 触发。
- **焦点环**：`box-shadow: var(--focus-ring)`，与全站其他按钮一致。
- **禁用**：`disabled` 后不可聚焦、不响应点击，读屏念「按钮，不可用」。
- **切换型**：`aria-pressed="true"` 时读屏念「切换按钮，已按下」；
  再按一次变「未按下」。这是原生 `aria-pressed` 行为，不需要额外处理。
- **读屏**：名称来自 `label`；`title` 不参与可访问名称计算，所以不会
  念两遍。
- **悬停**：约 1 秒后浏览器显示 `title`。这只是补位，不要指望它承载
  必要信息 —— 触摸设备上完全不出现。
