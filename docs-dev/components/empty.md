# UiEmpty 空状态

「这里没有内容」时，同时说明发生了什么、为什么、现在能做什么。

## ① 外观

一块居中的提示区：图标、标题、一句说明、一个「现在能做什么」的按钮。
虚线边框，表示这里本该有内容。

演示里是两种语义：还没创建过（主按钮引导创建）、筛选没结果
（次按钮引导清除条件）。

<!-- demo: empty -->

```vue
<UiEmpty
  icon="package"
  title="还没有添加产品"
  desc="添加后可以在这里管理产品信息、使用要点和试验数据"
>
  <template #action>
    <button class="btn btn--primary btn--sm" type="button">添加第一个产品</button>
  </template>
</UiEmpty>
```

`action` 插槽要给出下一步动作。没有动作的空状态等于死路。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiEmpty } from "ui-standards";
</script>

<template>
  <UiEmpty
    icon="package"
    title="还没有添加产品"
    desc="添加后可以在这里管理产品信息、使用要点和试验数据"
  >
    <template #action>
      <!-- 按钮用类名：目前没有 UiButton 组件 -->
      <button class="btn btn--primary btn--sm" type="button">添加第一个产品</button>
    </template>
  </UiEmpty>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `icon` | `string` | `"list-search"` | Tabler 图标名 |
| `title` | `string` | `""` | 标题 |
| `desc` | `string` | `""` | 说明 |

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| `#icon` | 替换默认图标 |
| `#title` | 标题（覆盖 `title`） |
| `#desc` | 说明（覆盖 `desc`） |
| `#action` | 下一步动作按钮。**强烈建议提供** |

无事件。

## ⑤ 边界

- **不做插图。** 只支持单色图标。需要插画请用 `#icon` 换成 `<img>` 或 SVG。
- **不区分"加载中"与"无数据"。** 加载态用 `UiSkeleton`，两者语义不同。
- **不自动居中。** 它自己居中，但父容器需要给它宽度；在 flex 行里会塌成内容宽。
- **不内置操作按钮。** `#action` 必须自己给。只写「暂无数据」等于死路 ——
  用户不知道是没权限、加载失败、还是真的没有。

## ⑥ 交互与键盘

- 组件本身不接收焦点、无键盘行为。
- 焦点与键盘全由 `#action` 里的按钮承担。
- 读屏：标题与说明是普通文本，按文档顺序朗读。
