<template>
  <!-- 后台：操作审计，倒序（最新在上） -->
  <div v-if="variant === 'audit'" class="tldemo">
    <UiTimeline :items="auditItems" order="desc" label="操作记录" />
  </div>

  <!-- 前台：官网发展历史，正序 + 图文混排 -->
  <div v-else-if="variant === 'history'" class="tldemo">
    <UiTimeline :items="historyItems" label="发展历程" />
  </div>

  <!-- 图片布局：1 / 2 / 3 / 4 张 + 超长图 -->
  <div v-else-if="variant === 'images'" class="tldemo">
    <UiTimeline :items="imageItems" label="图片布局" />
  </div>

  <!-- 字段组合：作者 / 附加数据 / 操作 / 序号 / 语义色 -->
  <div v-else-if="variant === 'fields'" class="tldemo">
    <UiTimeline :items="fieldItems" label="订单流转" />
  </div>

  <!-- 横向：有序号、超宽时横向滚动 -->
  <div v-else-if="variant === 'horizontal'" class="tldemo">
    <UiTimeline
      :items="historyItems"
      direction="horizontal"
      label="横向发展历程"
    />
  </div>

  <!-- 加载中：末尾挂一个 pending 节点，可自定义文字 -->
  <div v-else-if="variant === 'pending'" class="tldemo">
    <UiTimeline
      :items="auditItems.slice(0, 2)"
      order="desc"
      pending
      pending-text="正在加载更早的记录…"
      label="加载中"
    />
  </div>

  <!-- 圆点图标：icon 替换圆点内容（与 index 同时给时 icon 优先） -->
  <div v-else-if="variant === 'icons'" class="tldemo">
    <UiTimeline :items="iconItems" label="发布记录" />
  </div>

  <!-- preview=false：点图不开灯箱，改由 image-preview 事件自己接管 -->
  <div v-else-if="variant === 'preview-off'" class="tldemo">
    <UiTimeline
      :items="historyItems.slice(0, 1)"
      :preview="false"
      label="关闭灯箱"
      @image-preview="onImagePreview"
    />
    <p class="mdemo__hint" style="margin-top: var(--space-2)">
      已点 {{ previewCount }} 次。preview 关掉后组件不弹灯箱，
      只发 image-preview 事件 —— 要接自己的查看器就用这个。
    </p>
  </div>

  <!-- 灯箱：独立使用（不属于时间线） -->
  <div v-else-if="variant === 'lightbox'" class="tldemo">
    <div class="tldemo__grid">
      <button
        v-for="(img, i) in galleryImages"
        :key="img.src"
        type="button"
        class="tldemo__thumb"
        :aria-label="`查看第 ${i + 1} 张`"
        @click="openGallery(i)"
      >
        <img :src="img.src" :alt="img.alt" loading="lazy">
      </button>
    </div>
    <p class="sub">点任意一张打开灯箱，可左右切换、点图切原尺寸。</p>

    <UiLightbox
      v-model:open="lightboxOpen"
      v-model:index="lightboxIndex"
      :images="galleryImages"
      label="图片查看"
    />
  </div>

  <!-- 灯箱：单图（不显示左右切换与计数） -->
  <div v-else-if="variant === 'lightbox-single'" class="tldemo">
    <button type="button" class="tldemo__thumb tldemo__thumb--single" @click="singleOpen = true">
      <img :src="galleryImages[0]!.src" :alt="galleryImages[0]!.alt" loading="lazy">
    </button>
    <p class="sub">单张：不显示「1 / 1」，也不显示左右箭头。</p>

    <UiLightbox
      v-model:open="singleOpen"
      :images="[galleryImages[0]!]"
      label="单据查看"
    />
  </div>

  <!-- close 事件：等关闭动画走完后才发，页面上给可见反馈 -->
  <div v-else-if="variant === 'lightbox-close'" class="tldemo">
    <button type="button" class="tldemo__thumb tldemo__thumb--single" @click="closeOpen = true">
      <img :src="galleryImages[0]!.src" :alt="galleryImages[0]!.alt" loading="lazy">
    </button>
    <p class="sub">
      已关闭 {{ closeCount }} 次。
      <span v-if="lastClosedAt">最后一次：{{ lastClosedAt }}</span>
      <span v-else>点开再关掉，这里会记下来。</span>
    </p>

    <UiLightbox
      v-model:open="closeOpen"
      :images="galleryImages.slice(0, 2)"
      label="关闭时机"
      @close="onClosed"
    />
  </div>

  <!-- 装饰图：alt 传空串，读屏会跳过这张 -->
  <div v-else-if="variant === 'lightbox-decorative'" class="tldemo">
    <div class="tldemo__figure">
      <button
        type="button"
        class="tldemo__thumb tldemo__thumb--single"
        @click="decorOpen = true"
      >
        <img :src="decorImages[0]!.src" alt="" loading="lazy">
      </button>
      <p class="sub">包装示意图（旁边有文字说明，所以图本身对读屏是隐藏的）</p>
    </div>

    <UiLightbox v-model:open="decorOpen" :images="decorImages" label="包装示意" />
  </div>

  <!-- 步骤条：纵向（审批流） -->
  <div v-else-if="variant === 'steps-vertical'" class="tldemo">
    <UiSteps :items="approvalSteps" :active="2" direction="vertical" label="审批流程" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiTimeline, UiLightbox, UiSteps } from "@/vue";
