<template>
  <dl class="desc-list" :class="{ 'desc-list--stack': stacked }">
    <template v-if="$slots.default">
      <slot />
    </template>
    <template v-else>
      <div v-for="(row, i) in visibleRows" :key="`${row.label}-${i}`" class="desc-list__row">
        <dt class="desc-list__term">{{ row.label }}</dt>
        <!-- ⚠️ 值是 <div> 而不是 <dd> 的直接内容吗？
             不 —— 这里 <dd> 本身就在，类名挂在它上面。
             但值里可能放块级内容（列表、多行地址、链接组），
             所以 <dd> 不能靠 CSS 假设「只有一行文字」，
             也不加 white-space 之类的行内假设。 -->
        <dd class="desc-list__detail">
          <slot name="value" :row="row" :index="i">
            <span v-if="row.value !== undefined && row.value !== null && row.value !== ''">{{ row.value }}</span>
            <!-- 空值：显示占位而不是留白。
                 ⚠️ 留白会让读者以为「这一项不存在」，而实际上是
                    「有过这个字段、值为空」。两者在详情页里的含义不同。 -->
            <span v-else class="desc-list__empty">{{ emptyText }}</span>
          </slot>
        </dd>
      </div>
    </template>
  </dl>
</template>

<script setup lang="ts">
import { computed } from "vue";

/* ============================================================
   UiDescList —— 描述列表
   ---------------------------------------------------------
   后台详情页的主体：左列标签等宽对齐、右列取值左对齐。

   ⚠️ 模板根元素**之前**不能放 HTML 注释。那样组件会从单根变成
      「注释 + 元素」的 fragment —— 页面看起来完全正常，但单测里
      wrapper.classes() 全空、wrapper.element 不是 <dl>。这条由
      scripts/check-vue-template-comments.mjs 守着。

   ⚠️ dl 里允许 <div> 包一对 dt/dd（HTML 规范明确允许），
      所以布局容器是 row、语义容器是 dt/dd。不要为了「少一层」
      改成 grid 直接放 dt/dd —— 那样每组只能有一对，无法渲染
      多值（一个标签对应两个取值）。

   为什么它值得做成组件（而不是只有 .desc-list 那个 CSS 类）：

     1. **<dl> 的语义结构手写必漏。** 用 grid 直接放 <dt>/<dd> 时，
        浏览器还会渲染，但一个标签配两个值时结构就散了；
        而「哪一对是同一组」全靠 DOM 顺序，改样式时一删就乱。
     2. **空值处理是产品决策，不是排版。** 详情页里「字段不存在」
        与「字段存在但为空」含义不同，留白会让读者误判。
        组件统一给占位文字，且允许用 #value 覆盖。
     3. **响应式堆叠靠 CSS，但断点判断的是容器宽度** ——
        同一个详情页放进侧栏与主内容列，可用宽度不同，
        媒体查询会判错（与 UiTable 卡片模式同一类问题）。

   ⚠️ 标签用 <dt>、值用 <dd>，两者都是 <dl> 的直接子级
      （HTML 规范允许中间夹一层 <div>）。不要包成 <ul>/<li>：
      那会让读屏读成「列表，两项」而不是「描述列表」。

   ⚠️ 不做「标签宽度可调」。左列是 max-content：标签最长的那个
      决定列宽，其余等宽对齐。给个固定像素值会在长标签上截断，
      而截断的标签是最难查的一类内容缺陷。
   ============================================================ */

export interface DescItem {
  /** 左侧标签 */
  label: string;
  /** 右侧取值。null / undefined / 空串都按「空」处理 */
  value?: string | number | null;
}

const props = withDefaults(
  defineProps<{
    /** 数据。不传时用默认插槽自己写 dt/dd */
    items?: DescItem[];
    /** 空值显示成什么。传 "" 表示留空（不推荐，见 ⑤ 边界） */
    emptyText?: string;
    /**
     * 强制单列堆叠。
     * 默认由容器宽度决定（< 420px 自动堆叠）；这个属性只用于
     * 「容器够宽但页面要求窄栏」的场合，比如详情页右侧的摘要卡。
     */
    stacked?: boolean;
  }>(),
  {
    items: () => [],
    emptyText: "—",
    stacked: false,
  },
);

/* 过滤掉没配 label 的行 —— 那不是数据，是笔误。
   ⚠️ 不按 value 过滤：值为空的字段必须保留并显示占位，
      见下面模板里的注释。 */
const visibleRows = computed(() =>
  props.items.filter((row) => String(row.label ?? "").trim() !== ""),
);
</script>
