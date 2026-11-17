<template>
  <!-- ⚠️ 横向时容器要可聚焦：横向滚动是「看到后面几项」的唯一方式，
       键盘用户没有 tabindex 就永远看不到。
       纵向不需要 —— 页面本身就是纵向滚动的。
       与 .tablewrap 同一条硬规则（见 AGENTS.md）。 -->
  <ol
    v-if="displayItems.length > 0"
    class="timeline"
    :class="[
      `timeline--${direction}`,
      { 'timeline--index': hasIndex },
    ]"
    :aria-label="label"
    :tabindex="direction === 'horizontal' ? 0 : undefined"
    :role="direction === 'horizontal' ? 'region' : undefined"
  >
    <li
      v-for="entry in displayItems"
      :key="entry.item.id"
      class="timeline__item"
      :class="{ 'timeline__item--last': entry.last, 'timeline__item--pending': entry.pending }"
    >
      <!-- 轴：圆点 + 竖线（纵向）或圆点 + 横线（横向）。
           ⚠️ 线用 ::after 画在节点上，不占 DOM —— 它没有语义，
              多一个 span 只会让读屏读到空元素。 -->
      <span class="timeline__axis" aria-hidden="true">
        <span class="timeline__dot" :class="dotClass(entry.item)">
          <UiIcon v-if="entry.item.icon" :name="entry.item.icon" :size="16" />
          <template v-else-if="entry.item.index">{{ entry.index }}</template>
          <UiIcon v-else-if="entry.pending" name="loader-2" :size="16" class="timeline__spin" />
        </span>
      </span>

      <div class="timeline__body">
        <template v-if="entry.pending">
          <p class="timeline__pending-text" aria-live="polite">
            {{ pendingText || t("timeline.pending") }}
          </p>
        </template>

        <slot v-else name="item" :item="entry.item" :index="entry.dataIndex" :last="entry.last">
          <!-- 时间。⚠️ 只在有值时渲染 —— 空 <p> 会占掉一个行高，
               让「没有时间的记录」看起来像「时间没加载出来」。 -->
          <p v-if="entry.item.time" class="timeline__time">{{ entry.item.time }}</p>

          <p v-if="entry.item.title" class="timeline__title">{{ entry.item.title }}</p>

          <p v-if="entry.item.desc" class="timeline__desc">{{ entry.item.desc }}</p>

          <!-- 操作人。有 avatar 时渲染 UiAvatar，没有就只显示名字 -->
          <p v-if="entry.item.author" class="timeline__author">
            <UiAvatar
              v-if="entry.item.author.avatar"
              :src="entry.item.author.avatar"
              :name="entry.item.author.name"
              :alt="entry.item.author.name"
              size="xs"
            />
            <a
              v-if="entry.item.author.href"
              class="timeline__author-link"
              :href="entry.item.author.href"
            >{{ entry.item.author.name }}</a>
            <span v-else>{{ entry.item.author.name }}</span>
          </p>

          <!-- 图片。最多 4 张，超出由 normalize 截断并 warn 一次。
               preview 为真时点图打开灯箱（画廊 = 这一条的 4 张）。 -->
          <div
            v-if="entry.images.length > 0"
            class="timeline__images"
            :class="`timeline__images--${entry.images.length}`"
          >
            <!-- ⚠️ preview: false 时**不能**给按钮加 disabled。
                 文档承诺「无论 preview 真假都发 image-preview 事件」，
                 而 disabled 的按钮收不到 click —— 事件永远发不出来，
                 使用方也就没法接自己的查看器。实测踩过：
                 按钮 disabled 与「要发事件」是互相矛盾的。 -->
            <button
              v-for="(img, i) in entry.images"
              :key="img.src"
              type="button"
              class="timeline__image-btn"
              :class="{ 'timeline__image-btn--long': entry.longFlags[i] }"
              :aria-label="img.alt ? `${t('lightbox.view')}：${img.alt}` : t('lightbox.view')"
              @click="openPreview(entry, i)"
            >
              <img
                class="timeline__image"
                :class="{ 'timeline__image--long': entry.longFlags[i] }"
                :src="img.src"
                :alt="img.alt"
                loading="lazy"
                @load="onImageLoad"
              >
            </button>
          </div>

          <!-- 附加数据行：运单号、IP、耗时这类「标签 + 值」 -->
          <dl v-if="entry.item.meta?.length" class="timeline__meta">
            <template v-for="row in entry.item.meta" :key="row.label">
              <dt class="timeline__meta-label">{{ row.label }}</dt>
              <dd class="timeline__meta-value">{{ row.value }}</dd>
            </template>
          </dl>

          <!-- 操作 -->
          <div v-if="entry.item.actions?.length" class="timeline__actions">
            <a
              v-for="action in entry.item.actions"
              :key="action.label"
              class="timeline__action"
              :class="action.tone ? `timeline__action--${action.tone}` : undefined"
              :href="action.href ?? undefined"
              :role="action.href ? undefined : 'button'"
              :tabindex="action.href ? undefined : 0"
            >{{ action.label }}</a>
          </div>
        </slot>
      </div>
    </li>
  </ol>

  <!-- 灯箱：点图打开。scope 是这一条记录的图片，不是整条时间线的 -->
  <UiLightbox
    v-if="preview"
    v-model:open="lightboxOpen"
    v-model:index="lightboxIndex"
    :images="lightboxImages"
    :label="t('lightbox.gallery')"
  />
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import UiIcon from "./UiIcon.vue";
import UiAvatar from "./UiAvatar.vue";
import UiLightbox, { type LightboxImage } from "./UiLightbox.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiTimeline —— 时间线
   ---------------------------------------------------------
   按时间顺序展示「已经发生过的事」。它是**只读**的：全量显示每个
   时间点及其内容，没有「当前项」，也不显示「还没发生」的事 ——
   那是 UiSteps 的职责（进度 / 状态机）。

   ⚠️ 不假设只用于后台。官网发展历史、产品更新日志、项目案例流程
      都是一等场景，所以：支持 order="asc" 正序、支持 direction=
      "horizontal" 横向、支持图片。

   ⚠️ 字段全部可空，空则整块不渲染。只给 time 就是一条纯时间记录，
      只给图片就是一条图集。

   ⚠️ 顺序：数组顺序即显示顺序（order="asc"）。order="desc" 只反转
      **显示**，序号仍按数据顺序分配 —— index 表达「这是流程的第几步」，
      是数据事实，不是视觉位置。

   ⚠️ 图标与序号同时给时图标优先：一个圆点里放不下两样东西。
   ============================================================ */

