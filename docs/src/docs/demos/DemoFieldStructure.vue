<template>
  <div class="demo__grid">
    <div class="demo__item">
      <span class="demo__lab">默认 · 标签在上</span>
      <UiInput v-model="name" label="联系人姓名" placeholder="请输入姓名" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">必填 + 帮助文字</span>
      <UiInput
        v-model="phone"
        label="手机号"
        required
        type="tel"
        placeholder="请输入手机号"
        hint="用于接收订单通知，不会对外公开"
      />
    </div>

    <div class="demo__item">
      <span class="demo__lab">选填</span>
      <UiInput v-model="company" label="公司名称" optional placeholder="选填" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">错误态</span>
      <UiInput
        v-model="promo"
        label="优惠码"
        required
        error="优惠码格式不正确，应为 12 位数字"
      />
    </div>

    <div class="demo__item">
      <span class="demo__lab">成功态（用 hint 表达）</span>
      <UiInput v-model="email" label="邮箱" type="email" hint="格式正确" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">禁用</span>
      <UiInput
        v-model="sku"
        label="产品编号"
        disabled
        hint="系统自动生成，不可修改"
      />
    </div>
  </div>

  <div class="field-row" style="margin-top: var(--space-6)">
    <UiInput v-model="rContact" label="联系人" required placeholder="请输入" />
    <UiInput v-model="rPhone" label="手机号" required type="tel" placeholder="请输入" />
    <UiInput v-model="rCompany" label="公司名称" optional placeholder="选填" />
    <UiInput v-model="rQty" label="采购数量" suffix="件" placeholder="请输入" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiInput } from "@/vue";

const name = ref("");
const phone = ref("");
const company = ref("");
const promo = ref("37-94-XX");
const email = ref("hello@example.com");
const sku = ref("SKU-2026-001");

const rContact = ref("");
const rPhone = ref("");
const rCompany = ref("");
const rQty = ref("");
</script>
