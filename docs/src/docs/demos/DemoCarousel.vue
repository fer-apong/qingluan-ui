<template>
  <!-- 01 首页大图：图上压字。高度由内容给，组件不传 height -->
  <div v-if="variant === 'hero'" class="crdemo">
    <UiCarousel :autoplay="false" label="首页推荐">
      <UiCarouselItem v-for="h in heroes" :key="h.title" :label="h.title">
        <div class="crdemo__hero">
          <img :src="h.img" :alt="h.alt" class="crdemo__hero-img" />
          <div class="crdemo__hero-scrim" aria-hidden="true"></div>
          <div class="crdemo__hero-body">
            <p class="crdemo__hero-kicker">{{ h.kicker }}</p>
            <h3 class="crdemo__hero-title">{{ h.title }}</h3>
            <p class="crdemo__hero-lead">{{ h.lead }}</p>
          </div>
        </div>
      </UiCarouselItem>
    </UiCarousel>
  </div>

  <!-- 02 人员介绍：一屏 3 张完整卡（图 + 边框 + 标题 + 两行说明）。
       这是「内容可以是任意 HTML」的验收件 -->
  <div v-else-if="variant === 'people'" class="crdemo">
    <UiCarousel :autoplay="false" :per-view="3" label="团队成员">
      <UiCarouselItem v-for="p in people" :key="p.name" :label="p.name">
        <div class="crdemo__person">
          <div class="crdemo__person-photo">
            <img :src="p.img" :alt="p.alt" />
          </div>
          <div class="crdemo__person-body">
            <h3 class="crdemo__person-name">{{ p.name }}</h3>
            <p class="crdemo__person-role">{{ p.role }}</p>
            <p class="crdemo__person-line">{{ p.line }}</p>
          </div>
        </div>
      </UiCarouselItem>
    </UiCarousel>
  </div>

  <!-- 03 卡片效果：当前张满宽居中，前后各露一截并缩小。
       loop 默认开着 —— 停在第一张时左边露的是最后一张，两侧都有邻居 -->
  <div v-else-if="variant === 'card'" class="crdemo">
    <UiCarousel effect="card" :autoplay="false" label="产品推荐">
      <UiCarouselItem v-for="p in products" :key="p.name" :label="p.name">
        <div class="crdemo__product">
          <div class="crdemo__product-photo">
            <img :src="p.img" :alt="p.alt" />
          </div>
          <h3 class="crdemo__product-name">{{ p.name }}</h3>
          <p class="crdemo__product-line">{{ p.line }}</p>
        </div>
      </UiCarouselItem>
    </UiCarousel>
  </div>

  <!-- 04 视频播完自动切：由视频的 ended 事件调 next()，组件不认识视频 -->
  <div v-else-if="variant === 'video'" class="crdemo">
    <UiCarousel ref="videoCarousel" :autoplay="false" label="产品视频">
      <UiCarouselItem label="视频：产品演示">
        <div class="crdemo__video">
          <video
            :src="videoSrc"
            class="crdemo__video-el"
            muted
            playsinline
            controls
            @ended="videoCarousel?.next()"
          ></video>
        </div>
      </UiCarouselItem>
      <UiCarouselItem label="图片：产品封面">
        <div class="crdemo__video">
          <img :src="products[0]!.img" :alt="products[0]!.alt" class="crdemo__video-el" />
        </div>
      </UiCarouselItem>
      <UiCarouselItem label="视频：车间流程">
        <div class="crdemo__video">
          <video :src="videoSrc" class="crdemo__video-el" muted playsinline controls></video>
        </div>
      </UiCarouselItem>
    </UiCarousel>
    <p class="crdemo__hint">
      第一段播完会自动切到下一张 —— 视频自己发 ended，调用 next() 就够了。
    </p>
  </div>

  <!-- 05 纵向：整屏 story 那种形态。纵向滑动默认关（会和页面滚动抢手势） -->
  <div v-else-if="variant === 'vertical'" class="crdemo">
    <UiCarousel direction="vertical" :autoplay="false" label="工艺流程">
      <UiCarouselItem v-for="s in stories" :key="s.title" :label="s.title">
        <div class="crdemo__story" :style="{ background: s.bg }">
          <p class="crdemo__story-kicker">{{ s.kicker }}</p>
          <h3 class="crdemo__story-title">{{ s.title }}</h3>
          <p class="crdemo__story-text">{{ s.text }}</p>
        </div>
      </UiCarouselItem>
    </UiCarousel>
  </div>

  <!-- 06 自动播放 + 进度条 -->
  <div v-else-if="variant === 'autoplay'" class="crdemo">
    <UiCarousel autoplay :interval="4000" label="最新动态">
      <UiCarouselItem v-for="s in bannersSimple" :key="s.title" :label="s.title">
        <div class="crdemo__banner" :style="{ background: s.bg }">
          <h3 class="crdemo__banner-title">{{ s.title }}</h3>
          <p class="crdemo__banner-lead">{{ s.lead }}</p>
        </div>
      </UiCarouselItem>
    </UiCarousel>
    <p class="crdemo__hint">
      鼠标移上去暂停、移开继续；键盘 Tab 进去会停住，并且不会自己恢复。
    </p>
  </div>

  <!-- 07 缩略图条：关掉箭头与点，缩略图自己控制 index；点大图开灯箱 -->
  <div v-else-if="variant === 'thumbs'" class="crdemo">
    <UiCarousel v-model:index="thumbIndex" :arrow="false" :indicators="false" :autoplay="false" label="商品图">
      <UiCarouselItem v-for="g in gallery" :key="g.alt" :label="g.alt">
        <button type="button" class="crdemo__main-photo" @click="openLightbox(g)">
          <img :src="g.src" :alt="g.alt" />
        </button>
      </UiCarouselItem>
    </UiCarousel>

    <div class="crdemo__thumbs">
      <button
        v-for="(g, i) in gallery"
        :key="g.alt"
        type="button"
        class="crdemo__thumb"
        :class="{ 'crdemo__thumb--on': i === thumbIndex }"
        :aria-label="`第 ${i + 1} 张：${g.alt}`"
        :aria-current="i === thumbIndex ? 'true' : undefined"
        @click="thumbIndex = i"
      >
        <img :src="g.src" :alt="g.alt" />
      </button>
    </div>

    <UiLightbox
      v-model:open="lightboxOpen"
      v-model:index="lightboxIndex"
      :images="gallery"
      label="商品大图"
    />
  </div>

  <!-- 08 控件适配：整组内容是暗色图，配 light（亮色控件）+ 按钮
       压图（inside）——窄容器下内容最大化。图与容器明暗一致时
       用默认 auto 与 outside 即可，不必传 -->
  <div v-else-if="variant === 'tone'" class="crdemo">
    <UiCarousel controls-tone="light" arrow-position="inside" :autoplay="false" label="夜景图集">
      <UiCarouselItem v-for="g in nightGallery" :key="g.alt" :label="g.alt">
        <img :src="g.src" :alt="g.alt" class="crdemo__tone-img" />
      </UiCarouselItem>
    </UiCarousel>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiCarousel, UiCarouselItem, UiLightbox } from "@/vue";
