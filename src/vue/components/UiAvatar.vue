<template>
  <span class="avatar" :class="classes" :role="role" :aria-label="ariaLabel">
    <!-- ⚠️ 模板里不能有顶层注释：Vue 会把它当成另一个根节点，组件变成
         fragment，于是 wrapper.element 指向测试容器的 <div> 而不是这个
         span —— 单测里表现为「类名全空」，页面上却看不出异常。
         所有说明性注释都放在根元素内部。 -->

    <img
      v-if="src && !failed"
      class="avatar__img"
      :src="src"
      :srcset="srcset || undefined"
      :sizes="srcset ? sizes || undefined : undefined"
      :alt="imgAlt"
      :loading="loading"
      decoding="async"
      @error="onError"
    >

    <!-- 回退：有名字用首字，没名字用人形图标。
         ⚠️ 首字对读屏是多余的：外层 role="img" + aria-label 已经念了全名，
            再念一个「张」就是两个名字。所以文字层 aria-hidden。 -->
    <span v-else-if="initial" class="avatar__text" aria-hidden="true">{{ initial }}</span>
    <span v-else class="avatar__icon" aria-hidden="true">
      <UiIcon name="user" :size="iconPx" />
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import UiIcon from "./UiIcon.vue";

/* ============================================================
   UiAvatar —— 头像
   ---------------------------------------------------------
   只做展示：图片、首字回退、人形图标兜底。**不含菜单** ——
   点击出菜单用 UiPopover 包一层，见组件页的示例。

   ⚠️ 不做菜单是为了不重写 UiPopover。方向键导航、aria-haspopup、
      aria-expanded、焦点管理它都已经做好了；在这里再做一份，
      两处实现必然漂移。

   ⚠️ 三种回退状态要有区分：
       有 src          → 图片
       无 src 有 name  → 首字（张三 → 张）
       无 src 无 name  → 人形图标
     中间那档最要紧：后台系统里一屏十个没上传头像的人，如果都显示
     同一个人形图标，读者分不出谁是谁。实测 Naive UI 的对应组件
     连 alt 都没有，28 个头像读屏时全是空白。

   ⚠️ 无 src 时不渲染 <img>，不是渲染一张空图再靠 CSS 藏 —— 空 src 会
      触发一次指向当前页面的请求。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 图片地址。不传就显示首字或人形图标 */
    src?: string;
    /** 名字。用作首字回退与可访问名称 */
    name?: string;
    /**
     * 图片的替代文字。不传时取 name。
     * 传空字符串表示这是装饰图（旁边已有文字说明），读屏会跳过。
     */
    alt?: string;
    /** 高清屏图源 */
    srcset?: string;
    /** srcset 的尺寸描述，配合响应式布局用 */
    sizes?: string;
    /** 尺寸。xs 24 / sm 32 / md 40 / lg 48，与控件高度对齐 */
    size?: "xs" | "sm" | "md" | "lg";
    /** 形状。默认圆形 */
    shape?: "circle" | "square";
    /** 图片加载方式。头像极少是首屏关键资源，默认懒加载 */
    loading?: "lazy" | "eager";
    /**
     * 可点击外观（悬停反馈）。只改样式，行为由外层决定。
     * ⚠️ 不含焦点环 —— 做 UiPopover 的触发器时焦点落在它的容器上，
     *    头像自己拿不到 :focus-visible。环要写在外层，见组件页 ② 段。
     */
    interactive?: boolean;
  }>(),
  {
    src: "",
    name: "",
    alt: undefined,
    srcset: "",
    sizes: "",
    size: "md",
    shape: "circle",
    loading: "lazy",
    interactive: false,
  },
);

const failed = ref(false);

const emit = defineEmits<{
  /** 图片加载失败。组件已自动回退到首字，这个事件只用于埋点 */
  error: [];
}>();

/* 换图时重置失败状态 —— 否则第一次加载失败后，即使换成有效地址
   也一直停在回退态。 */
watch(
  () => props.src,
  () => {
    failed.value = false;
  },
);

function onError(): void {
  failed.value = true;
  emit("error");
}

/* 首字：中文取第一个字，英文取首字母大写。
   ⚠️ 用 Array.from 而不是 [0] —— emoji 与部分生僻字是代理对，
      用下标切会切出半个字符（渲染成方块）。 */
const initial = computed(() => {
  const n = props.name.trim();
  if (!n) return "";
  const first = Array.from(n)[0] ?? "";
  return /[a-z]/i.test(first) ? first.toUpperCase() : first;
});

/* alt 三态：
     显式传了（含空字符串）→ 用它
     没传但有 name        → 用 name
     都没有               → 空（装饰） */
const imgAlt = computed(() => props.alt ?? props.name);

/* 可访问名称：有 alt 且有内容时，外层不再承担名称（<img alt> 已经是）；
   无图时外层用 role="img" + aria-label 补上名字。 */
const hasName = computed(() => Boolean(imgAlt.value));
const isImage = computed(() => Boolean(props.src) && !failed.value);

const role = computed(() => (isImage.value ? undefined : hasName.value ? "img" : undefined));
const ariaLabel = computed(() =>
  isImage.value ? undefined : hasName.value ? imgAlt.value : undefined,
);

/* 人形图标的尺寸跟着档位走，再由 CSS 缩到 70%。
   ⚠️ 这里取的是「最接近但不超出」的一档，不是 --avatar-size：
      图标组件只接受 16/20/24/32/48。 */
const ICON_PX = { xs: 16, sm: 20, md: 24, lg: 32 } as const;
const iconPx = computed(() => ICON_PX[props.size]);

const classes = computed(() =>
  [
    `avatar--${props.size}`,
    `avatar--${props.shape}`,
    props.interactive ? "avatar--interactive" : "",
  ].filter(Boolean),
);
</script>
