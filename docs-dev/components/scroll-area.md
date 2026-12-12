# UiScrollArea 滚动区

统一的细轨滚动条 + 键盘可达的滚动区域。两件事手写都容易漏：暗色模式下浏览器默认滚动条突兀；滚动区域对键盘用户是死角（滚轮滚不到没有焦点的东西上）。

## ① 外观

### 带可访问名称（region 模式）

<!-- demo-layout: stack -->
<!-- demo: scroll-area-region -->

```vue
<UiScrollArea label="通知列表" style="max-height: 168px">
  <ul>
    <li v-for="n in 10" :key="n">第 {{ n }} 条通知 · 内容占位一行</li>
  </ul>
</UiScrollArea>
```

传 `label` 才有 `role="region"` + `tabindex="0"`：读屏能报「通知列表，区域」，键盘用户能 Tab 进来滚动。高度约束是使用方的事 —— 演示里用 `max-height` 造出「必须滚」的场景（真实场景由父容器限定，见 ② 基础用法）。

### 纯样式容器

<!-- demo-layout: stack -->
<!-- demo: scroll-area-plain -->

```vue
<UiScrollArea style="max-height: 168px">
  <ul>
    <li v-for="n in 10" :key="n">第 {{ n }} 行 · 内容占位一行</li>
  </ul>
</UiScrollArea>
```

不传 `label` 就只是滚动条样式的 div：不进 Tab 序、不抢焦点 —— 纯装饰容器不配拿焦点。

## ② 基础用法

**真实场景一律由父容器限定高度。** 组件不设高度：内容多高它就多高，父容器给高（flex 剩余空间、外层定高）就出滚动条 —— 典型后台用法是「壳的剩余空间全给滚动区」，头部固定、列表滚：

<!-- demo-layout: stack -->
<!-- demo: scroll-area-shell -->

```vue
<script setup lang="ts">
import { UiScrollArea } from "ui-standards";
</script>

<template>
  <div class="detail-pane">
    <header class="detail-pane__head">变更记录 · 头部固定</header>
    <UiScrollArea label="变更记录" style="flex: 1; min-height: 0">
      <ul>
        <li v-for="n in 12" :key="n">第 {{ n }} 条变更 · 时间与操作人占位</li>
      </ul>
    </UiScrollArea>
  </div>
</template>

<style scoped>
.detail-pane { display: flex; flex-direction: column; height: 260px; }
.detail-pane__head {
  flex: none;
  padding: var(--space-2) var(--space-3);
  border-bottom: var(--border-width) solid var(--border-subtle);
}
</style>
```

机制就两条：**父容器有确定高度**（演示舞台用固定高，真实项目里这个高度来自你的布局 —— `100dvh`、flex 剩余空间都行）；滚动区自己 `flex: 1` 拿剩余、`min-height: 0` 允许收缩出滚动。

快速验证时也可以直接给一个约束：

```vue
<UiScrollArea label="通知列表" style="max-height: 240px">
  <ul>
    <li v-for="n in 20" :key="n">第 {{ n }} 条通知</li>
  </ul>
</UiScrollArea>
```

① 的两个演示里写 `max-height` 同样是演示舞台的需要 —— 演示格里内容短，不造一个约束就没有滚动条可看，不是推荐用法。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `label` | `string` | `""` | 可访问名称。给了才有 region 语义与键盘滚动 |

## ④ 事件与插槽

**没有事件。** 滚动是原生行为，组件不代理 `scroll` 事件 —— 要监听就在内容上自己挂。

| 插槽 | 作用域 | 用途 |
|---|---|---|
| 默认插槽 | — | 滚动的内容 |

## ⑤ 边界

- **不做虚拟滚动。** 长列表全量渲染；上万行接专门的虚拟列表库。
- **不做隐藏滚动条。** `scrollbar-width` 是细轨不是消失 —— 滚动条是「还有内容」的信号，藏掉它内容就会被静默裁切。
- **不做吸顶 / 吸底滚动条。** 滚动条跟随内容；表格的滚动容器是 UiDataTable / UiTable 自带的，不必在外面再包一层。
- **内容内边距不内置。** 滚动条贴着内容边缘 —— 要留白在内容里自己给 padding。
- **`label` 是门槛不是装饰。** 没有名称的 region 是读屏噪音；拿不出一句话说明「这是什么区」就别给它焦点。

## ⑥ 交互与键盘

- **region 模式**（传了 `label`）：容器 `tabindex="0"`，Tab 进来后用方向键、PageUp / PageDown 滚动；焦点环与全站同一条 `--focus-ring`。
- **纯样式模式**：不进 Tab 顺序，键盘用户按页面自然顺序浏览内容 —— 内容本身可聚焦时（链接、按钮）不受影响。
- **读屏**：region 模式下进入时报「名称，区域」；离开时不另播报。
- **嵌套滚动区**：内层滚到底继续滚会带动外层（原生行为，`overscroll-behavior: contain` 只挡滚动链接不挡滚动本身）。
