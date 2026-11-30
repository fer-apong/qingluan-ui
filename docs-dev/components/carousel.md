# UiCarousel 轮播图

一块内容里轮流显示几张。图、卡片、视频都行 —— 组件只负责「换页」，
不认识里面放什么。

由两个组件组成：`UiCarousel` 是容器，`UiCarouselItem` 是每一张。属性、事件、
插槽都在这一页。

**高度由内容决定**，不用传。轮播会取最高的那张作为整块的高度，所以切换时
页面不会上下跳。要定高（整屏 banner、纵向）用 CSS 变量，见 ③ 段。

## ① 外观

### 首页大图

<!-- demo-layout: stack -->
<!-- demo: carousel-hero -->

```vue
<script setup lang="ts">
const heroes = [
  {
    img: "/img/workshop.jpg",
    alt: "车间全景：一排数控机床与操作台",
    title: "从原料到成品，全流程自有产线",
    lead: "三万平方米厂房，二十条自动线，交付周期比行业平均短三成。",
  },
  // …另外两张
];
</script>

<template>
  <UiCarousel label="首页推荐">
    <UiCarouselItem v-for="h in heroes" :key="h.title" :label="h.title">
      <div class="hero">
        <img :src="h.img" :alt="h.alt" />
        <div class="hero__body">
          <h3>{{ h.title }}</h3>
          <p>{{ h.lead }}</p>
        </div>
      </div>
    </UiCarouselItem>
  </UiCarousel>
</template>

<style scoped>
.hero { position: relative; height: 60svh; min-height: 320px; }
.hero img { width: 100%; height: 100%; object-fit: cover; }
.hero__body { position: absolute; left: 32px; right: 32px; bottom: 32px; color: #fff; }
</style>
```

**给 `img` 写明高度**（这里靠 `.hero` 的固定高度实现）。图片没加载完时
高度是 0，加载完才撑开 —— 那是自动高度的唯一真坑，见 ⑤ 段。

### 一屏好几张

人员介绍、产品对比这种「一屏三四个、还能翻」的用法。传 `per-view`：

<!-- demo-layout: stack -->
<!-- demo: carousel-people -->

```vue
<template>
  <UiCarousel :per-view="3" label="团队成员">
    <UiCarouselItem v-for="p in people" :key="p.name" :label="p.name">
      <div class="person">
        <img :src="p.img" :alt="p.alt" />
        <div class="person__body">
          <h3>{{ p.name }}</h3>
          <p class="person__role">{{ p.role }}</p>
          <p class="person__line">{{ p.line }}</p>
        </div>
      </div>
    </UiCarouselItem>
  </UiCarousel>
</template>
```

每张都是完整的卡片：图、边框、标题、文字，与平时写的卡片没有区别。

**`per-view` 是上限，实际张数看容器宽度。** 上面写的 3，容器窄到放不下三张
时会自动变成 2 张、1 张。每张卡里长的说明文字自己截两行（`line-clamp: 2`）——
轮播的高度取最高那张，说明不截断会把整块越撑越高。

**每次只前进一张**，不是一屏。点三下才看完 6 个人的后 3 个。

### 卡片效果

当前这张满宽居中，前后各露一截并缩小。点露出来的那张直接切过去。

<!-- demo-layout: stack -->
<!-- demo: carousel-card -->

```vue
<template>
  <UiCarousel effect="card" label="产品推荐">
    <UiCarouselItem v-for="p in products" :key="p.name" :label="p.name">
      <div class="product">
        <img :src="p.img" :alt="p.alt" />
        <h3>{{ p.name }}</h3>
        <p>{{ p.line }}</p>
      </div>
    </UiCarouselItem>
  </UiCarousel>
</template>
```

**一开始左右都有邻居。** 停在第 1 张时，左边露的是最后一张 —— 首尾是相接的，
不会出现「第一张左边一片空白」。翻到最后一张同样两边都有。

