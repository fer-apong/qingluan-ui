<template>
  <Teleport to="body">
    <!-- ⚠️ 不复用 UiModal。灯箱是全黑满屏、无标题栏无底栏，
         套模态框会带来一堆要覆盖的样式（宽度、圆角、阴影、
         内边距、头部间距），覆盖比重写还长。
         基座仍是原生 <dialog>：自动进 top-layer、自带 ::backdrop、
         Esc 由浏览器触发 cancel 事件。 -->
    <dialog
      ref="dialogEl"
      class="lightbox"
      :class="{ 'lightbox--closing': closing }"
      :aria-label="label"
      @cancel.prevent="requestClose"
      @click="onBackdropClick"
    >
      <div class="lightbox__inner">
        <!-- 顶部工具条：计数 + 关闭。
             ⚠️ 计数单图时不渲染 —— 「1 / 1」是噪声。 -->
        <div class="lightbox__bar">
          <span v-if="images.length > 1" class="lightbox__count" aria-hidden="true">
            {{ index + 1 }} / {{ images.length }}
          </span>
          <span v-else class="lightbox__count" aria-hidden="true"></span>

          <div class="lightbox__tools">
            <!-- ⚠️ 图片本来就完整显示时，这个按钮禁用 ——
                 点了尺寸也不会变，不如直接告诉读者「没有更大的了」。 -->
            <button
              type="button"
              class="lightbox__btn"
              :aria-pressed="canToggle ? actualSize : undefined"
              :disabled="!canToggle"
              @click="toggleActual"
            >
              {{ actualSize ? t("lightbox.fit") : t("lightbox.actual") }}
            </button>
            <button
              type="button"
              class="lightbox__btn"
              :aria-label="closeLabel"
              @click="requestClose"
            >
              <UiIcon name="x" :size="20" />
            </button>
          </div>
        </div>

        <!-- 图片区。
             ⚠️ 超长图（高/宽 > 3）走 lightbox__scroll 容器纵向滚动，
                不缩到视口高 —— 一张 1:6.8 的滚动长截屏缩到 88dvh 之后
                宽度只剩 47px，等于什么都看不见。
             ⚠️ 普通图用 object-fit: contain，只写 max-width/max-height，
                不写 width: 100% —— 否则小图会被放大糊掉。 -->
        <div
          class="lightbox__viewport"
          :class="{ 'lightbox__viewport--scroll': isLong || actualSize }"
        >
          <!-- ⚠️ 图片本身也可点：文档承诺「点图切原尺寸」，
               只在顶部按钮上做会与文档矛盾（实测踩到 —— 点图没反应）。
               用 role="button" + tabindex 让键盘也能触发；
               aria-pressed 表达当前是不是原尺寸。 -->
          <img
            v-if="current"
            :key="current.src"
            ref="imgEl"
            class="lightbox__img"
            :class="{
              'lightbox__img--long': isLong || actualSize,
              'lightbox__img--interactive': canToggle,
            }"
            :src="current.src"
            :alt="current.alt"
            :role="canToggle ? 'button' : undefined"
            :tabindex="canToggle ? 0 : undefined"
            :aria-pressed="canToggle ? actualSize : undefined"
            @load="measure"
            @click="canToggle ? toggleActual() : undefined"
            @keydown.enter.prevent="canToggle ? toggleActual() : undefined"
            @keydown.space.prevent="canToggle ? toggleActual() : undefined"
          >
        </div>

        <!-- 说明文字。不传 caption 时用 alt；alt 为空（装饰图）则整块不渲染 -->
        <p v-if="captionText" class="lightbox__caption">{{ captionText }}</p>

        <!-- 左右切换。单图不渲染 —— 一个不能点的箭头比没有箭头更糟 -->
        <template v-if="images.length > 1">
          <button
            type="button"
            class="lightbox__nav lightbox__nav--prev"
            :aria-label="t('lightbox.prev')"
            @click="step(-1)"
          >
            <UiIcon name="chevron-left" :size="24" />
          </button>
          <button
            type="button"
            class="lightbox__nav lightbox__nav--next"
            :aria-label="t('lightbox.next')"
            @click="step(1)"
          >
            <UiIcon name="chevron-right" :size="24" />
          </button>
        </template>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, toRef, watch } from "vue";
import UiIcon from "./UiIcon.vue";
import { useUiLocale } from "../i18n";
import { useFocusTrap } from "../composables/useFocusTrap";
import { useScrollLock } from "../composables/useScrollLock";

/* ============================================================
   UiLightbox —— 图片灯箱
   ---------------------------------------------------------
   点缩略图看大图。时间线的图片、商品图、单据查看都用它。

   ⚠️ 与 UiModal 的分工：模态框是「先处理这件事」，带标题与底部按钮；
      灯箱是「把这张图看大」，整屏黑底、无框、无按钮组。
      两者都基于原生 <dialog>，但形态与交互契约没有重叠，
      所以不复用（见文件顶部注释）。

   ⚠️ 「点击切适应 / 原尺寸」不做双指缩放：
      手势一套约 200 行，而单据、图纸这类高分辨率图真正需要的是
      「能按 1:1 看清文字」，点一下切过去已经够了。

   SSR：dialogEl 在 onMounted 之后才可用；setup 顶层不碰 DOM。
   ============================================================ */

export interface LightboxImage {
  /** 图片地址 */
  src: string;
  /** 替代文字。装饰图传空字符串，读屏会跳过 */
  alt: string;
  /** 底部说明。不传时用 alt */
  caption?: string;
}

