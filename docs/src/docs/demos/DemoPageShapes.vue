<template>
  <!-- ========== 01 列表页 ==========
       标题区 → 筛选行 → 内容区 → 分页。四个区域都是真实组件。 -->
  <div v-if="variant === 'list'" class="shapedemo__stage stack">
    <UiPageHead compact title="订单" lead="共 1,284 条，按更新时间倒序。">
      <template #meta><span>最后同步 3 分钟前</span></template>
    </UiPageHead>

    <div class="row row--v-center">
      <div class="col">
        <UiFilterChips v-model="filters" label="状态" :options="statusOptions" />
      </div>
      <div class="col-auto">
        <UiInput v-model="keyword" size="sm" type="search" placeholder="搜索订单号" />
      </div>
    </div>

    <UiList :items="orders" divided @select="onSelect" />

    <UiPagination v-model:page="page" :total-pages="8" />
  </div>

  <!-- ========== 02 详情页 ==========
       面包屑 → 标题区 → 描述列表 → 操作区。 -->
  <div v-else-if="variant === 'detail'" class="shapedemo__stage stack">
    <UiBreadcrumb :items="crumbs" />

    <UiPageHead title="订单 #A-20482" lead="2026-11-09 14:32 创建，已支付。">
      <template #meta>
        <span>华南仓</span>
        <span>2 件商品</span>
      </template>
    </UiPageHead>

    <dl class="desc-list">
      <dt class="desc-list__term">客户</dt>
      <dd class="desc-list__detail">陈晓（chenxiao@example.com）</dd>
      <dt class="desc-list__term">收货地址</dt>
      <dd class="desc-list__detail">广东省深圳市南山区科技园南区 8 栋 1203</dd>
      <dt class="desc-list__term">支付方式</dt>
      <dd class="desc-list__detail">企业转账 · 尾号 4417</dd>
      <dt class="desc-list__term">金额</dt>
      <dd class="desc-list__detail">¥ 12,480.00</dd>
      <dt class="desc-list__term">备注</dt>
      <dd class="desc-list__detail">工作日白天送货，到达前 30 分钟电话联系。</dd>
    </dl>

    <div class="row">
      <div class="col-auto"><button type="button" class="btn btn--primary">发货</button></div>
      <div class="col-auto"><button type="button" class="btn btn--outline">打印面单</button></div>
      <div class="col-auto"><button type="button" class="btn btn--text">取消订单</button></div>
    </div>
  </div>

  <!-- ========== 03 表单页 ==========
       标题区 → 分组字段 → 底部操作。字段全部走 UiInput / UiSelect。 -->
  <form
    v-else-if="variant === 'form'"
    class="shapedemo__stage stack"
    @submit.prevent
  >
    <UiPageHead compact title="新建仓库" lead="填完可直接创建，创建后仍可修改。" />

    <UiInput
      v-model="repo.name"
      label="仓库名称"
      required
      placeholder="例如：ui-standards"
      hint="小写字母、数字与连字符"
    />
    <UiSelect
      v-model="repo.owner"
      label="归属"
      required
      placeholder="选择一个归属"
      :options="ownerOptions"
    />
    <UiSelect
      v-model="repo.visibility"
      label="可见性"
      :options="visibilityOptions"
      hint="私有仓库只有成员能看到"
    />
    <UiInput v-model="repo.quota" label="容量上限" optional suffix="GB" type="number" />

    <div class="row">
      <div class="col-auto"><button type="button" class="btn btn--secondary">取消</button></div>
      <div class="col-auto"><button type="submit" class="btn btn--primary">创建仓库</button></div>
    </div>
  </form>

  <!-- ========== 04 设置页 ==========
       标题区 → 分组区块 → 每行一个「标题 + 开关」。
       设置项是立即生效的，所以用 UiSwitch 而不是复选框。 -->
  <div v-else class="shapedemo__stage stack">
    <UiPageHead compact title="通知设置" lead="改动立即生效，不需要保存。" />

    <section class="card card--pad stack">
      <h3 class="settings__group">邮件</h3>
      <UiSwitch v-model="mail.weekly" label="每周摘要" hint="每周一 09:00 汇总上周动态" />
      <UiSwitch v-model="mail.mention" label="有人提到我" hint="评论与任务描述里出现 @ 我时通知" />
    </section>

    <section class="card card--pad stack">
      <h3 class="settings__group">安全</h3>
      <UiSwitch v-model="security.newDevice" label="新设备登录提醒" hint="在未曾使用的设备上登录时发邮件" />
      <UiSwitch v-model="security.twoFactor" label="双重验证" hint="登录时除了密码还需要一次验证码" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import {
  UiBreadcrumb,
  UiFilterChips,
  UiInput,
  UiList,
  UiPageHead,
  UiPagination,
  UiSelect,
  UiSwitch,
} from "@/vue";
import type { BreadcrumbItem, ChipOption, ListItem, SelectOption } from "@/vue";