这个相接是**看距离**做的，不是把第一张复制一份放到末尾：所以读屏不会念两遍
同一个内容，Tab 也不会在末尾多走一遍。

**侧卡里的链接点不到。** 照上面那样直接点会切页。要让侧卡内容可交互，用
`effect="slide"` 并自己控制每张的宽度 —— 卡片效果里「点一块区域」只有一个
含义，这是刻意的。

不想让它循环就传 `:loop="false"`：到第一张时左边空着、上一张按钮变灰。

### 视频轮播

视频播完自动切下一张。轮播本身不认识视频，是视频的 `ended` 事件调了 `next()`：

<!-- demo-layout: stack -->
<!-- demo: carousel-video -->

```vue
<script setup lang="ts">
import { ref } from "vue";
const carousel = ref<InstanceType<typeof UiCarousel> | null>(null);
</script>

<template>
  <UiCarousel ref="carousel" label="产品视频">
    <UiCarouselItem label="视频：产品演示">
      <video
        src="/media/demo.mp4"
        muted
        playsinline
        controls
        @ended="carousel?.next()"
      ></video>
    </UiCarouselItem>
    <UiCarouselItem label="图片：产品封面">
      <img src="/media/cover.jpg" alt="产品封面" />
    </UiCarouselItem>
  </UiCarousel>
</template>
```

**视频轮播不要开 `autoplay`。** 开了会有两套时钟（定时器 + 视频播完），
看到一半被切走。视频自己播完时 `ended` 会切，中途要停就 `carousel.pause()`。

`muted` 与 `playsinline` 是浏览器的自动播放要求，不是组件加的 —— 视频要自己
带这两个属性才可能自动播放。

### 纵向

整屏 story、半屏公告那种一页一页往下翻的用法。

<!-- demo-layout: stack -->
<!-- demo: carousel-vertical -->

```vue
<template>
  <UiCarousel direction="vertical" label="工艺流程">
    <UiCarouselItem v-for="s in stories" :key="s.title" :label="s.title">
      <div class="story" :style="{ background: s.bg }">
        <h3>{{ s.title }}</h3>
        <p>{{ s.text }}</p>
      </div>
    </UiCarouselItem>
  </UiCarousel>
</template>
```

**纵向时触摸滑动默认是关的。** 往下滑是页面滚动的动作，轮播抢走它会让读者
划不动页面。真要开就传 `:swipe="true"`（适合独占整屏的场景）。

### 自动播放

<!-- demo-layout: stack -->
<!-- demo: carousel-autoplay -->

```vue
<template>
  <UiCarousel autoplay :interval="4000" label="最新动态">
    <UiCarouselItem v-for="s in banners" :key="s.title" :label="s.title">
      <div class="banner">{{ s.title }}</div>
    </UiCarouselItem>
  </UiCarousel>
</template>
```

默认是**不自动播的**，要开就传 `autoplay`。开了之后：

- 当前那个指示点上有一条进度，读者知道还剩多久
- 鼠标移上去暂停，移开继续
- 键盘 `Tab` 进去会停住，**并且不会自己恢复** —— 读屏用户正在读第 3 张，
  内容自己换到第 4 张，听到的东西与上下文就对不上了
- 系统开了「减少动态效果」时不启动
- 切到别的浏览器标签页时停表

### 缩略图条

关掉箭头和指示点，用一排缩略图控制；点大图打开灯箱（`UiLightbox` 已有）。

<!-- demo-layout: stack -->
<!-- demo: carousel-thumbs -->

