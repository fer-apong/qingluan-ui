# UiAlert 行内提示

页面里的常驻提示：错误摘要、需要处理的事项、系统通知。它与 UiToast 的分工 —— toast 管「操作后的即时反馈」，自己会消失；alert 是页面状态的一部分，停在原地直到情况变化。

## ① 外观

### 四档语气

<!-- demo-layout: stack -->
<!-- demo: alert-info -->

```vue
<UiAlert tone="info" title="系统将于周日 02:00 维护">
  维护期间预计停机 30 分钟，请提前保存正在编辑的内容。
</UiAlert>
```

信息档：需要知道、不需要行动的公告。

<!-- demo-layout: stack -->
<!-- demo: alert-success -->

```vue
<UiAlert tone="success" title="已保存">
  变更已生效，成员下次登录时使用新权限。
</UiAlert>
```

成功档：变更已生效的确认。

<!-- demo-layout: stack -->
<!-- demo: alert-warning -->

```vue
<UiAlert tone="warning" title="存储空间剩余 8%">
  达到上限后将无法上传附件，请清理过期文件或扩容。
</UiAlert>
```

警告档：不看会出事，但还没出事。

<!-- demo-layout: stack -->
<!-- demo: alert-error -->

```vue
<UiAlert tone="error" title="保存失败">
  登录名已被占用，换一个再试。
</UiAlert>
```

错误档：操作失败了，必须处理。**读屏播报也随语气分档**：error 打断当前播报（`role="alert"`），其余三档排队播报（`role="status"`）。

### 带动作区

<!-- demo-layout: stack -->
<!-- demo: alert-actions -->

```vue
<UiAlert tone="error" title="有 2 条记录同步失败">
  失败原因：网络超时。重试只处理失败的那两条。
  <template #actions>
    <button type="button" class="btn btn--sm">重试</button>
  </template>
</UiAlert>
```

用户看完就要动手的提示，把动作放在 `#actions` —— 按钮跟消息同行，不用再找。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiAlert } from "ui-standards";
</script>

<template>
  <UiAlert tone="error" title="保存失败">
    登录名已被占用，换一个再试。
  </UiAlert>
</template>
```

放进表单顶部做错误摘要：

```vue
<form class="stack">
  <UiAlert v-if="summary.length" :title="`有 ${summary.length} 项没填对`" tone="error">
    见下方标红的字段。
  </UiAlert>
  <!-- 字段们 -->
</form>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `tone` | `"info" \| "success" \| "warning" \| "error"` | `"info"` | 语气。决定配色、自动图标与读屏播报档位 |
| `title` | `string` | `""` | 标题；也可用 `#title` 插槽 |
| `text` | `string` | `""` | 正文；也可用默认插槽 |
| `icon` | `string` | `""` | 自定义图标（Tabler 图标名）。不传按语气自动给 |
| `noIcon` | `boolean` | `false` | 不渲染图标 |

## ④ 事件与插槽

**组件本身不发事件** —— 它是展示件，动作在 `#actions` 里自己接。

| 插槽 | 作用域 | 用途 |
|---|---|---|
| 默认插槽 | — | 正文。放链接、多行内容 |
| `title` | — | 覆盖标题 |
| `actions` | — | 动作区，渲染在消息右侧。放 1–2 个按钮 |

## ⑤ 边界

- **不做自动消失。** 会消失的是 UiToast；要消失的提示不该用 alert。
- **不做关闭按钮。** 提示何时撤走由页面状态决定（条件渲染 `v-if`），不是用户点掉的 —— 关闭权在数据，不在用户。
- **不做弹层形态。** 挂在页面流里，不浮起、不遮内容；全局横幅用 UiSiteHeader 或页面自己的布局。
- **图标自动但可换，语义色不可换。** 想要第五种颜色说明这不是四种语气之一 —— 回到「这个提示想说什么」重新归类。
- **error 的打断式播报要节制。** 一页同时挂几个 `role="alert"` 会连环打断读屏；只有「必须马上知道」的才用 error。

## ⑥ 交互与键盘

- **容器本身没有交互。** 不可聚焦；`#actions` 里的按钮自己进 Tab 顺序，行为与页面其他按钮一致。
- **读屏**：`error` 挂 `role="alert"`（立即播报），其余挂 `role="status"`（空闲时播报）。标题与正文都会被念出。
- **图标带 `aria-hidden`** —— 它是装饰，语义在文字里。
- **切语气时读屏不会重新播报**：role 变化不触发通知，内容变化才会。动态换文案的场景直接换整个组件（`v-if` / `:key`）。
