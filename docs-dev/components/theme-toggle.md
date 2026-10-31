# UiThemeToggle 主题切换

在浅色、深色、跟随系统之间循环切换，偏好存 `localStorage`。

## ① 外观

工具条上的圆形图标按钮。浅色显示太阳、深色显示月亮、跟随系统显示显示器。
点一下循环切换。

演示就是这个按钮，点它能当场看到整站明暗变化。

<!-- demo: theme-toggle -->

```vue
<UiThemeToggle />
```

它写的是 `<html data-theme>`，偏好存在 localStorage。与预置主色是两条
独立的轴：深色 + 皇家紫可以同时生效。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiThemeToggle } from "ui-standards";
</script>

<template>
  <UiThemeToggle />
</template>
```

**防首屏闪白**：把初始化脚本内联进 `index.html` 的 `<head>`，在样式之后、内容之前：

```html
<script>
  // THEME_INIT_SCRIPT 的内容；也可直接从包里导入这个常量再注入
  (function(){try{var m=localStorage.getItem("ui-theme-mode")||"system";var d=document.documentElement;if(m==="light"||m==="dark"){d.setAttribute("data-theme",m);}else{d.removeAttribute("data-theme");}}catch(e){}})();
</script>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `defaultMode` | `"light" \| "dark" \| "system"` | `"system"` | 用户没手动切过时的默认模式 |
| `storageKey` | `string` | `"ui-theme-mode"` | localStorage 键名，同域多站时用来隔离 |

## ④ 事件与插槽

无事件、无插槽。偏好自动存 localStorage。

需要自己管理状态（同步到后端、跨标签页同步）时用 `useTheme()`：

```ts
import { useTheme } from "ui-standards";
const { mode, resolved, setMode, cycle } = useTheme({ defaultMode: "dark" });
```

## ⑤ 边界

- **不处理首屏闪白。** 组件在 `onMounted` 才接管，第一帧已经渲染过。
  必须靠上面那段 `<head>` 内联脚本，**跳过它就会看到白闪**。
- **不跨标签页同步。** 另一个标签页切换后，本页不会跟着变（需要自己监听 `storage` 事件）。
- **不读后端偏好。** 只认 localStorage；服务端持久化要自己接。
- **不提供下拉式三选一。** 只有一个循环按钮；要显式三选项请用 `useTheme()` 自己搭。
- **不支持自定义图标。** 三个状态的图标固定。

## ⑥ 交互与键盘

- 点击循环：浅色 → 深色 → 跟随系统 → 浅色。
- 键盘：`Tab` 聚焦，`Enter` / `Space` 切换。
- `aria-label` 会说明当前状态；跟随系统时还会说明实际生效的是深还是浅。
- 写的是 `<html data-theme>`；跟随系统时**移除该属性**，让 `prefers-color-scheme` 生效。
- 系统偏好实时变化时，跟随模式下会立即响应，不需要刷新。