const props = withDefaults(
  defineProps<{
    /** 打开状态（配 v-model:open） */
    open?: boolean;
    /** 图片列表 */
    images: LightboxImage[];
    /** 打开时停在第几张（配 v-model:index） */
    index?: number;
    /** 对话框的可访问名称 */
    label?: string;
    /** 关闭按钮的可访问名称 */
    closeLabel?: string;
  }>(),
  {
    open: false,
    index: 0,
    label: "",
    closeLabel: "",
  },
);

const emit = defineEmits<{
  "update:open": [value: boolean];
  "update:index": [value: number];
  /** 关闭**动画结束之后**才发。与 update:open 的区别是时机：
      update:open 在点击关闭的那一刻就发，close 要等淡出走完。 */
  close: [];
}>();

const { t } = useUiLocale();

const dialogEl = ref<HTMLDialogElement | null>(null);
const imgEl = ref<HTMLImageElement | null>(null);
const closing = ref(false);
const actualSize = ref(false);
/* 超长图：加载完才知道比例。false 时走「适应」 */
const isLong = ref(false);

const openRef = toRef(props, "open");
useScrollLock(openRef);
useFocusTrap(dialogEl, { enabled: openRef, autoFocus: false });

/* 当前索引钳在合法范围。受控值可能越界（父级换了图片列表）。 */
const index = computed(() => {
  const n = props.images.length;
  if (n === 0) return 0;
  return Math.min(Math.max(0, props.index), n - 1);
});

const current = computed<LightboxImage | undefined>(() => props.images[index.value]);

const captionText = computed(() => {
  const c = current.value;
  if (!c) return "";
  return c.caption ?? c.alt ?? "";
});

/* 能不能切「原尺寸」。
   ⚠️ 只有当图片**自然尺寸超出显示区域**时才需要切 ——
   一张本来就完整显示的图，点「原尺寸」尺寸不会变，却会触发一次
   布局重算（实测跳 216px）。所以小于容器时不给按钮态、不加光标、
   也不响应点击。 */
const canToggle = ref(false);

/** 长图判定阈值：高 ÷ 宽 > 3。
    选 3 不选 2：9:19.5 的全面屏截屏是 2.17，保比例还有 147px 宽、
    能看出是截图；而 6.8 的长图只有 47px，等于没有。 */
const LONG_RATIO = 3;

function measure(): void {
  const el = imgEl.value;
  if (!el || !el.naturalWidth) {
    isLong.value = false;
    canToggle.value = false;
    return;
  }
  isLong.value = el.naturalHeight / el.naturalWidth > LONG_RATIO;

  /* 「需要切原尺寸」= 自然尺寸超出当前显示框（任一方向）。
     取图片自然宽高与它现在渲染出的尺寸比 —— 渲染尺寸已被
     max-width / max-height 限制过，所以「自然 > 渲染」就说明被缩过。 */
  const box = el.getBoundingClientRect();
  canToggle.value =
    el.naturalWidth > Math.ceil(box.width) + 1 ||
    el.naturalHeight > Math.ceil(box.height) + 1;
}

/* 换图时重置「原尺寸」—— 每张图各自判断，不继承上一张的状态 */
watch(index, () => {
  actualSize.value = false;
  isLong.value = false;
  canToggle.value = false;
});

function toggleActual(): void {
  actualSize.value = !actualSize.value;
}

function step(delta: number): void {
  const n = props.images.length;
  if (n <= 1) return;
  /* 循环切换：从最后一张按「下一个」回到第一张比停住更有用
     （读者只是想看下一张，不是想确认到底了）。
     ⚠️ 灯箱不限张数 —— 「最多 4 张」是 UiTimeline 单条记录的限制，
        与这里无关。 */
  const next = (index.value + delta + n) % n;
  emit("update:index", next);
}

/** 点遮罩关闭。⚠️ 必须判 target 是自己 —— 点图片、点按钮都不该关 */
function onBackdropClick(event: MouseEvent): void {
  const inner = dialogEl.value?.querySelector(".lightbox__inner");
  if (inner && !inner.contains(event.target as Node)) requestClose();
}

function onKeydown(event: KeyboardEvent): void {
  if (!props.open) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    step(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    step(1);
  }
}

function requestClose(): void {
  if (closing.value) return;
  closing.value = true;
  /* 退场动画：等 CSS 的 transition 跑完再真正 close()。
     不等的话 dialog 立刻从 top-layer 移除，动画一次都不播。 */
  const el = dialogEl.value;
  const done = () => {
    closing.value = false;
    el?.close();
    emit("update:open", false);
    /* ⚠️ close 要在这里发（动画结束后），不能跟 update:open 一起发在
       点击那一刻 —— 那样两个事件就没有区别了，而文档承诺的是
       「关闭动画结束之后」。 */
    emit("close");
  };
  if (el) {
    const dur = Number.parseFloat(getComputedStyle(el).getPropertyValue("--lightbox-motion")) || 0;
    window.setTimeout(done, dur);
  } else {
    done();
  }
}

/* 打开：showModal + 移焦。关闭：由 requestClose 或父级置 open=false 触发 */
watch(
  openRef,
  async (open) => {
    await nextTick();
    const el = dialogEl.value;
    if (!el) return;
    if (open) {
      closing.value = false;
      actualSize.value = false;
      isLong.value = false;
      canToggle.value = false;
      if (!el.open) el.showModal();
      /* 焦点先给对话框本体 —— 图还没加载完，没有可聚焦的控件时
         至少 Tab 陷阱的根有焦点，Esc 也照常工作。 */
      el.focus();
      window.addEventListener("keydown", onKeydown);
    } else {
      window.removeEventListener("keydown", onKeydown);
      if (el.open && !closing.value) el.close();
    }
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
});
</script>
