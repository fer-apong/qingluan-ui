<template>
  <UiPopover
    :class="showValue ? 'btn btn--outline btn--sm' : 'icon-btn'"
    role="menu"
    placement="bottom-end"
    :offset="8"
    :aria-label="triggerLabel"
    :title="triggerLabel"
  >
    <template #trigger>
      <UiIcon name="palette" :size="showValue ? 16 : 20" />
      <!-- 当前主色名：个人中心这类「要看得见当前偏好」的场景开它
           （走查裁定 2026-12-16）；顶栏等纯图标场景保持默认关 -->
      <span v-if="showValue">{{ valueText }}</span>
    </template>

    <div class="dropdown__label" role="presentation">{{ t("brandPicker.title") }}</div>

    <!-- 默认槽：项目自己生成的主色，不是任何一套预置 -->
    <button
      type="button"
      role="menuitemradio"
      class="dropdown__item"
      :aria-checked="current === ''"
      @click="choose('')"
    >
      <span class="brand-picker__swatch brand-picker__swatch--default" aria-hidden="true"></span>
      <span class="brand-picker__text">
        <span class="brand-picker__name">{{ t("brandPicker.default") }}</span>
        <span class="brand-picker__line">{{ t("brandPicker.defaultLine") }}</span>
      </span>
      <UiIcon
        v-if="current === ''"
        class="brand-picker__check"
        name="check"
        :size="16"
      />
    </button>

    <div class="dropdown__sep" role="separator"></div>

    <button
      v-for="item in presets"
      :key="item.id"
      type="button"
      role="menuitemradio"
      class="dropdown__item"
      :aria-checked="item.id === current"
      @click="choose(item.id)"
    >
      <span
        class="brand-picker__swatch"
        :style="{ background: item.primary }"
        aria-hidden="true"
      ></span>
      <span class="brand-picker__text">
        <span class="brand-picker__name">{{ item.name }}</span>
        <span v-if="item.line" class="brand-picker__line">{{ item.line }}</span>
      </span>
      <UiIcon
        v-if="item.id === current"
        class="brand-picker__check"
        name="check"
        :size="16"
      />
    </button>
  </UiPopover>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";
import UiPopover from "./UiPopover.vue";
import { useUiLocale } from "../i18n";
import { useThemePreset, type UseThemePresetOptions } from "../theme/useThemePreset";
import type { ThemePreset } from "../theme/presets";

/* ============================================================
   UiBrandPicker —— 主色选择（默认槽 + 预置）
   ------------------------------------------------------------
   菜单第一项是「默认」：项目自己用生成器生成的那个主色，取自
   `--color-primary-default`（预置块不会覆盖它）。下面是各套预置。

   两者可以来回切：
     默认    → 移除 <html data-brand>，色值回到 tokens.generated.css
     预置    → 写 <html data-brand="<id>">

   ⚠️ 名字用 brand 而不是 theme：本组件改的是主色（data-brand），
      明暗由 UiDarkModeToggle 负责（data-theme）。两者是独立的轴，
      名字里都带 theme 会让人以为它们是同一件事的两个入口。

   ⚠️ 「默认」不能做成预置里的一员。早期版本把某套预置标成默认，
      使用方换了自己的品牌色之后，选择器里就只剩「回到碧青」——
      那是别人的色，不是他的。

   ⚠️ 这是一次「切换状态」，不是「执行动作」，所以菜单项用
      role="menuitemradio" + aria-checked，而不是 menuitem。

   ⚠️ 首屏闪色要靠 THEME_BRAND_INIT_SCRIPT 内联进 <head>，
      本组件在 onMounted 才接管，来不及阻止第一帧。

   ⚠️ 与明暗是两条独立的轴：本组件只换主色，不动 data-theme。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 可选预置，默认取包内 13 套 */
    presets?: ThemePreset[];
    /** localStorage 键名，多站点同域时用来隔离 */
    storageKey?: string;
    /** 触发器带当前主色名文字。顶栏等纯图标场景保持默认关 */
    showValue?: boolean;
  }>(),
  { presets: undefined, storageKey: undefined, showValue: false },
);

const emit = defineEmits<{
  /** 选中某项后触发；回到默认槽时 preset 为 null */
  change: [preset: ThemePreset | null];
}>();

const { t } = useUiLocale();

const options: UseThemePresetOptions = {
  presets: props.presets,
  storageKey: props.storageKey,
};
const { current, presetName, presets, setPreset } = useThemePreset(options);

const triggerLabel = computed(() =>
  presetName.value
    ? t("brandPicker.current").replace("{name}", presetName.value)
    : t("brandPicker.current").replace("{name}", t("brandPicker.default")),
);

/* showValue 时的按钮文字：不带「主色：」前缀，只留值本身 */
const valueText = computed(() => (presetName.value ? presetName.value : t("brandPicker.default")));

function choose(id: string): void {
  setPreset(id);
  const picked = presets.find((item) => item.id === id);
  emit("change", picked ?? null);
}
</script>
