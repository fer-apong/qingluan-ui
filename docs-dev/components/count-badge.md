# UiCountBadge 计数角标

未读数、待办数这类「必须一眼看见」的强提示。高饱和警示红底 + 白字、
胶囊 18px（单字符即圆形），双模式同值。

**角标 ≠ 标签。** 状态分类（审批通过、草稿）用 [UiBadge 状态标签](badge.html)——
soft/outline 浅底深字，安静；角标是警报，两者的配色语言相反，不要互相冒充。

## ① 外观

### 警报档（默认）

<!-- demo-layout: stack -->
<!-- demo: count-badge-basic -->

```vue
<UiCountBadge :value="3" />
```

单字符时就是一枚圆角标；位数多了自动撑成胶囊。

### 安静档

<!-- demo-layout: stack -->
<!-- demo: count-badge-neutral -->

```vue
<UiCountBadge :value="8" tone="neutral" />
```

中性灰底，用于页签、菜单项里**成排出现**的计数——全刷成红色就是噪音，
红只留给真正要喊人的那个（铃铛未读）。

### 上限截断

<!-- demo-layout: stack -->
<!-- demo: count-badge-max -->

```vue
<UiCountBadge :value="128" :max="99" />
```

超过 `max` 显示「99+」，不把胶囊撑成长条。

### 纯点形态

<!-- demo-layout: stack -->
<!-- demo: count-badge-dot -->

```vue
<UiCountBadge dot />
```

8px 圆点，无数字——「有新的东西」的**存在提示**，数量不重要时用它
（页签新消息提示）。叠到文字右上角的定位壳由使用方给。

## ② 基础用法

角标本体是行内胶囊、**不带绝对定位**——叠在图标右上角的定位壳由使用方
给（绝对定位配方见「后台外壳」区块的铃铛）：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCountBadge } from "ui-standards";
const unread = ref(3);
</script>

<template>
  <span class="bell-wrap">
    <UiIconButton icon="bell" label="站内信" />
    <UiCountBadge v-if="unread > 0" :value="unread" :max="99" />
  </span>
</template>
```

`value <= 0` 时用 `v-if` 收起，渲染权在你手里。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `value` | `number \| string` | — | 计数值；字符串原样显示。空串不渲染。`dot` 模式下不需要传 |
| `max` | `number` | 不截断 | 数值超过时显示「{max}+」。通知类显式传 `:max="99"`；页签/侧栏的精确计数不传 |
| `tone` | `"danger" \| "neutral"` | `"danger"` | `danger` 警示红底白字；`neutral` 中性灰底（成排的安静计数） |
| `dot` | `boolean` | `false` | 纯点形态（8px 圆、无数字）：存在提示，数量不重要时用 |

## ④ 事件与插槽

无事件。

| 插槽 | 内容 |
|---|---|
| 默认 | 胶囊内的附加内容；配 `.u-sr-only` 给读屏补单位（如「 项」），视觉隐藏 |

## ⑤ 边界

- **只做两种色调，不做语义四档。** 计数角标存在的理由就是「必须一眼看见」；
  需要安静的状态分类用 UiBadge（状态标签）。语义红在深色会被提亮成浅色（那是为
  「深色块上的可读文字」服务的），角标因此走**固定警示红**专用令牌
  `--badge-count-bg`，不随深浅翻转、不随主色变化——底色语义与错误色、
  节假日红各不相同，将来各自漂移互不牵连。
- 本体不带绝对定位。 叠图标右上角的壳由使用方提供（`dot` 形态同理）。
- 空串不渲染。 `value` 传空串且未开 `dot` 时组件整体消失；「0 要不要
  显示」由调用方用 `v-if` 决定。
- **计数与点是两种语义。** 计数（`value`）回答「有几条」，点（`dot`）
  回答「有没有」——数量对用户有意义就用计数，只在「有无」层面提示就用点。

## ⑥ 交互与键盘

角标是纯展示、不可聚焦、不可交互（装饰性信息）。它依附的触发器
（铃铛按钮、页签）自己负责键盘与读屏；默认插槽的 `.u-sr-only`
负责给读屏补单位——念「3 项」而不是干巴巴一个「3」。
