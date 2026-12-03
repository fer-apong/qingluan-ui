<template>
  <div class="demo__grid">
    <div class="demo__item">
      <span class="demo__lab">最小：标签 + 裸 input</span>
      <UiField label="联系人姓名">
        <template #default="{ id }">
          <input :id="id" v-model="name" class="input" placeholder="请输入姓名">
        </template>
      </UiField>
    </div>

    <div class="demo__item">
      <span class="demo__lab">必填 + 帮助文字</span>
      <UiField label="手机号" required hint="用于接收订单通知">
        <template #default="{ id, describedBy }">
          <input
            :id="id"
            v-model="phone"
            class="input"
            :aria-describedby="describedBy"
            placeholder="请输入手机号"
          >
        </template>
      </UiField>
    </div>

    <div class="demo__item">
      <span class="demo__lab">选填</span>
      <UiField label="公司名称" optional>
        <template #default="{ id }">
          <input :id="id" v-model="company" class="input" placeholder="选填">
        </template>
      </UiField>
    </div>

    <div class="demo__item">
      <span class="demo__lab">错误态</span>
      <UiField label="优惠码" required error="优惠码格式不正确，应为 12 位数字">
        <template #default="{ id, describedBy, invalid }">
          <input
            :id="id"
            v-model="promo"
            class="input"
            :aria-describedby="describedBy"
            :aria-invalid="invalid"
          >
        </template>
      </UiField>
    </div>

    <div class="demo__item">
      <span class="demo__lab">禁用（disabled 由插槽传入）</span>
      <UiField label="产品编号" disabled hint="系统自动生成，不可修改">
        <template #default="{ id, describedBy, disabled: isDisabled }">
          <input
            :id="id"
            v-model="sku"
            class="input"
            :aria-describedby="describedBy"
            :disabled="isDisabled"
          >
        </template>
      </UiField>
    </div>

    <div class="demo__item">
      <span class="demo__lab">组模式：as="group"</span>
      <UiField as="group" label="配送时段" hint="选一个">
        <template #default="{ labelId, describedBy }">
          <div
            class="field-group-demo"
            role="group"
            :aria-labelledby="labelId"
            :aria-describedby="describedBy"
          >
            <label v-for="slotName in times" :key="slotName" class="field-group-demo__opt">
              <input v-model="slot" type="radio" name="slot-demo" :value="slotName"> {{ slotName }}
            </label>
          </div>
        </template>
      </UiField>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiField } from "@/vue";

/* ============================================================
   UiField 演示岛
   ------------------------------------------------------------
   演示重点是「它产出什么」：标签行、提示行，以及 id 与 aria 的连线。
   所以里面刻意放**裸 <input>**，不用 UiInput —— 换成 UiInput 的话，
   看到的标签与提示其实是 UiInput 自己的，与 UiField 无关。

   最后一格是组模式：标签渲染成 <span id>，容器用 aria-labelledby 指过去。
   ============================================================ */

const name = ref("");
const phone = ref("");
const company = ref("");
const promo = ref("37-94-XX");
const sku = ref("SKU-2026-001");
const slot = ref("上午");
const times = ["上午", "下午", "晚间"];
</script>

<style scoped>
.field-group-demo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.field-group-demo__opt {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-ui);
  color: var(--text-body);
  cursor: pointer;
}
</style>
