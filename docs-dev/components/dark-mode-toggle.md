# UiDarkModeToggle 明暗模式切换

在浅色、深色、跟随系统之间循环切换，写 `<html data-theme>`，偏好存 `localStorage`。

## ① 外观

工具条上一个圆形图标按钮，与主色选择（`UiBrandPicker`）并排同尺寸。
图标跟着「用户选的模式」变：浅色是太阳，深色是月亮，跟随系统是显示器。

**图标按用户选的模式画，不按实际生效的明暗画。** 所以系统是浅色时选
「跟随系统」，看到的仍是显示器而不是太阳 —— 否则用户分不清自己是「手动
选了浅色」还是「跟着系统」。

点一下循环切换，整站明暗立即变化。下面这个按钮是真的：

<!-- demo: dark-mode-toggle -->

```vue
<UiDarkModeToggle />
```

它写的是 `<html data-theme>`，与主色（`data-brand`）是两条独立的轴。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiDarkModeToggle } from "ui-standards";
</script>

<template>
  <UiDarkModeToggle />
</template>
```

放在页头工具条里。页面里放一次就够。

### 防首屏闪白

组件在 `onMounted` 才接管，第一帧已经渲染过。**必须**把初始化脚本内联进
`<head>`，在样式之后、内容之前：

```html
<script>
  // 内容就是 THEME_INIT_SCRIPT，也可直接从包里导入再注入
  (function(){try{var m=localStorage.getItem("ui-theme-mode")||"system";var d=document.documentElement;if(m==="light"||m==="dark"){d.setAttribute("data-theme",m);}else{d.removeAttribute("data-theme");}}catch(e){}})();
</script>
```

跳过它就会看到白闪 —— 页面先按浅色画一帧，再跳到用户选过的深色。

### 自己管状态

要同步到后端、或做「显式三选一」的界面时，用 `useTheme()`。返回的同样是
`ref`，脚本里要写 `.value`：

```ts
import { useTheme } from "ui-standards";

const { mode, resolved, setMode, cycle } = useTheme({ defaultMode: "dark" });

// mode.value      用户选的模式 "light" | "dark" | "system"
// resolved.value  实际生效的明暗 "light" | "dark"（跟随系统时是系统的值）
setMode("dark");   // 显式指定
cycle();           // 按 浅色 → 深色 → 跟随系统 循环
```

`useTheme()` 还支持 `themeColor: { light, dark }`，把当前明暗同步到
`<meta name="theme-color">`，影响移动端浏览器的地址栏配色。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `defaultMode` | `"light" \| "dark" \| "system"` | `"system"` | 用户没手动切过时的默认模式 |
| `storageKey` | `string` | `"ui-theme-mode"` | localStorage 键名，同域多站时用来隔离 |
| `show-value` | `boolean` | `false` | 触发器带当前值文字（如「跟随系统（深色）」）。顶栏等纯图标场景保持默认关 |

## ④ 事件与插槽

无事件、无插槽。偏好自动存 `localStorage`；要拿切换回调或自己管状态，
用 `useTheme()`（见 ② 段）。

## ⑤ 边界

- **不处理首屏闪白。** 组件在 `onMounted` 才接管，必须靠 ② 段那段
  `<head>` 内联脚本。
- **不跨标签页同步。** 另一个标签页切换后，本页不会跟着变 —— `useTheme()`
  没有监听 `storage` 事件。要同步自己加监听。
- **不读后端偏好。** 只认 `localStorage`；服务端持久化要自己接。
- **不提供下拉式三选一。** 只有一个循环按钮。要显式列出三个选项，用
  `useTheme()` 自己搭 —— 那样也顺便解决了「按钮循环顺序难以预期」的问题。
- **不支持自定义图标。** 三个状态的图标固定。
- **只管明暗，不碰主色。** 主色是另一条轴，见 `UiBrandPicker`。

## ⑥ 交互与键盘

- 点击循环：浅色 → 深色 → 跟随系统 → 浅色。**「跟随系统」排在最后**，
  这样从深色回到浅色只需再点一下，不必被强制经过系统态。
- 键盘：`Tab` 聚焦，`Enter` / `Space` 切换。
- `aria-label` 说明当前模式；跟随系统时还会说明实际生效的是深还是浅
  （如「外观：跟随系统（深色）」）。
- 写的是 `<html data-theme>`；**跟随系统时移除该属性**，让
  `prefers-color-scheme` 生效 —— 不是写成 `data-theme="system"`。
- 系统偏好实时变化时，跟随模式下会立即响应，不需要刷新。
- 与主色那条轴互不干扰：深色 + 皇家紫可以同时生效。
