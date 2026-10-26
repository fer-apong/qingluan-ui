<template>
  <div class="demo__grid">
    <div class="demo__item">
      <span class="demo__lab">默认</span>
      <UiSwitch v-model="notify" label="接收订单通知" />
      <UiSwitch v-model="publish" label="公开联系方式" />
    </div>
    <div class="demo__item">
      <span class="demo__lab">小号</span>
      <UiSwitch v-model="compact" label="紧凑模式" size="sm" />
    </div>
    <div class="demo__item">
      <span class="demo__lab">禁用</span>
      <UiSwitch v-model="lockedOff" label="已锁定" disabled />
      <UiSwitch v-model="lockedOn" label="强制开启" disabled />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSwitch } from "@/vue";

const notify = ref(true);
const publish = ref(false);
const compact = ref(true);
const lockedOff = ref(false);
const lockedOn = ref(true);
</script>
