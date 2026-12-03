# UiLightbox 图片灯箱

点缩略图看大图。整屏黑底，可左右切换、点图看原始尺寸。

商品图、单据查看、聊天图片、头像放大都用它 —— 它不依赖别的东西，单独就能用。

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
  { src: "/gallery/1.jpg", alt: "展台全景", caption: "展台全景" },
  { src: "/gallery/2.jpg", alt: "产品特写", caption: "点一下可以看原始尺寸" },
  { src: "/gallery/3.jpg", alt: "包装细节" },
  { src: "/gallery/4.jpg", alt: "现场照片" },
  { src: "/gallery/5.jpg", alt: "展台另一角" },
  { src: "/gallery/6.jpg", alt: "产品说明长图", caption: "长图可以上下滚动" },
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

顶部左侧是当前第几张（`2 / 6`），单张图片时不显示。右侧可以切换
「原尺寸 / 适应屏幕」，以及关闭。左右两侧的箭头翻页，`Esc` 也能关。

**张数不限。** 二十张的商品图库、两百张的相册都可以，用左右键翻。
（时间线里一条记录最多放 4 张图，那是版式需要；灯箱没有这个限制。）

### 单图：没有切换也没有计数

<!-- demo-layout: stack -->
<!-- demo: lightbox-single -->

```vue
<UiLightbox v-model:open="open" :images="[images[0]!]" label="单据查看" />
```

只有一张图时，不显示「1 / 1」，也不显示左右箭头 —— 一个点了没反应的
箭头比没有箭头更让人困惑。这是组件自己判断的，不用额外传什么。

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

一个页面里放一个就够了，放在哪里都行 —— 它出现在整个屏幕之上，
与触发它的按钮位置无关。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `open` | `boolean` | `false` | 是否打开。配 `v-model:open` 用 |
| `images` | `LightboxImage[]` | 必填 | 要看的图片。**张数不限**；只有一张时不显示切换与计数 |
| `index` | `number` | `0` | 打开时停在第几张（从 0 数）。配 `v-model:index` 用；超出范围会自动纠正 |
| `label` | `string` | `""` | 这组图片的名字，读屏用 |
| `closeLabel` | `string` | `"关闭"` | 关闭按钮的名字，读屏用 |

### `LightboxImage` 字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `src` | `string` | 是 | 图片地址 |
| `alt` | `string` | 是 | 图的替代文字，读不出来图时显示它。**纯装饰的图传空字符串** |
| `caption` | `string` | 否 | 底部说明。不传就用 `alt`；两者都没有就不显示这一行 |

### 装饰图：`alt` 传空字符串

旁边已经有文字说明的图，对读屏来说是多余的 —— `alt: ""` 会让它跳过。

<!-- demo-layout: stack -->
<!-- demo: lightbox-decorative -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiLightbox } from "ui-standards";
import type { LightboxImage } from "ui-standards";

const open = ref(false);

const images: LightboxImage[] = [
  { src: "/packaging.jpg", alt: "", caption: "包装示意：送货车与纸箱" },
];
</script>

<template>
  <button type="button" @click="open = true">查看示意图</button>
  <UiLightbox v-model:open="open" :images="images" label="包装示意" />
</template>
```

`alt` 是必填项，但可以传空字符串 —— **类型上逼你表态**，而不是漏写。
漏写时读屏会去念文件名（「p-a-c-k-a-g-i-n-g 点 j-p-g」），比没有更糟。

`caption` 仍然会显示，所以图上还是有说明文字。

## ④ 事件与插槽

| 事件 | 参数 | 什么时候发出 |
|---|---|---|
| `update:open` | `(open: boolean)` | 打开或关闭时 |
| `update:index` | `(index: number)` | 左右切换时 |
| `close` | — | 关闭动画结束之后。要等它彻底关掉再做下一件事时用它 |

### `close`：等关闭真的完成

`update:open` 在点击关闭的那一刻就发出，而 `close` 要等**淡出动画走完**。
要做「关掉之后再打开另一层」这类串联动作，用 `close`。

<!-- demo-layout: stack -->
<!-- demo: lightbox-close -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiLightbox } from "ui-standards";
import type { LightboxImage } from "ui-standards";

const open = ref(false);
const closeCount = ref(0);
const lastClosedAt = ref("");

const images: LightboxImage[] = [
  { src: "/gallery/1.jpg", alt: "展台全景" },
  { src: "/gallery/2.jpg", alt: "产品特写" },
];

function onClosed() {
  closeCount.value += 1;
  lastClosedAt.value = `第 ${closeCount.value} 次`;
}
</script>

<template>
  <button type="button" @click="open = true">查看图片</button>
  <p class="sub">已关闭 {{ closeCount }} 次。</p>

  <UiLightbox
    v-model:open="open"
    :images="images"
    label="关闭时机"
    @close="onClosed"
  />
</template>
```

**没有插槽。** 灯箱的形态很固定：一张图、一个计数、两个按钮。
留了插槽，每个项目都会排出自己的一套，反而不像同一个组件。

## ⑤ 边界

这些是它**做不到**的事。提前知道能省不少时间。

- **不支持双指缩放、拖拽平移。** 单据、图纸这类高分辨率图，点一下
  切到原尺寸就能看清文字；再复杂的缩放手势在手机上也要另做一套。
- **没有缩略图条。** 图少时用不上，图多时一条放不下 —— 两百张的相册
  缩略图条要横向滚很久，比自己翻还慢。统一用左右键。
- **不能下载、不能在新窗口打开。** 那是浏览器的功能；需要就让用户
  右键或用浏览器自己的操作。
- **不能播放视频。** 视频有静音、进度、全屏这些控件，是另一件事。
- **图片列表为空时打开，会看到一个全黑的屏幕。** 组件不会拦你 ——
  有些场景要先打开、数据随后才到。请在打开前确认有图。
- **特别长的图（高度超过宽度的 3 倍）不会缩到一屏高。** 那样一张
  手机滚动长截屏会被压成几十像素宽，什么都看不清。它在灯箱里是
  上下滚动着看的。
- **不会自动播放、不会自动翻页。** 看多久、看哪张，都由读者自己决定。

## ⑥ 交互与键盘

- **`Esc`** 关闭。
- **`←` `→`** 上一张 / 下一张。翻到最后一张再往后，会回到第一张。
- **点图片以外的地方** 关闭；**点图片本身不关闭** —— 读者是在看图，
  不是想关掉。
- **点图片** 在「适应屏幕 / 原尺寸」之间切换。切到原尺寸后，比屏幕大的
  图可以上下滚着看。图片本来就小于屏幕时，这个切换没有意义，
  顶部那个按钮会变成不可用。
- **`Tab`** 焦点始终在灯箱内循环，不会跑到背后的页面上。
  关闭后焦点回到打开它的那个按钮。
- **页面不会跟着滚。** 灯箱打开期间背后的页面锁住，关闭后回到原位置。
- **读屏**：会念出容器名字（`label`）和每张图的替代文字。
  「第几张 / 共几张」不单独播报 —— 翻页时数字一直在变，
  反复播报会盖住图片本身的描述。
- **系统开了「减少动态效果」时**，不做淡入淡出，直接出现。
