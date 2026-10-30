<template>
  <UiField
    :as="isRange ? 'group' : 'field'"
    :label="label"
    :hint="hint"
    :error="error"
    :disabled="disabled"
  >
    <template #default="{ id, labelId, describedBy, invalid }">
      <!-- 区间模式没有「那一个」控件可以 for：外层作为一组，用 aria-labelledby
           指向标签，两端滑块各自带 aria-label（最小值 / 最大值）。 -->
      <div
        class="slider"
        :class="{ 'slider--disabled': disabled }"
        :role="isRange ? 'group' : undefined"
        :aria-labelledby="isRange ? labelId : undefined"
        :aria-describedby="isRange ? describedBy : undefined"
      >
        <div class="slider__head">
          <span class="slider__value">{{ display }}</span>
          <span class="slider__range-label">{{ rangeLabel }}</span>
        </div>

        <!-- 单值 -->
        <input
          v-if="!range"
          :id="id"
          type="range"
          :min="min"
          :max="max"
          :step="step"
          :value="singleValue"
          :disabled="disabled"
          :aria-label="ariaLabel"
          :aria-describedby="describedBy"
          :aria-invalid="invalid"
          :style="{ '--slider-pct': pct(singleValue) + '%' }"
          @input="onSingleInput"
        >

        <!-- 区间：两个 range 叠加，下层自绘轨道 -->
        <div v-else class="range2">
          <span class="range2__track"></span>
          <span
            class="range2__fill"
            :style="{ '--range-from': pct(low) + '%', '--range-to': (100 - pct(high)) + '%' }"
          ></span>
          <input
            type="range"
            :min="min"
            :max="max"
            :step="step"
            :value="low"
            :disabled="disabled"
            :aria-label="lowLabel"
            :aria-describedby="describedBy"
            :aria-invalid="invalid"
            style="z-index: 2"
            @input="onLowInput"
          >
          <input
            type="range"
            :min="min"
            :max="max"
            :step="step"
            :value="high"
            :disabled="disabled"
            :aria-label="highLabel"
            :aria-describedby="describedBy"
            :aria-invalid="invalid"
            style="z-index: 1"
            @input="onHighInput"
          >
        </div>

        <div v-if="ticks.length" class="slider__ticks">
          <span v-for="tick in ticks" :key="tick">{{ tick }}</span>
        </div>
      </div>
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiField from "./UiField.vue";

/* ============================================================
   UiSlider —— 滑块
   ------------------------------------------------------------
   单值用 v-model:modelValue，区间用 v-model:range（[low, high]）。

   ⚠️ 区间两端不能交叉：拖低端时不超过高端，反之亦然。
      越界的输入会被钳住，而不是让两端互换。
   ⚠️ 滑块不适合精确输入。需要精确值的场景应配一个 UiInput
      双向同步，这也是价格筛选的常见做法。

   ⚠️ 标签关联分两种：单值时 <label for> 指向那一个滑块；区间时没有
      单个控件可指，外层包成一组、用 aria-labelledby 指向标签。
      早先的版本把标签渲染成没有 id 的 <span>，连 aria-labelledby 都
      接不上 —— 点标签不聚焦、读屏也读不到字段名。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 单值模式的值 */
    modelValue?: number;
    /** 区间模式的值 [低, 高]。传了它就是区间模式 */
    range?: [number, number];
    /** 标签 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 下限 */
    min?: number;
    /** 上限 */
    max?: number;
    /** 步长 */
    step?: number;
    /** 刻度标签。不传则不显示刻度 */
    ticks?: number[];
    /** 值后缀，如「件」 */
    suffix?: string;
    /** 禁用 */
    disabled?: boolean;
    /** 单值模式的 aria-label */
    ariaLabel?: string;
    /** 区间两端的 aria-label */
    lowLabel?: string;
    highLabel?: string;
  }>(),
  {
    modelValue: 0,
    range: undefined,
    label: "",
    hint: "",
    error: "",
    min: 0,
    max: 100,
    step: 1,
    ticks: () => [],
    suffix: "",
    disabled: false,
    ariaLabel: undefined,
    lowLabel: "最小值",
    highLabel: "最大值",
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: number];
  "update:range": [value: [number, number]];
}>();

const isRange = computed(() => props.range !== undefined);

const singleValue = computed(() => clamp(props.modelValue));
const low = computed(() => clamp(props.range?.[0] ?? props.min));
const high = computed(() => clamp(props.range?.[1] ?? props.max));

const display = computed(() => {
  if (isRange.value) {
    return `${low.value} – ${high.value}${props.suffix ? " " + props.suffix : ""}`;
  }
  return `${singleValue.value}${props.suffix ? " " + props.suffix : ""}`;
});

const rangeLabel = computed(() =>
  isRange.value
    ? `跨度 ${high.value - low.value}${props.suffix ? " " + props.suffix : ""}`
    : `${props.min} – ${props.max}${props.suffix ? " " + props.suffix : ""}`,
);

function clamp(n: number): number {
  if (Number.isNaN(n)) return props.min;
  return Math.min(Math.max(n, props.min), props.max);
}

function pct(value: number): number {
  const span = props.max - props.min;
  if (span <= 0) return 0;
  return ((value - props.min) / span) * 100;
}

function onSingleInput(event: Event): void {
  emit("update:modelValue", clamp(Number((event.target as HTMLInputElement).value)));
}

function onLowInput(event: Event): void {
  const next = clamp(Number((event.target as HTMLInputElement).value));
  /* 低端不超过高端，越界就钳住 —— 而不是让两端交换 */
  emit("update:range", [Math.min(next, high.value), high.value]);
}

function onHighInput(event: Event): void {
  const next = clamp(Number((event.target as HTMLInputElement).value));
  emit("update:range", [low.value, Math.max(next, low.value)]);
}
</script>