```vue
<script setup lang="ts">
import { ref } from "vue";
const index = ref(0);
const open = ref(false);
const lightboxIndex = ref(0);
</script>

<template>
  <UiCarousel v-model:index="index" :arrow="false" :indicators="false" label="商品图">
    <UiCarouselItem v-for="(g, i) in gallery" :key="g.alt" :label="g.alt">
      <button type="button" @click="openLightbox(i)">
        <img :src="g.src" :alt="g.alt" />
      </button>
    </UiCarouselItem>
  </UiCarousel>

  <div class="thumbs">
    <button
      v-for="(g, i) in gallery"
      :key="g.alt"
      type="button"
      :aria-current="i === index ? 'true' : undefined"
      @click="index = i"
    >
      <img :src="g.src" :alt="g.alt" />
    </button>
  </div>

  <UiLightbox v-model:open="open" v-model:index="lightboxIndex" :images="gallery" label="商品大图" />
</template>
```

用 `v-model:index` 把轮播的当前页接到自己的缩略图上 —— 内置的指示点只是
「一条小圆点」，商品图需要的是能看清内容的缩略图，自己写反而更好。

### 控件适配：明暗档与按钮位置

图是暗色的（夜景、深色渲染图）时，默认控件跟容器文字色走，压在暗图上就
看不清了 —— `controls-tone` 把整套控件（前后按钮 + 指示点）换成亮色。
亮色图配 `"dark"`；图与容器明暗一致时用默认 `auto`，不必传。

按钮默认在画面**外**（两侧留槽，不遮挡内容）；`arrow-position="inside"`
让按钮贴到画面内缘 —— 窄容器下内容最大化，代价是按钮压图，
所以两者常配对出现：inside 压图 + `controls-tone` 定明暗。

<!-- demo-layout: stack -->
<!-- demo: carousel-tone -->

```vue
<template>
  <UiCarousel controls-tone="light" arrow-position="inside" label="夜景图集">
    <UiCarouselItem label="夜景一">
      <img src="/img/night-1.jpg" alt="城市夜景" />
    </UiCarouselItem>
    <UiCarouselItem label="夜景二">
      <img src="/img/night-2.jpg" alt="星空延时" />
    </UiCarouselItem>
  </UiCarousel>
</template>
```

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCarousel, UiCarouselItem } from "ui-standards";

const index = ref(0);
</script>

<template>
  <UiCarousel v-model:index="index" label="最新公告">
    <UiCarouselItem label="春季新品">
      <img src="/img/spring.jpg" alt="春季新品海报" />
    </UiCarouselItem>
    <UiCarouselItem label="门店活动">
      <img src="/img/event.jpg" alt="门店活动海报" />
    </UiCarouselItem>
    <UiCarouselItem label="服务升级">
      <img src="/img/service.jpg" alt="服务升级说明" />
    </UiCarouselItem>
  </UiCarousel>
</template>
```

### 三种控制方式

| 写法 | 当前页归谁 | 初始值 |
|---|---|---|
| `v-model:index="i"` | 你 | 你的 ref 决定 |
| `:index="i"` 不给更新 | 你（不给就翻不动） | 你的 ref 决定 |
| 都不传 | 组件内部 | 第 1 张 |

**传了 `index` 就是受控。** 只传 `:index` 不接 `@update:index`，点箭头不会动 ——
这是「受控」的正常表现，不是缺陷。

### 从外部翻页

```vue
<script setup lang="ts">
import { ref } from "vue";
const carousel = ref<InstanceType<typeof UiCarousel> | null>(null);
</script>

<template>
  <div class="bar">
    <button type="button" @click="carousel?.prev()">上一张</button>
    <button type="button" @click="carousel?.next()">下一张</button>
    <button type="button" @click="carousel?.goTo(0)">回到第一张</button>
    <button type="button" @click="carousel?.pause()">停止自动播放</button>
    <button type="button" @click="carousel?.resume()">继续</button>
  </div>

  <UiCarousel ref="carousel" autoplay>
    <UiCarouselItem v-for="s in slides" :key="s.id" :label="s.title">
      <img :src="s.src" :alt="s.alt" />
    </UiCarouselItem>
  </UiCarousel>
