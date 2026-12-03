<template>
  <div class="cdemo__row cdemo__row--inline">
    <button class="btn btn--outline" type="button" @click="open = true">
      {{ triggerText }}
    </button>
    <span v-if="hintText" class="mdemo__hint">{{ hintText }}</span>
  </div>

  <!-- ① 多区块表单：抽屉最常见的用途 —— 右侧滑出、分几段填、
       底部两个动作。三个区块之间有分隔线，头部与底部固定。 -->
  <UiDrawer
    v-if="variant === 'form'"
    v-model:open="open"
    side="right"
  >
    <template #title>
      <span class="dialog-title">
        <UiIcon name="filter" :size="20" />
        <span>筛选订单</span>
      </span>
    </template>

    <section class="drawer-section">
      <h3 class="drawer-label">关键词</h3>
      <UiInput v-model="keyword" label="订单号或客户" placeholder="输入后按回车搜索" clearable />
    </section>

    <section class="drawer-section">
      <h3 class="drawer-label">时间与金额</h3>
      <UiSelect
        v-model="range"
        label="下单时间"
        :options="RANGE_OPTIONS"
        placeholder="不限"
      />
      <UiInput v-model="amount" label="金额下限" suffix="元" placeholder="不限" />
    </section>

    <section class="drawer-section">
      <h3 class="drawer-label">订单状态</h3>
      <UiFilterChips v-model="status" label="状态" :options="STATUS_OPTIONS" hint="不选表示全部状态" />
    </section>

    <template #footer>
      <button class="btn btn--outline" type="button" @click="reset">重置</button>
      <button class="btn btn--primary" type="button" @click="apply">应用筛选</button>
    </template>
  </UiDrawer>

  <!-- ② 标题插槽：默认标题只有一行字，换成插槽可以加图标与计数 -->
  <UiDrawer v-else-if="variant === 'title-slot'" v-model:open="open" size="lg">
    <template #title>
      <span class="dialog-title">
        <UiIcon name="adjustments" :size="20" />
        <span>筛选条件</span>
        <span class="tag tag--brand">{{ selectedCount }} 项</span>
      </span>
    </template>

    头部这一行现在是「图标 + 标题 + 已选条件数」。默认标题只能放一行文字，
    看不到「已经选了几项」这种状态 —— 关掉抽屉之前，用户没法确认自己设过什么。

    <template #footer>
      <button class="btn btn--outline" type="button" @click="open = false">关闭</button>
      <button class="btn btn--primary" type="button" @click="open = false">应用</button>
    </template>
  </UiDrawer>

  <!-- ③ 自定义底部：三个动作，主次由底部自己排 -->
  <UiDrawer v-else-if="variant === 'footer-slot'" v-model:open="open" title="保存筛选方案">
    <UiInput v-model="schemeName" label="方案名称" placeholder="例如：待发货的加急单" />
    <p class="mdemo__hint" style="margin-top: var(--space-3)">
      底部三个动作：「暂不保存」是文字按钮（不打断），「存为默认」是描边
      （次要），「保存并关闭」是实心（主操作）。哪个是主操作一眼能看出来。
    </p>

    <template #footer>
      <button class="btn btn--text" type="button" @click="open = false">暂不保存</button>
      <button class="btn btn--outline" type="button" @click="saveAsDefault">
        存为默认
      </button>
      <button class="btn btn--primary" type="button" @click="open = false">
        保存并关闭
      </button>
    </template>
  </UiDrawer>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import {
  UiDrawer,
  UiFilterChips,
  UiIcon,
  UiInput,
  UiSelect,
} from "@/vue";

/* ============================================================
   UiDrawer 演示岛
   ------------------------------------------------------------
   三个形式各一个岛，与组件页「① 外观」和「④ 插槽」的代码一一对应：

     form         多区块表单（抽屉最常见的用途）
     title-slot   #title 换成图标 + 标题 + 已选计数
     footer-slot  #footer 换成三个动作，主次自排

   ⚠️ 演示类一律用 ddemo__ / mdemo__ 前缀，避开 .drawer / .drawer__* ——
      docs/demo/*.css 不在 @layer 里，同名会压过组件样式。
   ============================================================ */

const props = withDefaults(
  defineProps<{ variant?: "form" | "title-slot" | "footer-slot" }>(),
  { variant: "form" },
);

const open = ref(false);

/* ---------- 多区块表单 ---------- */
const keyword = ref("");
const range = ref("");
const amount = ref("");
const status = ref<(string | number)[]>([]);

const RANGE_OPTIONS = [
  { value: "7d", label: "近 7 天" },
  { value: "30d", label: "近 30 天" },
  { value: "90d", label: "近 90 天" },
];

const STATUS_OPTIONS = [
  { value: "pending", label: "待付款" },
  { value: "shipped", label: "待发货" },
  { value: "done", label: "已完成" },
  { value: "closed", label: "已关闭" },
];

function reset(): void {
  keyword.value = "";
  range.value = "";
  amount.value = "";
  status.value = [];
}

function apply(): void {
  /* 演示不接真实筛选，只演示「应用之后关闭」这个动作顺序：
     先提交，再关 —— 反过来会让用户看到面板先空掉。 */
  open.value = false;
}

/* ---------- 标题插槽 ---------- */
/* 用一个真实会变的数字，读者能看出插槽存在的作用：
   这个计数在默认标题里根本放不下。 */
const selectedCount = ref(3);

/* ---------- 自定义底部 ---------- */
const schemeName = ref("");

function saveAsDefault(): void {
  schemeName.value = schemeName.value.trim() || "我的默认筛选";
}

const triggerText = computed(() => {
  const map: Record<string, string> = {
    form: "筛选订单",
    "title-slot": "打开筛选抽屉",
    "footer-slot": "保存筛选方案",
  };
  return map[props.variant] ?? "打开抽屉";
});

const hintText = computed(() => {
  const map: Record<string, string> = {
    form: "三个区块，头尾固定，中间滚动",
    "title-slot": "标题带图标与已选计数",
    "footer-slot": "底部三个动作，主次自排",
  };
  return map[props.variant] ?? "";
});
</script>