/* ============================================================
   页面形态演示岛
   ------------------------------------------------------------
   四个形态对应页面上的四段可复制骨架：
     list    列表页：标题 → 筛选 → 内容 → 分页
     detail  详情页：面包屑 → 标题 → 描述列表 → 操作
     form    表单页：标题 → 分组字段 → 底部操作
     setting 设置页：标题 → 分组区块 → 每行一个开关

   ⚠️ 这四个是「排列方式」，不是新组件。演示里所有可交互部件
      都挂真实组件（UiList / UiFilterChips / UiPagination…），
      没有手写静态标记 —— 否则读者点不动，而代码块看起来能跑。

   ⚠️ 形态内部的间距与分栏只用发布类（.stack / .row / .col /
      .col-auto / .card--pad）。只有 .shapedemo__* 是演示舞台件，
      页面里已注明「不进发布包」。
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "list" | "detail" | "form" | "setting" }>(),
  { variant: "list" },
);

/* ---------- 01 列表页 ---------- */
const statusOptions: ChipOption[] = [
  { value: "paid", label: "已支付" },
  { value: "shipped", label: "已发货" },
  { value: "done", label: "已完成" },
  { value: "refund", label: "退款中" },
];
const filters = ref<(string | number)[]>(["paid"]);
const keyword = ref("");
const page = ref(1);
const orders: ListItem[] = [
  { id: 1, title: "陈晓 · 12,480.00", desc: "2 件 · 华南仓", meta: "14:32" },
  { id: 2, title: "李维 · 3,260.00", desc: "1 件 · 华东仓", meta: "13:05" },
  { id: 3, title: "周韵 · 899.00", desc: "3 件 · 华南仓", meta: "11:47" },
  { id: 4, title: "赵铭 · 26,100.00", desc: "8 件 · 华北仓", meta: "10:18" },
];
function onSelect() {
  /* 演示件：真实项目在这里跳详情 */
}

/* ---------- 02 详情页 ---------- */
/* 面包屑指「在哪一层」，标题指「是哪一个」—— 两者不要写同一串文字，
   否则「订单 #A-20482」会连着出现两遍，读者会以为是渲染重复。 */
const crumbs: BreadcrumbItem[] = [{ label: "订单", href: "#" }, { label: "详情" }];

/* ---------- 03 表单页 ---------- */
const ownerOptions: SelectOption[] = [
  { value: "team", label: "设计系统组" },
  { value: "platform", label: "平台组" },
  { value: "personal", label: "个人空间" },
];
const visibilityOptions: SelectOption[] = [
  { value: "private", label: "私有" },
  { value: "internal", label: "组织内可见" },
  { value: "public", label: "公开" },
];
const repo = reactive({ name: "", owner: "", visibility: "private", quota: "" });

/* ---------- 04 设置页 ---------- */
const mail = reactive({ weekly: true, mention: true });
const security = reactive({ newDevice: true, twoFactor: false });
</script>