</template>
```

## ③ 属性

### UiCarousel

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `index` | `number` | 不传 | 当前第几张（0 起）。**传了它就是受控**，配合 `v-model:index` |
| `autoplay` | `boolean` | `false` | 自动播放 |
| `interval` | `number` | `3000` | 自动播放间隔（毫秒） |
| `duration` | `number` | `300` | 切换动画时长（毫秒） |
| `loop` | `boolean` | `true` | 到最后一张后回到第一张。**多张并排时不起作用**（卡片效果支持） |
| `direction` | `"horizontal" \| "vertical"` | `"horizontal"` | 翻页方向 |
| `effect` | `"slide" \| "fade" \| "card"` | `"slide"` | 切换效果 |
| `per-view` | `1 \| 2 \| 3 \| 4 \| 5` | `1` | 一屏最多几张。**实际看容器宽度**，见下 |
| `arrow` | `boolean` | `true` | 显示前后按钮 |
| `arrow-position` | `"outside" \| "inside"` | `"outside"` | 前后按钮在画面外（默认，两侧留槽不遮挡内容）还是画面内（贴图内缘，窄容器下内容最大化）。inside 时按钮压图，**建议配 `controls-tone` 显式定明暗**；图上关键内容避开左右边缘 |
| `indicators` | `boolean` | 多张时 `false`，否则 `true` | 显示指示点 |
| `swipe` | `boolean` | 横向 `true`、纵向 `false` | 触摸滑动 |
| `controls-tone` | `"auto" \| "light" \| "dark"` | `"auto"` | 控件（前后按钮 + 指示点）的明暗档。`auto` 跟容器文字色；**暗图配 `light`、亮图配 `dark`** |
| `label` | `string` | `"轮播图"` | 这一组内容的名称（读屏用） |

**`per-view` 是上限，不是承诺。** 容器宽 900px 时写 4 也只显示 3 张 ——
每张要留出至少约 270px，再窄就挤成一团。实际生效的张数由容器宽度决定
（不是视口宽度：同一个轮播放进侧栏和放进正文，结果不一样）。

**没有 `height` 属性。** 高度由内容决定（取最高的那张）。要定高就设 CSS 变量：

```vue
<!-- 整屏 banner -->
<UiCarousel style="--carousel-height: 70svh" label="首页推荐">…</UiCarousel>