import type { TimelineItem, LightboxImage } from "@/vue";

/* ============================================================
   时间线 / 灯箱 / 步骤条纵向 的演示岛
   ------------------------------------------------------------
   ⚠️ 三组合并一个岛：它们都是列表或全屏结构，每个 variant 只差数据，
      拆成三个文件反而是三份重复的样式。
   ============================================================ */

defineProps<{ variant: string }>();

/* 图片一律用内联 SVG data URI —— 演示不能依赖外部图片文件，
   否则构建后 404、截图会拍到空白，而「图上压字」类检查也会失准。 */
function svg(w: number, h: number, label: string, bg: string): string {
  const text = `<text x="50%" y="50%" font-size="${Math.round(Math.min(w, h) / 6)}" fill="#fff" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${label}</text>`;
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/>${text}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(doc)}`;
}

const sq = { src: svg(400, 400, "1:1", "#41b5c2"), alt: "方形示例图" };
const wide = { src: svg(640, 360, "16:9", "#278a47"), alt: "宽幅示例图" };
const tall = { src: svg(300, 400, "3:4", "#bd3d37"), alt: "竖版示例图" };
const phone = { src: svg(200, 434, "9:19.5", "#722169"), alt: "手机截屏" };
const strip = { src: svg(120, 900, "1:7.5", "#775300"), alt: "滚动长截屏" };

/* ---------- 后台：操作审计 ---------- */

const auditItems: TimelineItem[] = [
  {
    id: "a3",
    time: "11-17 14:32",
    title: "张三（管理员）修改了收货地址",
    desc: "广东省深圳市南山区 → 广东省广州市天河区",
    tone: "warning",
    author: { name: "张三" },
    meta: [
      { label: "IP", value: "113.88.12.44" },
      { label: "来源", value: "后台 · Chrome / macOS" },
    ],
    actions: [{ label: "查看详情" }],
  },
  {
    id: "a2",
    time: "11-17 09:15",
    title: "系统自动任务：库存同步完成",
    tone: "success",
    meta: [{ label: "同步条数", value: "1,284" }],
  },
  {
    id: "a1",
    time: "11-16 22:40",
    title: "李四提交了退款申请",
    desc: "原因：商品与描述不符。等待客服处理。",
    author: { name: "李四" },
    actions: [{ label: "处理", tone: "danger" }],
  },
];

/* ---------- 前台：发展历史 ---------- */

const historyItems: TimelineItem[] = [
  {
    id: "h1",
    time: "2021 年",
    title: "在深圳成立",
    desc: "三个人、一间小办公室，从第一个客户开始。",
    images: [wide],
  },
  {
    id: "h2",
    time: "2023 年",
    title: "发布第一代产品",
    desc: "上线三个月，服务超过两千家企业。",
    images: [sq, tall],
  },
  {
    id: "h3",
    time: "2025 年",
    title: "完成 A 轮融资",
    desc: "团队扩张到八十人，开始进入海外市场。",
    images: [sq, wide, tall],
  },
];

/* ---------- 图片布局 ---------- */

const imageItems: TimelineItem[] = [
  { id: "i1", time: "1 张 · 原比例", images: [sq] },
  { id: "i2", time: "1 张 · 16:9", images: [wide] },
  { id: "i3", time: "1 张 · 3:4", images: [tall] },
  { id: "i4", time: "1 张 · 9:19.5", images: [phone] },
  { id: "i5", time: "1 张 · 1:7.5（超长图，裁到可视区）", images: [strip] },
  { id: "i6", time: "2 张", images: [sq, tall] },
  { id: "i7", time: "3 张", images: [sq, wide, tall] },
  { id: "i8", time: "4 张", images: [sq, wide, tall, phone] },
];

/* ---------- 字段组合 ---------- */

const fieldItems: TimelineItem[] = [
  {
    id: "f1",
    time: "11-17 14:32",
    title: "已发货",
    desc: "顺丰速运 · SF1234567890",
    index: true,
    tone: "success",
    author: { name: "仓库 · 王五" },
    meta: [
      { label: "运单号", value: "SF1234567890" },
      { label: "预计送达", value: "11-18 之前" },
    ],
    images: [wide],
    actions: [{ label: "查看物流" }, { label: "联系快递" }],
  },
  {
    id: "f2",
    time: "11-17 09:15",
    title: "已支付",
    index: true,
    meta: [{ label: "支付方式", value: "企业转账 · 尾号 4417" }],
    actions: [{ label: "查看凭证" }],
  },
  {
    id: "f3",
    time: "11-16 22:40",
    title: "订单创建",
    index: true,
    tone: "default",
  },
];

/* ---------- 圆点图标 ---------- */

const iconItems: TimelineItem[] = [
  { id: "ic1", time: "11-17 14:32", title: "v2.16.0 上线成功", icon: "check", tone: "success" },
  { id: "ic2", time: "11-16 18:20", title: "v2.15.1 上线失败，已回滚", icon: "alert-triangle", tone: "error" },
  { id: "ic3", time: "11-16 10:05", title: "构建完成", icon: "package" },
];

/* ---------- preview 关闭 ---------- */

const previewCount = ref(0);

function onImagePreview(): void {
  previewCount.value += 1;
}

/* ---------- 灯箱 ---------- */

const big = { src: svg(2000, 1200, "2000×1200", "#005760"), alt: "高分辨率图" };

/* 六张。⚠️ 不要只放 4 张 —— 「最多 4 张」是 UiTimeline 单条记录的限制，
   灯箱本身不限张数。演示刚好 4 张会让人以为灯箱也有上限。 */
const galleryImages: LightboxImage[] = [
  { src: wide.src, alt: "展台全景", caption: "展台全景" },
  { src: big.src, alt: "产品特写", caption: "点一下可以看原始尺寸" },
  { src: tall.src, alt: "包装细节" },
  { src: phone.src, alt: "现场照片" },
  { src: sq.src, alt: "展台另一角" },
  { src: strip.src, alt: "产品说明长图", caption: "长图可以上下滚动" },
];

/* ---------- close 事件 ---------- */

const closeOpen = ref(false);
const closeCount = ref(0);
const lastClosedAt = ref("");

function onClosed(): void {
  closeCount.value += 1;
  /* 用「第几次」而不是当前时间 —— 渲染期读时钟违反 SSR 硬规则，
     而且秒级时间戳对「关闭到底有没有发出来」没有额外信息。 */
  lastClosedAt.value = `第 ${closeCount.value} 次`;
}

/* ---------- 装饰图 ---------- */

const decorImages: LightboxImage[] = [
  { src: wide.src, alt: "", caption: "包装示意：送货车与纸箱" },
];

const decorOpen = ref(false);

const lightboxOpen = ref(false);
const lightboxIndex = ref(0);
const singleOpen = ref(false);

function openGallery(i: number): void {
  lightboxIndex.value = i;
  lightboxOpen.value = true;
}

/* ---------- 步骤条纵向 ---------- */

const approvalSteps = [
  { id: "submit", label: "提交申请" },
  { id: "finance", label: "财务审核" },
  { id: "manager", label: "总经理审批" },
  { id: "pay", label: "打款" },
];
</script>

<style scoped>
.tldemo {
  width: 100%;
}

.tldemo__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-2);
  max-width: 420px;
}

.tldemo__thumb {
  display: block;
  padding: 0;
  border: 0;
  background: none;
  border-radius: var(--radius-media);
  overflow: hidden;
  cursor: zoom-in;
  aspect-ratio: 1;
}

.tldemo__figure {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.tldemo__thumb--single {
  width: 200px;
  aspect-ratio: 16 / 9;
}

.tldemo__thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.tldemo__thumb:focus-visible {
  outline: 0;
  box-shadow: var(--focus-ring);
}
</style>
