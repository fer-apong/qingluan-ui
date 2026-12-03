<template>
  <div class="landing-demo">
    <div class="landing-demo__row">
      <span class="landing-demo__label">{{ t("dl.icons") }}</span>
      <div class="landing-demo__icons">
        <UiIcon v-for="name in ICON_NAMES" :key="name" :name="name" :size="24" />
        <UiIcon name="github" brand :size="24" />
      </div>
    </div>

    <div class="landing-demo__row">
      <span class="landing-demo__label">{{ t("dl.form") }}</span>
      <div class="landing-demo__field">
        <UiField :label="t('dl.fieldLabel')" required :error="touched && !name ? t('dl.fieldError') : ''">
          <UiInput v-model="name" :placeholder="t('dl.fieldPlaceholder')" @blur="touched = true" />
        </UiField>
      </div>
    </div>

    <div class="landing-demo__row">
      <span class="landing-demo__label">{{ t("dl.states") }}</span>
      <div class="landing-demo__states">
        <button class="btn btn--primary" type="button" @click="toggle">
          {{ on ? t("dl.btnOnLabel") : t("dl.btnOffLabel") }}
        </button>
        <button class="btn btn--secondary" type="button" :disabled="!on">{{ t("dl.secondary") }}</button>
        <UiIcon :name="on ? 'circle-check' : 'circle-x'" :size="20" :class="on ? 'ok' : 'no'" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiIcon, UiField, UiInput } from "@/vue";
import { useSiteT } from "../site-i18n";

/* ============================================================
   首页「接上之后长这样」—— 四件事的活验证
   ------------------------------------------------------------
   这一段的作用不是展示某个组件，而是让使用者装完之后一眼确认：
     字体（中文是黑体，不是宋体）
     图标（组件内置数据，不需配置路径）
     表单控件（标签关联、必填、错误态由组件接好）
     样式令牌（按钮圆角、主色、间距）

   所以它刻意保持极短。真要看组件能力，去各组件页 —— 这里不是清单。

   ⚠️ 按钮没有对应组件，用发布类 .btn / .btn--primary：
      按钮是纯样式、无行为（不需要焦点陷阱、键盘方向键），
      包一层组件只会多一个 API，不会多一份保障。

   ⚠️ 文案走站点字典（site-i18n 的 dl.* 键），随站点语言切换。
   ============================================================ */

const { t } = useSiteT();

const ICON_NAMES = ["search", "bell", "calendar", "settings", "download"];

const name = ref("");
const touched = ref(false);
const on = ref(true);

function toggle(): void {
  on.value = !on.value;
}
</script>
