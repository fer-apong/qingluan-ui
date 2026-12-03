# UiIcon 图标

内置 330 个界面图标与 71 个品牌 logo，`import` 即用，不需要配置 sprite 路径。
缺图标时用 `registerIcons()` 补，见 ⑤ 段。

## ① 外观

按像素取尺寸的方形图标，五档：16 / 20 / 24 / 32 / 48。**默认 20。**

颜色跟随文字色（`currentColor`），不单独设色。描边粗细由 CSS 给：默认
1.5，48px 档降到 1.25 —— 大图标用细线才不显笨重。

演示把同一个图标排在五个档位上：

<!-- demo: icon -->

```vue
<UiIcon name="search" :size="16" />
<UiIcon name="search" :size="20" />
<UiIcon name="search" :size="24" />
<UiIcon name="search" :size="32" />
<UiIcon name="search" :size="48" />
```

尺寸是**绝对像素**，不随父级字号缩放。只有这五档，传别的值落回 20。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiIcon } from "ui-standards";
</script>

<template>
  <!-- 装饰性图标：旁边有文字，读屏应跳过 -->
  <button class="btn btn--primary" type="button">
    <UiIcon name="plus" />
    新建产品
  </button>

  <!-- 只有图标、没有文字：必须给 label -->
  <UiIcon name="x" :size="20" label="关闭" />

  <!-- 品牌 logo：传 brand -->
  <UiIcon name="github" :size="24" brand />
</template>
```

**名字写错不报错，只是显示空白。** 控制台会警告一次，页面上看不出区别 ——
改完图标要真的看一眼。内置名有类型提示；自注册的名字没有，用 `hasIcon()`
先查：

```ts
import { hasIcon, listIcons } from "ui-standards";

hasIcon("rocket");     // 单个是否存在
listIcons();           // 全部已注册的名字
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `name` | `string` | — | **必需**。内置名有类型提示；自注册的名字直接写 |
| `size` | `16 \| 20 \| 24 \| 32 \| 48` | `20` | 绝对像素，不随字号缩放。别的值落回 20 |
| `brand` | `boolean` | `false` | 从品牌表查找（填充渲染） |
| `filled` | `boolean` | 自动判断 | 强制按填充渲染。标记里带 `fill="currentColor"` 且无 `stroke=` 时自动为真 |
| `label` | `string` | `""` | 可访问名称。只有图标没有文字时必传 |
| `strokeWidth` | `number` | `1.5` | 描边粗细，单位是 24×24 坐标系而非屏幕像素。填充图标上无效 |

`strokeWidth` 一般不要改 —— 五档尺寸的默认粗细已经配对，手工改会破坏
跨尺寸的视觉一致性。

## ④ 事件与插槽

无事件、无插槽。图标内容完全由 `name` 决定，不能往里面塞子元素。

## ⑤ 边界

- **不用外部 sprite。** 图标数据内联进 JS 包（约 160 KB 原始），换取
  `import` 即用、不需要部署 sprite 文件。代价是包体积。
- **内置的是精选集，不是全量。** 缺图标用 `registerIcons()` 补：名字 → 标记
  字符串，默认 24×24 视框；别的视框传 `{ body, viewBox }`；品牌加
  `{ brand: true }`。一次传整张表。
- **注册必须在应用入口同步完成。** 不能等接口返回或路由切换后再注册 ——
  已渲染的图标不会回头更新，会一直空着。
- **不做旋转 / 脉冲等动画。** 动效由使用方的 CSS 负责。
- **没有类名。** 图标是 SVG，不是 CSS 组件。不需要为每个图标生成 class，
  尺寸与颜色由组件和 `.icon` 类管。
- **同名会覆盖内置图标。** 替换某个图标时有用，但也会遮住库里那一份。
- **品牌图标必须传 `brand`。** 品牌是填充路径，用描边渲染会多出一圈边。
- **名字拼错不报错。** 渲染为空 + 控制台警告一次。自注册的名字没有类型
  提示，用 `hasIcon(name)` 查。

## ⑥ 交互与键盘

- 图标本身不可聚焦、不可点击。要能点用 `UiIconButton`，或自己包一层
  `.icon-btn` 并给 `aria-label`。
- **无 `label` 时** `aria-hidden="true"`，读屏完全跳过 —— 旁边已有文字时
  用这种。
- **有 `label` 时** `role="img"` + `aria-label`，读屏朗读该名称。这是
  「图标单独表意」的唯一正确做法。
- 图标 + 颜色的组合不能单独承载状态（色盲用户分不出红绿），必须配文字。
