<template>
  <div class="upload-demo">
    <UiUpload
      v-if="variant === 'md'"
      label="资质证明"
      hint="支持 PDF、JPG、PNG，单个不超过 10 MB"
      accept=".pdf,.jpg,.png"
    />

    <UiUpload
      v-else-if="variant === 'sm'"
      label="上传资质"
      hint="PDF，不超过 5 MB"
      size="sm"
      accept=".pdf"
    />

    <UiUpload v-else-if="variant === 'single'" label="营业执照" hint="单个文件" accept=".pdf,.jpg" />

    <UiUpload
      v-else-if="variant === 'multiple'"
      label="附件"
      hint="可一次选多个文件"
      multiple
      accept=".pdf,.png"
    />

    <UiUpload v-else-if="variant === 'error'" label="资质证明" error="文件超过 10 MB，请压缩后重试" />

    <UiUpload
      v-else-if="variant === 'disabled'"
      label="已锁定"
      hint="当前不可上传"
      disabled
    />

    <UiUpload
      v-else-if="variant === 'image'"
      label="产品图"
      hint="JPG / PNG，建议 1200×800"
      accept="image/*"
    />
  </div>
</template>

<script setup lang="ts">
import { UiUpload } from "@/vue";

/* ============================================================
   UiUpload 演示岛（单形式）
   ------------------------------------------------------------
   演示区限制宽度 —— 上传框是横向大块，占满半张卡片会显得空旷。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "md" | "sm" | "single" | "multiple" | "error" | "disabled" | "image";
  }>(),
  { variant: "md" },
);
</script>

<style scoped>
.upload-demo {
  max-width: 420px;
}
</style>
