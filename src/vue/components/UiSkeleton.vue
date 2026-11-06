<template>
  <!-- 预设布局：常见内容形状直接套用，不用手拼一堆块。
       label 与单块模式同样有效：给了就是 role="status"，读屏会说这一句。 -->
  <div
    v-if="preset"
    class="skeleton-set"
    :class="`skeleton-set--${preset}`"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'status' : undefined"
    :aria-label="label || undefined"
  >
    <!-- 卡片：媒体 + 三行文字。媒体按真实卡片的 16:9 与顶部圆角 -->
    <template v-if="preset === 'card'">
      <div class="skeleton skeleton-set__media"></div>
      <div class="skeleton-set__body">
        <div class="skeleton" style="width: 62%; height: 15px"></div>
        <div class="skeleton" style="width: 88%; height: 12px"></div>
        <div class="skeleton" style="width: 44%; height: 12px"></div>
      </div>
    </template>

    <!-- 列表：头像 + 两行，重复 rows 次 -->
    <template v-else-if="preset === 'list'">
      <div v-for="n in rows" :key="n" class="skeleton-set__row">
        <div class="skeleton skeleton-set__avatar"></div>
        <div class="skeleton-set__body">
          <div class="skeleton" style="width: 48%; height: 14px"></div>
          <div class="skeleton" style="width: 72%; height: 12px"></div>
        </div>
      </div>
    </template>

    <!-- 表格：表头 + rows 行，每行等分的列 -->
    <template v-else-if="preset === 'table'">
      <div class="skeleton-set__row skeleton-set__row--head">
        <div v-for="c in columns" :key="`h${c}`" class="skeleton" style="width: 100%; height: 12px"></div>
      </div>
      <div v-for="n in rows" :key="n" class="skeleton-set__row">
        <div v-for="c in columns" :key="`${n}-${c}`" class="skeleton" style="width: 100%; height: 14px"></div>
      </div>
    </template>

    <!-- 段落：正文若干行，末行短 -->
    <template v-else-if="preset === 'paragraph'">
      <div
        v-for="n in rows"
        :key="n"
        class="skeleton"
        :style="{ width: n === rows ? '52%' : '100%', height: '14px' }"
      ></div>
    </template>
  </div>

  <!-- 单块：原有行为，传 width / height / radius -->
  <div
    v-else
    class="skeleton"
    :style="{
      width: width,
      height: height,
      borderRadius: radius === 'pill' ? 'var(--radius-pill)' : radius ? `var(--radius-${radius})` : undefined,
    }"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'status' : undefined"
    :aria-label="label || undefined"
  />
</template>

<script setup lang="ts">
/* ============================================================
   UiSkeleton —— 骨架屏
   ─────────────────────────────────────────────────────────
   两种用法：

     ① 单块：<UiSkeleton width="60%" height="14px" />
     ② 预设：<UiSkeleton preset="card" />
        card 媒体 + 三行文字 / list 头像 + 两行 / table 表头 + N 行 /
        paragraph 多行正文

   预设只解决「常见形状」，不追求覆盖所有布局。形状对不上时
   用单块自己拼：卡片就画卡片形状，别用一个通用灰块。

   ⚠️ 形状对不上的骨架屏比没有更糟 —— 内容出现时布局会跳。
   ⚠️ 只在「已知内容形状」时使用。不确定加载出来是什么时，
      用进度条或加载指示器。

   无障碍：整体装饰，默认 aria-hidden。传 label 时（两种模式都一样）
   变成 role="status"，读屏会念出这一句。预设形态是一组块，
   「正在加载」由 label 或外层容器的 aria-busy 表达，不要挂在每块上。
   ============================================================ */

export type SkeletonPreset = "card" | "list" | "table" | "paragraph";

withDefaults(
  defineProps<{
    /** 预设布局。传了它，width / height / radius 不生效 */
    preset?: SkeletonPreset;
    /** 宽度，任意 CSS 长度（'100%'、'200px'） */
    width?: string;
    /** 高度，任意 CSS 长度 */
    height?: string;
    /** 圆角档位；pill 为胶囊 */
    radius?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "pill";
    /** 提供给读屏软件的加载说明；给了就不是纯装饰。两种模式都生效 */
    label?: string;
    /** 预设形态的行数：list / table 的行、paragraph 的行 */
    rows?: number;
    /** 预设 table 的列数 */
    columns?: number;
  }>(),
  {
    preset: undefined,
    width: "100%",
    height: "1em",
    radius: "sm",
    label: "",
    rows: 3,
    columns: 4,
  },
);
</script>
