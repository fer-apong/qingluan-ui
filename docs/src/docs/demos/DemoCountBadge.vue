<template>
  <UiCountBadge v-if="variant === 'basic'" :value="3" />
  <UiCountBadge v-else-if="variant === 'neutral'" :value="8" tone="neutral" />
  <UiCountBadge v-else-if="variant === 'max'" :value="128" :max="99" />
  <UiCountBadge v-else-if="variant === 'dot'" dot />
</template>

<script setup lang="ts">
import { UiCountBadge } from "@/vue";

defineProps<{ variant?: "basic" | "neutral" | "max" | "dot" }>();
</script>