<!-- 固定 420px -->
<UiCarousel style="--carousel-height: 420px" label="推荐">…</UiCarousel>
```

也可以在自己的样式表里给 `.carousel` 设，不需要内联。

### UiCarouselItem

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `label` | `string` | `""` | 这一张的名称。读屏念它；不传则念「第 2 张，共 6 张」 |

## ④ 事件与插槽

### UiCarousel 的事件

| 事件 | 载荷 | 何时触发 |
|---|---|---|
| `update:index` | `number` | 当前页变了。配合 `v-model:index` |
| `change` | `(current, prev)` | 同上，但**等切换动画结束之后**才发 |

`change` 适合埋点、翻到某张再去取数据 —— 它保证画面已经停稳。
`update:index` 在点击的那一刻就发，适合需要立刻响应的场景。

### UiCarousel 的方法

| 方法 | 作用 |
|---|---|
| `next()` | 下一张 |
| `prev()` | 上一张 |
| `goTo(index)` | 跳到第 index 张（0 起） |
| `pause()` | 停掉自动播放 |
| `resume()` | 恢复自动播放（没开 `autoplay` 时无效果） |

通过 `ref` 调用，见 ② 段。

### UiCarouselItem 的插槽

| 插槽 | 作用域 | 内容 |
|---|---|---|
| 默认 | `{ index, active, distance }` | 这一张的内容 |

`index` 是第几张，`active` 是不是当前那张，`distance` 与当前位置的距离
（有符号，上一张是 -1）。写自定义过渡效果时用这几个值，平时用不上。

## ⑤ 边界

- **`arrow-position="inside"` 时按钮压在画面上。** 组件默认把按钮放在
  两侧的槽里（不遮挡内容）是有实测理由的：压图的按钮曾挡住图上的标题
  （重叠约 20px）才改成留槽。inside 把选择权交回使用方——窄容器下
  内容最大化，代价是图上左右边缘不要放关键内容，且**建议配
  `controls-tone`**（按钮明暗继承容器文字色，压在明暗相反的图上会看不清）。
- **控件明暗是整组一档，不做逐张自适应。** `controls-tone` 由使用方按
  整组内容的主体明暗选定（维护者裁定：亮暗混杂的一组图不支持）——
  控件是同一套颜色，只能顾一头；明暗混排的图组自己挑一档或在图上垫
  半透明底（见「图片」页压字的做法）。
- **没有暂停按钮。** 自动播放时，视觉上的停止入口靠「鼠标移上去」和
  「键盘焦点进去」。**纯读屏用户、不移动焦点、不悬停鼠标时没有可见的停止
  入口** —— 项目要求 WCAG A 级合规时，自己放一个按钮调 `pause()`
  （② 段有完整写法）。
- **高度自动，所以要给内容一个确定的尺寸。** 图片没写 `width` / `height`
  或 `aspect-ratio` 时，加载前高度是 0、加载后才撑开，页面会跳一下；
  轮播里的图也别用 `loading="lazy"`（容器会在中途长高）。
- **矮的那张下方会留白。** 高度取最高那张，同一次轮播里的图应该同比例。
- **内容超高会被裁掉，不会出现内部滚动。** 轮播里一旦有内部滚动，触摸手势
  就分成两套（滑内容 / 滑轮播）。长的说明文字自己截断。
- **卡片投影会被裁掉。** 容器要 `overflow: hidden`（不然相邻的会露出来），
  而 `overflow-x: hidden` + `overflow-y: visible` 在 CSS 里不成立。卡片靠
  边框分层，或用内边距给投影留位置。
- **多张并排时 `loop` 不生效。** 回卷要反向滑过好几屏（看起来像倒带）。
  卡片效果不受这条限制 —— 它是逐张定位的，首尾相接很自然。
- **卡片效果下侧卡不可交互。** 点侧卡是切页，里面的链接点不到 —— 一块区域
  只能有一个含义。
- **卡片效果至少 3 张才成环。** 两张时「上一张」和「下一张」是同一张，
  环起来会让同一张卡片同时从左、右两边冒出来。
- **没有鼠标滚轮切换、没有桌面拖拽。** 滚轮会劫持页面滚动；桌面拖拽与
  「拖动图片另存」「选择文字」冲突，而桌面已经有箭头、指示点、方向键三条路。
- **没有缩略图条、没有「+N」遮罩。** 缩略图用 `v-model:index` 自己拼
  （① 段有写法）。
- **不认识图片，也不做懒加载 / `srcset`。** 组件对内容零假设，这些都在
  你写的 `<img>` 上。

## ⑥ 交互与键盘

- **前后按钮**：点一下换一张。到第一张 / 最后一张时按钮**变灰不可点**，
  不是消失 —— 消失会让「还有没有下一张」变成猜的。
- **指示点**：点第几个就去第几张。当前那个会拉长成胶囊。
- **方向键**：焦点在轮播里时，`←` / `→` 翻页（纵向时是 `↑` / `↓`）。
  `Home` 回第一张，`End` 跳最后一张。
- **Tab**：焦点会走到前后按钮、每个指示点。**看不见的那些张不占 Tab 顺序**
  （里面的链接键盘也进不去）。
- **自动播放时焦点进去就停**，并且不会自己恢复 —— 要让读屏用户继续，用
  `resume()`。
- **触摸**：横向轮播左右滑，超过一小段才切（轻轻一点不会误切）。手指从
  按钮、链接、输入框上开始时不算滑动。
- **系统开启「减少动态效果」时**切换瞬变（不滑不淡），自动播放不启动。
- **每张卡片的读屏播报**是「团队介绍，第 2 张，共 6 张」—— 传了 `label`
  就念 `label`，没传就只念序号。