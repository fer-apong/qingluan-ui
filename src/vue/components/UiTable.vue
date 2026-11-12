<template>
  <div
    class="tablewrap"
    tabindex="0"
    role="region"
    :aria-label="caption"
  >
    <table class="table" :class="{ 'table--cards': responsive === 'cards', 'table--sticky': stickyHead }">
      <caption :class="{ 'u-sr-only': !captionVisible }">{{ caption }}</caption>

      <thead v-if="$slots.head">
        <slot name="head" />
      </thead>

      <tbody>
        <slot />
      </tbody>

      <tfoot v-if="$slots.foot">
        <slot name="foot" />
      </tfoot>
    </table>
  </div>
</template>

<script setup lang="ts">
/* ============================================================
   UiTable —— 普通表格
   ---------------------------------------------------------
   不是数据表格：没有 columns / rows 数据模型，不认识任何字段名。
   表头与单元格都由插槽写，组件只负责那几件「漏了不报错、但会坏」的事：

     · caption 必填 —— 表格没有可访问名称时，读屏的表格导航里全是「表格」
     · 滚动容器 tabindex="0" —— 可滚动区域键盘够不着是 WCAG 2.1.1（A）
     · 滚动容器 role="region" + aria-label —— 聚焦时能念出这是哪张表

   ⚠️ 这三个都是**结构性**的：一旦漏掉，页面上看不出来，只有键盘与读屏
      用户会撞上。所以收进组件，而不是写成「请注意」。

   ⚠️ 没有 width / min-width。宽度交给内容与容器：写死的 min-width 会让
      2 列表格在手机上被迫滚一片空白。要保底宽度自己给表格加类。

   ⚠️ 排序 / 筛选 / 分页 / 虚拟滚动 / 列显隐一律不做 —— 那是数据表格。
      需要时接 TanStack Table（headless，只算状态不渲染），本组件只提供壳。

   ⚠️ responsive="cards" 依赖 .tablewrap 作为容器查询的容器，
      而本组件自己就渲染这一层 —— 直接用组件即可，不要在外面再包一层
      overflow 容器（多一层会让容器查询查错宽度）。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 表格标题。**必填** —— 它同时是读屏的表格名称与滚动区域的标签 */
    caption: string;
    /** 标题是否可见。默认只给读屏（视觉隐藏），避免 171 张表上方各多一行字 */
    captionVisible?: boolean;
    /**
     * 窄屏行为。
     * cards（默认）容器窄到放不下时，每一行转成一张卡片。**≥10 行自动不生效**
     *              （CSS 行数闸门），长表退回横向滚动，不需要你判断
     * scroll      强制横向滚动，表格结构不变。需要逐行纵向比较数字时用它
     */
    responsive?: "cards" | "scroll";
    /** 表头吸顶（跟随页面滚动）。表特别长时才需要 */
    stickyHead?: boolean;
  }>(),
  {
    captionVisible: false,
    responsive: "cards",
    stickyHead: false,
  },
);
</script>
