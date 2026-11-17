# UiLightbox 图片灯箱

点缩略图看大图。整屏黑底，可左右切换、点图切原尺寸。

**它不依赖时间线。** 商品图、单据查看、聊天图片、头像放大都用它。

## ① 外观

### 多图：可左右切换

<!-- demo-layout: stack -->
<!-- demo: lightbox-gallery -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiLightbox } from "ui-standards";
import type { LightboxImage } from "ui-standards";

const images: LightboxImage[] = [
  { src: "/gallery/1.jpg", alt: "展台全景", caption: "宽幅：适合展示场景" },
  { src: "/gallery/2.jpg", alt: "产品特写" },
  { src: "/gallery/3.jpg", alt: "手机截屏", caption: "手机截屏：按原尺寸可看清" },
  { src: "/gallery/4.jpg", alt: "包装细节" },
];

const open = ref(false);
const index = ref(0);

function openAt(i: number) {
  index.value = i;
  open.value = true;
}
</script>

<template>
  <button type="button" @click="openAt(0)">查看图片</button>

  <UiLightbox
    v-model:open="open"
    v-model:index="index"
    :images="images"
    label="图片查看"
  />
</template>
```

顶部：左侧计数 `2 / 4`（**单图时隐藏**），右侧「原尺寸 / 适应屏幕」切换
与关闭按钮。两侧箭头切换，`Esc` 关闭。

### 单图：没有切换也没有计数

<!-- demo-layout: stack -->
<!-- demo: lightbox-single -->

```vue
<UiLightbox v-model:open="open" :images="[images[0]!]" label="单据查看" />
```

单图时不渲染「1 / 1」，也不渲染左右箭头 —— 一个不能点的箭头比没有更糟。
**这是同一个组件的自动判断**，不需要额外属性。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiLightbox } from "ui-standards";
import type { LightboxImage } from "ui-standards";

const open = ref(false);
const images: LightboxImage[] = [{ src: "/receipt.jpg", alt: "付款凭证" }];
</script>

<template>
  <button type="button" @click="open = true">查看凭证</button>
  <UiLightbox v-model:open="open" :images="images" label="付款凭证" />
</template>
```

**挂在页面里一次就够了。** 它 Teleport 到 `body`，与触发按钮的位置无关。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `open` | `boolean` | `false` | 配 `v-model:open` |
| `images` | `LightboxImage[]` | 必填 | 1 张时不显示切换与计数 |
| `index` | `number` | `0` | 打开时停在第几张，配 `v-model:index`。越界会被钳住 |
| `label` | `string` | `""` | 对话框的可访问名称 |
| `closeLabel` | `string` | `"关闭"` | 关闭按钮的可访问名称 |

### `LightboxImage` 字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `src` | `string` | 是 | 图片地址 |
| `alt` | `string` | 是 | 替代文字。**装饰图传 `""`** —— 读屏会跳过，但类型上逼你表态 |
| `caption` | `string` | 否 | 底部说明。不传时用 `alt`；两者都没有则整块不渲染 |

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:open` | `(open: boolean)` | 打开 / 关闭 |
| `update:index` | `(index: number)` | 左右切换 |
| `close` | — | 关闭完成（退场动画之后）。要等动画走完再做后续动作时用它 |

**没有插槽。** 灯箱的形态极窄：一张图、一个计数、两个按钮。
开放插槽会让每个调用方都长出自己的排版，而它只有一种合理形态。

## ⑤ 边界

- **不做双指缩放 / 拖拽平移。** 「点击切原尺寸」覆盖了单据、图纸这类
  高分辨率图的真实需求（能按 1:1 看清文字）。手势要单独一套触摸事件，
  约 200 行。
- **不做缩略图条。** 4 张以内用不上；更多时用左右键。
- **不做下载 / 在新窗口打开。** 那是浏览器的功能，不是灯箱的。
- **不播视频。** 另一个组件。
- **不复用 `UiModal`。** 灯箱是全黑满屏、无标题栏无底栏，套模态框会带来
  一堆要覆盖的样式（宽度、圆角、阴影、内边距）。
- **`images` 为空时打开是一个空黑屏。** 组件不拦 —— 拦了会让
  「先 open 再填数据」这种异步用法失效。由你在打开前保证有图。
- **超长图（高/宽 > 3）不缩到视口高**，而是容器内纵向滚动 —— 一张
  1:6.8 的滚动长截屏缩到视口高只剩 47px 宽。
- **不自动播放、不做自动切换。** 读者看多久由他自己决定。

## ⑥ 交互与键盘

- **`Esc`** 关闭。原生 `<dialog>` 的 `cancel` 事件，组件拦掉默认行为后
  走自己的退场动画。
- **`←` `→`** 切换上一张 / 下一张。**循环** —— 从最后一张按「下一页」
  回到第一张。
- **点遮罩** 关闭；点图片本身**不**关闭（读者是在看图，不是想关）。
- **点图** 切「适应 / 原尺寸」。原尺寸下容器可滚动（大图 1:1 查看）。
- **`Tab`** 焦点锁在灯箱内：计数区、切换按钮、关闭、两侧箭头。
  关闭后焦点**还原到打开前的元素**（触发它的缩略图）。
- **滚动锁**：打开时页面不跟着滚，关闭后恢复原滚动位置。
- **读屏**：容器是 `role="dialog"`（原生 `<dialog>` 的 `showModal` 自动
  带上），可访问名称来自 `label`。图片由 `alt` 播报；计数是
  `aria-hidden`（数字变化频繁，播报会盖过图片描述）。
- **减少动效**：不做淡入淡出，直接出现。