export type TimelineTone = "default" | "success" | "warning" | "error";

export interface TimelineImage {
  src: string;
  /** 必填。装饰图传 "" —— 读屏会跳过，但类型上逼你表态 */
  alt: string;
}

export interface TimelineMeta {
  label: string;
  value: string;
}

export interface TimelineAction {
  label: string;
  href?: string;
  tone?: "default" | "danger";
}

export interface TimelineAuthor {
  name: string;
  avatar?: string;
  href?: string;
}

export interface TimelineItem {
  id: string | number;
  /** 已格式化的时间文字。⚠️ 组件不解析日期 —— 时区与格式是产品决定 */
  time?: string;
  title?: string;
  desc?: string;
  /** 语义色，只改圆点，不改整条背景 */
  tone?: TimelineTone;
  /** Tabler 图标名，替换圆点里的内容 */
  icon?: string;
  /** 圆点显示序号（按数据顺序，不随 order 反转） */
  index?: boolean;
  author?: TimelineAuthor;
  meta?: TimelineMeta[];
  /** 最多 4 张，超出截断并 console.warn 一次 */
  images?: TimelineImage[];
  actions?: TimelineAction[];
}

const props = withDefaults(
  defineProps<{
    items: TimelineItem[];
    direction?: "vertical" | "horizontal";
    /** asc = 数组顺序即显示顺序；desc = 反转显示 */
    order?: "asc" | "desc";
    /** 末尾挂一个加载节点（分页拉取时用） */
    pending?: boolean;
    /** 点图打开灯箱 */
    preview?: boolean;
    /** <ol> 的可访问名称 */
    label?: string;
    /** pending 节点的文字 */
    pendingText?: string;
  }>(),
  {
    direction: "vertical",
    order: "asc",
    pending: false,
    preview: true,
    label: "",
    pendingText: "",
  },
);

const emit = defineEmits<{
  /** 点了某张图。preview: false 时由使用方接管灯箱 */
  "image-preview": [item: TimelineItem, imageIndex: number];
}>();

const { t } = useUiLocale();

