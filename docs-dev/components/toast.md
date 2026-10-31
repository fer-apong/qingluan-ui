# UiToast 轻提示

操作结果的顺带告知。全局队列，最多同时 3 条。

## ① 外观

浮在右上角的小提示条，左侧 3px 色条标记语气：成功（绿）、警告（黄）、
错误（红）、信息（蓝）。几秒后自己消失。

演示把三种语气并排摆出来（静态展示，真实 Toast 是浮层）。

<!-- demo: toast -->

```vue
<UiToast />
```

组件只提供承载容器，提示由 `useToast()` 推入：

```ts
const toast = useToast();

toast.success("提交成功", "我们会在 3 个工作日内与您联系");
toast.error("提交失败", "网络异常，请稍后重试");
```

最多同时显示 3 条，再多的排队。需要用户表态的请用 `UiModal`。


## ② 基础用法

```vue
<!-- App.vue：容器只放一次 -->
<template>
  <RouterView />
  <UiToast />
</template>

<script setup lang="ts">
import { UiToast } from "ui-standards";
</script>
```

```ts
// 任意组件里推送
import { useToast } from "ui-standards";

const toast = useToast();
toast.success("已保存");
toast.error("保存失败", { duration: 0 }); // 0 = 不自动关闭
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `closable` | `boolean` | `true` | 是否显示关闭按钮 |
| `regionLabel` | `string` | `"通知"` | 区域的可访问名称 |
| `closeLabel` | `string` | `"关闭提示"` | 关闭按钮的可访问名称 |

`useToast()` 的推送选项：`tone`（`info` / `success` / `warning` / `error`）、
`duration`（毫秒，`0` 为不自动关闭）。

## ④ 事件与插槽

无事件、无插槽。内容由 `useToast()` 推送。

## ⑤ 边界

- **只接受一条 message。** 不支持「标题 + 说明」两段式 —— 组件渲染成单个
  `.toast__text`。需要两段式请在自定义结构里手写 `.toast__title` / `.toast__desc` 结构。
- **不能同时出现超过 3 条**，超出会顶掉最早的。
- **不支持自定义位置。** 固定左下（或按 `.toast` 的定位），没有 placement 参数。
- **不支持操作按钮。** 需要在提示里点按钮请用 Modal 或页面内提示块。
- **容器只能放一个。** 每个页面各放一个会有多条容器叠加、卸载后提示丢失的问题。

## ⑥ 交互与键盘

- 点击关闭按钮移除；`duration` 到点自动消失。
- 容器 `aria-live="polite"`：不打断当前朗读。
- 错误级用 `role="alert"`，这是唯一会打断的场景。
- 容器 `Teleport` 到 `body`，不受父级布局影响。
