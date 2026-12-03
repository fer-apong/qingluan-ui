<template>
  <!-- 横排形态：容器加 .fields--h（见各演示外层）。
       里面刻意放裸 <input> —— 与 DemoFieldStructure 同理，
       标签与提示是 UiField 产出的，换 UiInput 会看不出它。 -->
  <div v-if="variant === 'wrap'" class="fields--h">
    <UiField label="内容审核通过后的定时发布时间" hint="标签超过列宽自动换行，控件列的对齐不受影响">
      <template #default="{ id, describedBy }">
        <input :id="id" class="input" placeholder="请选择日期" :aria-describedby="describedBy">
      </template>
    </UiField>
  </div>

  <div v-else-if="variant === 'two'" class="fields--h">
    <div class="fieldh__row">
      <div class="fieldh__col">
        <UiField label="定时发布" hint="留空则立即发布">
          <template #default="{ id, describedBy }">
            <input :id="id" class="input" placeholder="请选择日期" :aria-describedby="describedBy">
          </template>
        </UiField>
      </div>
      <div class="fieldh__col">
        <UiField label="内容审核通过后的发布时间" hint="左边是多字标签：换行只长自己的行高，标签顶对齐">
          <template #default="{ id, describedBy }">
            <input :id="id" class="input" placeholder="请选择日期" :aria-describedby="describedBy">
          </template>
        </UiField>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiField } from "@/vue";

/* ============================================================
   UiField 横排形态演示岛
   ------------------------------------------------------------
   横排不是 UiField 的属性，而是容器级预设：外层加 .fields--h，
   内部所有带标签字段统一变「标签列 + 控件列」（≥768 生效）。

     wrap  标签多字：超过列宽自动换行，格线不动
     two   同行两个字段、其中一个多字标签：看整行的垂直对齐

   开关与输入框同行的实际效果见区块栏目「表单页」的发布设置 ——
   开关自带标签，不进标签列。
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "wrap" | "two" }>(),
  { variant: "wrap" },
);
</script>

<style scoped>
.fieldh__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
}

/* 基准宽给 0：演示列只有半栏宽，260px 基准会让两个字段各占一行，
   「同行看垂直对齐」就看不到了。窄屏由 flex-wrap 兜底堆叠。 */
.fieldh__col {
  flex: 1 1 0;
  min-width: 0;
}
</style>
