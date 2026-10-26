# UiSwitch 开关

拨动即生效的二元设置。

## ① 外观

见文档站「表单与交互」页 06 节。默认轨道 44×24，小号 36×20。

<!-- demo: switch -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSwitch } from "ui-standards";

const notify = ref(true);
</script>

<template>
  <UiSwitch v-model="notify" label="接收订单通知" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `boolean` | `false` | 是否开启 |
| `label` | `string` | `""` | 右侧文字 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字 |
| `size` | `"sm" \| "md"` | `"md"` | 小号用于紧凑列表 |
| `disabled` | `boolean` | `false` | 禁用 |
| `name` | `string` | — | 表单字段名 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: boolean) => void` | 拨动时 |
| `change` | `(value: boolean) => void` | 同上，同时发出 |

**默认插槽**：替代 `label` 文字，可放富内容（如带链接的说明）。

## ⑤ 交互与键盘

- 点击轨道、滑块或文字任意位置都能切换 —— 整个 `<label>` 是可点区域。
- 键盘：`Space` 切换，`Tab` 聚焦。
- 读屏：底层是 `input[type=checkbox]`，额外带 `role="switch"`，
  播报为「开关，已打开 / 已关闭」而不是「复选框，已勾选」。
- 触摸设备上整行撑到 44px。

## ⑥ 边界

- **不是复选框。** 开关表示「立即生效」，拨动就保存；表单填完再提交的场景请用
  `UiCheckboxGroup`。混用会让用户不确定是否已生效。
- **不做二次确认。** 危险操作需要确认时，在 `@change` 里自己弹 `UiModal`。
- **不支持三态。** 没有"部分开启"的中间态。
- **不内置加载态。** 异步保存期间想显示 loading，用 `disabled` 加自定义文字。