import type { LightboxImage } from "@/vue";

/* ============================================================
   轮播图的演示岛
   ------------------------------------------------------------
   ⚠️ 每个演示都显式 :autoplay="false"，只有 autoplay 那一个开着 ——
      一屏几个轮播同时自己动，读者根本读不下去。
   ============================================================ */

defineProps<{ variant: string }>();

/* 图片一律内联 SVG：演示不能依赖外部图片文件，否则构建后 404、
   截图拍到空白，图上压字的对比度检查也会失准。 */
function svg(w: number, h: number, label: string, bg: string): string {
  const size = Math.round(Math.min(w, h) / 7);
  const doc =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
    `<rect width="100%" height="100%" fill="${bg}"/>` +
    `<text x="50%" y="50%" font-size="${size}" fill="#fff" text-anchor="middle" ` +
    `dominant-baseline="middle" font-family="sans-serif">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(doc)}`;
}

/* ---------- 01 首页大图 ---------- */

const heroes = [
  {
    img: svg(1600, 900, "车间全景", "#1f3a5f"),
    alt: "车间全景：一排数控机床与操作台",
    kicker: "自有工厂",
    title: "从原料到成品，全流程自有产线",
    lead: "三万平方米厂房，二十条自动线，交付周期比行业平均短三成。",
  },
  {
    img: svg(1600, 900, "质检台", "#3f2d5c"),
    alt: "质检台上排列的样品与量具",
    kicker: "质量控制",
    title: "每一批都留样，每一项都可追溯",
    lead: "入库、生产、出库三处留样，质量问题可在四小时内定位到批次。",
  },
  {
    img: svg(1600, 900, "发货区", "#274539"),
    alt: "装车完成的发货区",
    kicker: "交付",
    title: "当日下单，次日发车",
    lead: "华东、华南、华北三个中转仓，常备库存覆盖九成常规型号。",
  },
];

