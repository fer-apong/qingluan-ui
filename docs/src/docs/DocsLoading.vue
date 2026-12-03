<template>
  <div class="docs-loading" role="status" aria-live="polite">
    <span class="u-sr-only">{{ t("loading.page") }}</span>

    <div class="docs-loading__head">
      <UiSkeleton width="46%" height="40px" radius="md" />
      <UiSkeleton width="78%" height="16px" />
      <UiSkeleton width="62%" height="16px" />
    </div>

    <div class="docs-loading__section">
      <UiSkeleton width="28%" height="26px" radius="md" />
      <UiSkeleton preset="paragraph" :rows="4" />
      <UiSkeleton preset="table" :rows="3" :columns="4" />
    </div>

    <div class="docs-loading__section">
      <UiSkeleton width="22%" height="26px" radius="md" />
      <UiSkeleton preset="paragraph" :rows="3" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiSkeleton } from "@/vue";
import { useSiteT } from "./site-i18n";

const { t } = useSiteT();

/* ============================================================
   文档站切页骨架
   ------------------------------------------------------------
   导航时右侧内容要等一次 HTML 抓取。等待超过 140ms 才挂这块，
   否则本机开发下会闪一下 —— 骨架屏是给「真的在等」用的，
   不是给每一次点击加一个 flourish。

   形状按文档页的真实结构摆：标题 + 导语、区块标题 + 正文 + 表格。
   骨架的形状要贴近内容，内容出现时布局才不跳（UiSkeleton 的
   使用前提，见组件页「边界」段）。
   ============================================================ */
</script>
