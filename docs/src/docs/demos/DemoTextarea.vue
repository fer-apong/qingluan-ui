<template>
  <div class="demo__grid">
    <div class="demo__item">
      <span class="demo__lab">默认 · 可拖拽调整高度</span>
      <UiTextarea
        v-model="content"
        label="咨询内容"
        placeholder="请描述您的需求，例如：想了解适合中小团队的项目协作方案"
      />
    </div>
    <div class="demo__item">
      <span class="demo__lab">带字数限制</span>
      <UiTextarea
        v-model="note"
        label="备注"
        required
        :maxlength="200"
        hint="选填"
      />
    </div>
    <div class="demo__item">
      <span class="demo__lab">错误态</span>
      <UiTextarea
        v-model="message"
        label="留言"
        required
        error="内容不能为空"
        placeholder="请描述您的需求"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiTextarea } from "@/vue";

const content = ref("");
const note = ref("希望了解交付周期");
const message = ref("");
</script>
