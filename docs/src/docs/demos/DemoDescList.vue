<template>
  <!-- 订单详情：最典型的用法。长地址、长备注、空值都在里面 -->
  <UiDescList v-if="variant === 'order'" :items="orderFields" />

  <!-- 自定义取值：带状态徽章、链接、多行地址 —— 用 #value 覆盖 -->
  <div v-else-if="variant === 'custom'" class="desc-demo">
    <UiDescList :items="customFields">
    <template #value="{ row }">
      <span v-if="row.label === '状态'" class="tag tag--brand">{{ row.value }}</span>
      <a v-else-if="row.label === '客户'" href="#customer">{{ row.value }}</a>
      <span v-else-if="row.label === '收货地址'" class="desc-demo__addr">
        广东省深圳市南山区<br>科技园南区 8 栋 1203
      </span>
        <span v-else>{{ row.value }}</span>
      </template>
    </UiDescList>
  </div>

  <!-- 插槽版：自己写 dt/dd，用于「一个标签配多个取值」这种结构 -->
  <div v-else-if="variant === 'slot'" class="desc-demo">
    <UiDescList>
    <div class="desc-list__row">
      <dt class="desc-list__term">联系电话</dt>
      <dd class="desc-list__detail">0755-8888 0000</dd>
      <dd class="desc-list__detail">400-800-1234（客服）</dd>
    </div>
      <div class="desc-list__row">
        <dt class="desc-list__term">邮箱</dt>
        <dd class="desc-list__detail">ops@example.com</dd>
      </div>
    </UiDescList>
  </div>

  <!-- 强制堆叠：容器够宽但页面要求窄栏（详情页右侧摘要卡） -->
  <div v-else-if="variant === 'stacked'" class="desc-demo desc-demo--narrow">
    <UiDescList :items="orderFields.slice(0, 3)" stacked />
  </div>

  <!-- 空值：三种「没值」的写法都显示占位 -->
  <UiDescList v-else-if="variant === 'empty'" :items="emptyFields" />

  <!-- 自定义占位符：emptyText 换掉默认的「—」 -->
  <UiDescList
    v-else-if="variant === 'empty-text'"
    :items="emptyFields"
    empty-text="未填写"
  />

  <!-- ============ 进度条 ============ -->

  <!-- 各档位与语义色 -->
  <div v-else-if="variant === 'progress-tone'" class="desc-demo">
    <div class="desc-demo__stack">
      <UiProgress :value="62" label="上传中" />
      <UiProgress :value="100" tone="success" label="已完成" />
      <UiProgress :value="38" tone="error" label="失败" />
      <UiProgress :value="62" size="md" label="大号" />
    </div>
  </div>

  <!-- 不确定态：不传 value -->
  <div v-else-if="variant === 'progress-indeterminate'" class="desc-demo">
    <div class="desc-demo__stack">
      <p class="sub">正在连接服务器…</p>
      <UiProgress label="正在连接服务器" />
      <p class="sub">正在校验文件…</p>
      <UiProgress label="正在校验文件" size="md" />
    </div>
  </div>

  <!-- 按步数而不是百分比：max 传总数 -->
  <div v-else-if="variant === 'progress-steps'" class="desc-demo">
    <div class="desc-demo__stack">
      <p class="sub">已完成 {{ stepDone }} / {{ stepTotal }} 项</p>
      <UiProgress :value="stepDone" :max="stepTotal" label="导入进度" />
      <UiButton size="sm" :disabled="stepDone >= stepTotal" @click="stepDone += 1">
        再完成一项
      </UiButton>
    </div>
  </div>

  <!-- 带可见读数：进度条旁边给文字时，label 仍要传 -->
  <div v-else-if="variant === 'progress-label'" class="desc-demo">
    <div class="desc-demo__stack">
      <div class="desc-demo__row">
        <span class="sub">导入订单.xlsx</span>
        <span class="sub desc-demo__pct">{{ pct }}%</span>
      </div>
      <UiProgress :value="pct" label="导入订单.xlsx" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { UiDescList, UiProgress, UiButton } from "@/vue";
import type { DescItem } from "@/vue";

/* ============================================================
   描述列表 / 进度条的演示岛
   ------------------------------------------------------------
   ⚠️ 两组演示合一个文件，因为都只有两三个 variant 且都不需要交互。
      超过五个就拆开 —— 一个岛只演示一件事，代码块才能对上。
   ============================================================ */

defineProps<{ variant: string }>();

/* ---------- 描述列表 ---------- */

const orderFields: DescItem[] = [
  { label: "订单号", value: "A-20482" },
  { label: "客户", value: "陈晓（chenxiao@example.com）" },
  { label: "收货地址", value: "广东省深圳市南山区科技园南区 8 栋 1203" },
  { label: "支付方式", value: "企业转账 · 尾号 4417" },
  { label: "金额", value: "¥ 12,480.00" },
  {
    label: "备注",
    value: "工作日白天送货，到达前 30 分钟电话联系。这份备注比较长，用来检验右列长文本的折行——它不该把整行撑宽。",
  },
];

const customFields: DescItem[] = [
  { label: "订单号", value: "A-20482" },
  { label: "状态", value: "已支付" },
  { label: "客户", value: "陈晓" },
  { label: "收货地址", value: "" },
  { label: "金额", value: "¥ 12,480.00" },
];

const emptyFields: DescItem[] = [
  { label: "优惠券", value: "" },
  { label: "发票抬头", value: null },
  { label: "备注" },
  { label: "客服工单", value: "无" },
];

/* ---------- 进度条 ---------- */

const stepTotal = 5;
const stepDone = ref(2);

/* 演示「值在变」的进度条。⚠️ 必须自己清定时器 ——
   软导航只换右侧内容，演示岛卸载后 interval 会继续跑，
   切页十次就有十个定时器在改一个已经不在的组件的 ref。
   （与 toast 那个模块级单例是同一类问题：都靠使用方自己收尾。） */
const pct = ref(35);
let timer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  timer = setInterval(() => {
    pct.value = pct.value >= 100 ? 0 : pct.value + 1;
  }, 900);
});

onBeforeUnmount(() => {
  if (timer !== null) clearInterval(timer);
  timer = null;
});
</script>

<style scoped>
/* ⚠️ .desc-demo 只挂在**外层包裹**上，不许直接写在 UiDescList 上 ——
   那个 class 会透传到组件的根 <dl>，而 max-width 会改掉组件的真实几何。
   实测被 check-overflow 抓到：dl 的宽度从 854px 被压成 560px，
   断言报「文档站样式漏进了演示区」。
   演示件只能约束舞台，不能约束发布类的尺寸。 */
.desc-demo {
  width: 100%;
  max-width: 560px;
}

.desc-demo--narrow {
  max-width: 300px;
}

.desc-demo__stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.desc-demo__row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-3);
}

/* 读数用等宽数字：百分比每跳一次，右侧不能跟着抖 */
.desc-demo__pct {
  font-variant-numeric: tabular-nums;
  color: var(--text-heading);
}

.desc-demo__addr {
  display: block;
  line-height: 1.8;
}
</style>