/* ---------- 02 人员介绍 ---------- */

const people = [
  { img: svg(400, 400, "张", "#8d6e63"), alt: "张明远的头像占位图", name: "张明远", role: "工艺工程师", line: "十二年现场经验，负责焊接工装的设计与验证。" },
  { img: svg(400, 400, "李", "#5d7a8f"), alt: "李静的头像占位图", name: "李静", role: "质量主管", line: "主导了三次全流程审核，把漏检率压到万分之二。" },
  { img: svg(400, 400, "王", "#7d6b43"), alt: "王海的头像占位图", name: "王海", role: "供应链负责人", line: "负责三家核心供应商的年度议价与产能协调。" },
  { img: svg(400, 400, "赵", "#61506b"), alt: "赵晴的头像占位图", name: "赵晴", role: "前端负责人", line: "把订单系统从四套后台合成一套，培训成本降了一半。" },
  { img: svg(400, 400, "陈", "#4d6670"), alt: "陈立的头像占位图", name: "陈立", role: "设备维护", line: "二十四小时值守，平均故障响应十一分钟。" },
  { img: svg(400, 400, "周", "#7a5a54"), alt: "周同的头像占位图", name: "周同", role: "客户成功", line: "跟进华东区四十家客户，续约率九成三。" },
];

/* ---------- 03 卡片效果 ---------- */

const products = [
  { img: svg(900, 600, "型号 A1", "#2f4858"), alt: "型号 A1 的产品图", name: "型号 A1", line: "标准款，交付最快" },
  { img: svg(900, 600, "型号 B2", "#4a5c3f"), alt: "型号 B2 的产品图", name: "型号 B2", line: "加厚款，承重更高" },
  { img: svg(900, 600, "型号 C3", "#6b4a5c"), alt: "型号 C3 的产品图", name: "型号 C3", line: "轻量款，便于搬运" },
  { img: svg(900, 600, "型号 D4", "#3a4a6b"), alt: "型号 D4 的产品图", name: "型号 D4", line: "定制款，按图生产" },
];

/* ---------- 04 视频 ---------- */

/* ⚠️ 用 new URL(..., import.meta.url) 引用静态文件，不要写死 "/docs/demo/xxx.mp4"：
   写死路径在构建后不存在（Vite 只把 import / new URL 认得的资源拷进 assets）。 */
const videoSrc = new URL("/docs/demo/carousel-flower.mp4", import.meta.url).href;
const videoCarousel = ref<InstanceType<typeof UiCarousel> | null>(null);

/* ---------- 05 纵向 ---------- */