/* 图片上限 4 张。⚠️ 不画「+N」遮罩 —— 仓库没有图片容器之外的可点
   元素，遮罩会变成「看着可点、点了没反应」。截断 + 警告是诚实做法。 */
const MAX_IMAGES = 4;

/** 长图判定阈值：高 ÷ 宽 > 3（与灯箱同一套判据，理由见 UiLightbox） */
const LONG_RATIO = 3;

let warnedOverflow = false;

interface Entry {
  item: TimelineItem;
  dataIndex: number;
  index: number;
  last: boolean;
  pending: boolean;
  images: TimelineImage[];
  /** 与 images 一一对应：该图是否超长 */
  longFlags: boolean[];
}

/* 图片长宽比在「加载完成」时才知道。用响应式的 Record 记结果，
   加载后触发重渲染把该张切成超长形态。
   ⚠️ key 用 src —— 同一张图在两条记录里出现也共享结果，省一次解码。 */
const longMap = ref<Record<string, boolean>>({});

function onImageLoad(event: Event): void {
  const el = event.target as HTMLImageElement;
  if (!el.naturalWidth) return;
  const isLong = el.naturalHeight / el.naturalWidth > LONG_RATIO;
  /* ⚠️ 只写 longMap，不直接改 entry.longFlags —— computed 返回的是新对象，
      直接改它不会触发重渲染（改了也不生效，而且很难查）。
      longFlags 由 displayItems 每次从 longMap 重算。 */
  if (longMap.value[el.src] !== isLong) {
    longMap.value = { ...longMap.value, [el.src]: isLong };
  }
}

const displayItems = computed<Entry[]>(() => {
  const data = props.items;

  /* 先算数据顺序的序号，再按 order 反转显示 ——
     反转必须发生在「序号已经分配好」之后，否则 desc 时序号会反过来。 */
  const entries: Entry[] = data.map((item, dataIndex) => {
    let images = item.images ?? [];
    if (images.length > MAX_IMAGES) {
      if (!warnedOverflow && typeof console !== "undefined") {
        warnedOverflow = true;
        console.warn(
          `[UiTimeline] 单条记录最多 ${MAX_IMAGES} 张图，第 ${MAX_IMAGES + 1} 张起不渲染。` +
            `请在数据层裁剪，或改用别的展示方式。`,
        );
      }
      images = images.slice(0, MAX_IMAGES);
    }
    return {
      item,
      dataIndex,
      index: dataIndex + 1,
      last: false,
      pending: false,
      images,
      longFlags: images.map((img) => longMap.value[img.src] ?? false),
    };
  });

  const shown = props.order === "desc" ? [...entries].reverse() : entries;

  const withLast = shown.map((entry, i) => ({ ...entry, last: i === shown.length - 1 }));

  if (props.pending) {
    /* ⚠️ pending 永远在**视觉末尾**。desc 时视觉末尾是数组开头 ——
       分页加载「更早的记录」时，加载指示就该在那儿。
       它不参与序号分配。 */
    withLast.push({
      item: { id: "__pending__" },
      dataIndex: -1,
      index: 0,
      last: true,
      pending: true,
      images: [],
      longFlags: [],
    });
    /* 有 pending 时，原最后一条不再是 last（线要继续画到 pending 节点） */
    if (withLast.length > 1) withLast[withLast.length - 2]!.last = false;
  }

  return withLast;
});

const hasIndex = computed(() => props.items.some((item) => item.index));

function dotClass(item: TimelineItem): Record<string, boolean> {
  return {
    [`timeline__dot--${item.tone ?? "default"}`]: true,
    'timeline__dot--index': Boolean(item.index) && !item.icon,
  };
}

/* ---------- 灯箱 ---------- */

const lightboxOpen = ref(false);
const lightboxIndex = ref(0);
const lightboxImages = ref<LightboxImage[]>([]);

function openPreview(entry: Entry, start: number): void {
  /* ⚠️ 无论 preview 开关都发事件：preview: false 时使用方要自己接管
     灯箱，而那正是他需要知道「点了哪一张」的时候。 */
  emit("image-preview", entry.item, start);
  if (!props.preview) return;
  lightboxImages.value = entry.images.map((img) => ({ src: img.src, alt: img.alt }));
  lightboxIndex.value = start;
  lightboxOpen.value = true;
}
</script>
