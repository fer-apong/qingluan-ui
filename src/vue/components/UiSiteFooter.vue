<template>
  <footer class="site-footer">
    <div class="container">
      <div class="site-footer__inner">
        <div class="site-footer__brand">
          <a class="site-footer__logo" :href="home">
            <slot name="logo">品牌</slot>
          </a>
          <p v-if="tagline" class="site-footer__tagline">{{ tagline }}</p>
          <slot name="brand" />
        </div>

        <!-- .row 是布局原语（display:flex + wrap），桌面被 .site-footer__cols
             的 grid 覆盖；手机端回到 flex，子项用 .col-auto 按内容宽并排。 -->
        <nav class="row site-footer__cols" :aria-label="navLabel">
          <slot />
        </nav>
      </div>

      <div class="site-footer__bottom">
        <p v-if="copyright" class="site-footer__copy">{{ copyright }}</p>
        <div class="site-footer__legal">
          <slot name="meta" />
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
/* ============================================================
   UiSiteFooter —— 产品级页脚
   ─────────────────────────────────────────────────────────
   与 UiSiteHeader 成对：页头管「去哪」，页脚管「还有什么」。

   结构固定为三层：
     品牌区（logo + 一句话说明）
     链接区（若干栏，由默认插槽提供）
     底栏（版权 + 版本/授权信息，由 meta 插槽提供）

   为什么背景固定用 ink-800 而不是语义表面：
   页脚在深浅两种模式下都应该是「最深的那一层」。
   --surface-dark 在深色模式下会变成比页面更亮的抬升面，
   用在页脚会让它反而浮起来。这里按规范里「ink-800 页脚」
   的约定取固定值，文字同步用中性灰亮端，两种模式都达标。

   ⚠️ 页脚链接不要做成 hover 才可见的菜单 —— 它是一次性
      信息区，应该直接铺开。

   ⚠️ 版权文字由使用方传入，组件内部不读当前年份 ——
      渲染期禁用当前时间是本项目的 SSR 硬规则（见 ARCHITECTURE §7）。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 品牌区的一句话说明 */
    tagline?: string;
    /** 底栏版权文字 */
    copyright?: string;
    /** logo 链接地址 */
    home?: string;
    /** 链接区的可访问名称 */
    navLabel?: string;
  }>(),
  {
    tagline: "",
    copyright: "",
    home: "/",
    navLabel: "页脚导航",
  },
);
</script>