const stories = [
  { kicker: "01", title: "选料", text: "钢材入库前逐批抽样，光谱仪确认成分。", bg: "linear-gradient(160deg,#243b53,#102a43)" },
  { kicker: "02", title: "成型", text: "数控折弯一次成型，误差控制在零点五毫米内。", bg: "linear-gradient(160deg,#3d2c4a,#1f1a2b)" },
  { kicker: "03", title: "装配", text: "工装定位后焊接，每条焊缝留影像记录。", bg: "linear-gradient(160deg,#3b3a26,#1f1f14)" },
  { kicker: "04", title: "出库", text: "三检合格贴标，扫码即可查到全流程记录。", bg: "linear-gradient(160deg,#24402f,#0f2618)" },
];

/* ---------- 06 自动播放 ---------- */

const bannersSimple = [
  { title: "春季新品已上线", lead: "四十款常规型号现货供应", bg: "linear-gradient(120deg,#243b53,#3c6e8f)" },
  { title: "老客户回访计划", lead: "每季度一次上门巡检，免费", bg: "linear-gradient(120deg,#3d2c4a,#6b4a7c)" },
  { title: "交付周期缩短", lead: "华东区实现次日发车", bg: "linear-gradient(120deg,#24402f,#3f6b4a)" },
];

/* ---------- 07 缩略图条 + 灯箱 ---------- */

const gallery: LightboxImage[] = [
  { src: svg(1200, 900, "正面", "#2f4858"), alt: "产品正面照" },
  { src: svg(1200, 900, "侧面", "#4a5c3f"), alt: "产品侧面照" },
  { src: svg(1200, 900, "细节", "#6b4a5c"), alt: "接缝处细节照" },
  { src: svg(1200, 900, "包装", "#3a4a6b"), alt: "出厂包装照" },
];

/* ---------- 08 控件明暗档 ---------- */
const nightGallery = [
  { src: svg(1200, 750, "夜景 · 一", "#141d2e"), alt: "深色底示意图一" },
  { src: svg(1200, 750, "夜景 · 二", "#101828"), alt: "深色底示意图二" },
];

const thumbIndex = ref(0);
const lightboxOpen = ref(false);
const lightboxIndex = ref(0);

function openLightbox(image: LightboxImage): void {
  lightboxIndex.value = gallery.findIndex((x) => x.alt === image.alt);
  lightboxOpen.value = true;
}
</script>

<style scoped>
.crdemo {
  width: 100%;
}

.crdemo__hint {
  margin: var(--space-3) 0 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}

/* ---------- 01 首页大图 ---------- */

.crdemo__hero {
  position: relative;
  height: 60svh;
  min-height: 320px;
  max-height: 520px;
  overflow: hidden;
}

.crdemo__hero-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.crdemo__tone-img {
  display: block;
  width: 100%;
}

/* 遮罩要压到文字区域够黑。p10 = 1.34 那次失败是「自有工厂」压在图里的
   亮部上 —— 渐变中段只有 0.1，小字正好落在那里。
   改法：底部更实（0.86），并且把过渡拉长到 70%，让文字带整体落在深区。 */
.crdemo__hero-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(8, 10, 14, 0.88) 0%,
    rgba(8, 10, 14, 0.62) 38%,
    rgba(8, 10, 14, 0.16) 70%,
    rgba(8, 10, 14, 0) 100%
  );
}

.crdemo__hero-body {
  position: absolute;
  left: var(--space-8);
  right: var(--space-8);
  bottom: var(--space-8);
  color: var(--color-neutral-0);
}

/* ⚠️ 不用 --text-inverse-muted（68% 透明白）：压这种深底时深色模式下
   实测只有 1.4:1。半透明白靠透明度分层在小字号上不成立 ——
   用不透明的浅灰，两种模式都是同一个值。 */
.crdemo__hero-kicker {
  margin: 0 0 var(--space-2);
  font-size: var(--fs-sm);
  letter-spacing: 0.08em;
  color: #dfe3e8;
}

/* ⚠️ 必须显式写白色。标题元素会继承站点的 h1–h4 标题色（近黑），
   压在深色图/渐变上只有 1.4:1 —— 对比度检查会直接失败。
   「父级设了 color」不等于标题会跟：继承会被元素自身的类型规则打断。 */
/* ⚠️ 这里不能用 --text-inverse：它在深色模式下翻成 #0a0a0a，
   而 hero 的底色（图片 + 深色遮罩）两种模式下都是深的 ——
   实测 1.2:1，字几乎消失。底色恒深，文字就恒浅，不要跟随主题翻转。
   与 UiToast 的 --surface-dark 同一条判例。 */
.crdemo__hero-title {
  margin: 0 0 var(--space-2);
  font-size: var(--fs-h3);
  line-height: 1.25;
  color: var(--color-neutral-0);
}

.crdemo__hero-lead {
  margin: 0;
  max-width: 44ch;
  font-size: var(--fs-ui);
  color: #e8ebee;
}

/* ---------- 02 人员卡 ---------- */

.crdemo__person {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--surface-card);
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-card);
  overflow: hidden;
}

.crdemo__person-photo {
  aspect-ratio: 1;
  overflow: hidden;
}

.crdemo__person-photo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.crdemo__person-body {
  padding: var(--space-4);
}

.crdemo__person-name {
  margin: 0 0 2px;
  font-size: var(--fs-h4);
  color: var(--text-heading);
}

.crdemo__person-role {
  margin: 0 0 var(--space-2);
  font-size: var(--fs-sm);
  color: var(--text-brand);
}

/* 两行截断：轮播的容器高度取最高那张，长说明会把整块拉高。
   ⚠️ 这不是组件的限制，是「一屏里每一张卡片等高」的排版要求。 */
.crdemo__person-line {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  font-size: var(--fs-sm);
  line-height: 1.6;
  color: var(--text-secondary);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

/* ---------- 03 商品卡 ---------- */

.crdemo__product {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--surface-card);
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-card);
  overflow: hidden;
}

.crdemo__product-photo {
  aspect-ratio: 3 / 2;
  overflow: hidden;
}

.crdemo__product-photo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.crdemo__product-name {
  margin: var(--space-4) var(--space-4) 2px;
  font-size: var(--fs-h4);
  color: var(--text-heading);
}

.crdemo__product-line {
  margin: 0 var(--space-4) var(--space-4);
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}

/* ---------- 04 视频 ---------- */

.crdemo__video {
  overflow: hidden;
  background: var(--color-neutral-900);
  border-radius: var(--radius-media);
}

.crdemo__video-el {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  background: #000;
}

/* ---------- 05 纵向 story ---------- */

.crdemo__story {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 360px;
  padding: var(--space-8);
  color: var(--color-neutral-0);
}

.crdemo__story-kicker {
  margin: 0 0 var(--space-3);
  font-size: var(--fs-sm);
  letter-spacing: 0.14em;
  color: #dfe3e8;
}

.crdemo__story-title {
  margin: 0 0 var(--space-3);
  font-size: var(--fs-h2);
  color: var(--color-neutral-0);
}

.crdemo__story-text {
  margin: 0;
  max-width: 40ch;
  color: #e8ebee;
}

/* ---------- 06 自动播放 ---------- */

.crdemo__banner {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 220px;
  padding: var(--space-8);
  color: var(--color-neutral-0);
}

.crdemo__banner-title {
  margin: 0 0 var(--space-2);
  font-size: var(--fs-h3);
  color: var(--color-neutral-0);
}

.crdemo__banner-lead {
  margin: 0;
  color: #e8ebee;
}

/* ---------- 07 缩略图条 ---------- */

.crdemo__main-photo {
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: var(--radius-media);
  background: none;
  cursor: zoom-in;
}

.crdemo__main-photo img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

.crdemo__main-photo:focus-visible {
  outline: 0;
  box-shadow: var(--focus-ring);
}

.crdemo__thumbs {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.crdemo__thumb {
  width: 72px;
  padding: 0;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: none;
  cursor: pointer;
}

.crdemo__thumb img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

.crdemo__thumb--on {
  border-color: var(--border-brand);
}

.crdemo__thumb:focus-visible {
  outline: 0;
  box-shadow: var(--focus-ring);
}
</style>