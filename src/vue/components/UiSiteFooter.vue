<template>
  <footer class="site-footer" :class="{ 'site-footer--compact': compact }">
    <div class="container">
      <!-- compact：后台式页脚，只有一行（品牌 · 版权 · 版本）。
           不渲染链接栏 —— 后台场景里左侧导航已经承担了全部导航职责，
           页脚再铺一版就是第二份导航数据。
           ⚠️ 品牌是**可选**的：后台式里左侧写产品名通常没有意义，
              不传 brand、也不写 #logo 时整块不渲染，版权自然落到左侧。
              内容型不这样处理 —— 那是它设计出来的一栏，空着会像没加载完。 -->
      <div v-if="compact" class="site-footer__bottom site-footer__bottom--compact">
        <a v-if="brand || $slots.logo" class="site-footer__logo site-footer__logo--inline" :href="home">
          <slot name="logo">{{ brand }}</slot>
        </a>
        <p v-if="copyright" class="site-footer__copy">{{ copyright }}</p>
        <div class="site-footer__legal">
          <slot name="meta" />
        </div>
      </div>

      <template v-else>
        <div class="site-footer__inner">
          <div class="site-footer__brand">
            <a class="site-footer__logo" :href="home">
              <slot name="logo">{{ brand || "品牌" }}</slot>
            </a>
            <p v-if="tagline" class="site-footer__tagline">{{ tagline }}</p>
            <slot name="brand" />
          </div>

          <!-- .row 是布局原语（display:flex + wrap），桌面被 .site-footer__cols
               的 grid 覆盖；手机端回到 flex，子项用 .col-auto 按内容宽并排。
               列数按实际分组数给出（--2 … --5），避免四组时留一个空列。 -->
          <nav
            class="row site-footer__cols"
            :class="groups.length ? `site-footer__cols--${Math.min(5, groups.length)}` : undefined"
            :aria-label="navLabel"
          >
            <slot>
              <div v-for="group in groups" :key="group.title" class="site-footer__col">
                <p class="site-footer__heading" role="heading" aria-level="2">
                  {{ group.title }}
                </p>
                <a
                  v-for="link in group.links"
                  :key="link.href"
                  class="site-footer__link"
                  :href="link.href"
                >{{ link.label }}</a>
              </div>
            </slot>
          </nav>
        </div>

        <div class="site-footer__bottom">
          <p v-if="copyright" class="site-footer__copy">{{ copyright }}</p>
          <div class="site-footer__legal">
            <slot name="meta" />
          </div>
        </div>
      </template>
    </div>
  </footer>
</template>

<script setup lang="ts">
/* ============================================================
   UiSiteFooter —— 页脚
   ─────────────────────────────────────────────────────────
   与 UiSiteHeader 成对：页头管「去哪」，页脚管「还有什么」。

   两种形态：
     compact=false  三层（品牌区 / 链接栏 / 底栏）。内容型站点用，
                    页脚是导航的第二级入口。
     compact=true   只有一行（品牌 · 版权 · 版本）。后台式布局用，
                    左侧导航已承担全部导航职责。

   链接栏默认由 groups 数据渲染，结构与类名固定。默认插槽整段替换它 ——
   需要「关注我们」这类非链接列时用插槽，但列宽由 .site-footer__cols
   的 grid 决定，插槽里也要按同样的列结构写。

   ⚠️ compact 不是「小一号」，是**少两层**。样式上它沿用底栏那条
      分隔线，只是把品牌从上方移到行内。

   为什么背景固定用 ink-800 而不是语义表面：
   页脚在深浅两种模式下都应该是「最深的那一层」。
   --surface-dark 在深色模式下会变成比页面更亮的抬升面，
   用在页脚会让它反而浮起来。这里按规范里「ink-800 页脚」
   的约定取固定值，文字同步用中性灰亮端，两种模式都达标。

   ⚠️ 非 compact 形态的页脚链接不要做成 hover 才可见的菜单 ——
      它是一次性信息区，应该直接铺开。

   ⚠️ 版权文字由使用方传入，组件内部不读当前年份 ——
      渲染期禁用当前时间是本项目的 SSR 硬规则（见 ARCHITECTURE §7）。
   ============================================================ */

export interface FooterLink {
  /** 链接地址 */
  href: string;
  /** 链接文字 */
  label: string;
}

export interface FooterGroup {
  /** 分组标题 */
  title: string;
  /** 该组下的链接 */
  links: FooterLink[];
}

withDefaults(
  defineProps<{
    /** 链接分组。传了就由组件渲染，也可以用默认插槽整段替换 */
    groups?: FooterGroup[];
    /** 品牌名。不传时显示「品牌」，也可以整个换成 #logo 插槽 */
    brand?: string;
    /** 品牌区的一句话说明 */
    tagline?: string;
    /** 底栏版权文字 */
    copyright?: string;
    /** logo 链接地址 */
    home?: string;
    /** 链接区的可访问名称 */
    navLabel?: string;
    /** 紧凑形态：只有一行，不渲染链接栏 */
    compact?: boolean;
  }>(),
  {
    groups: () => [],
    brand: "",
    tagline: "",
    copyright: "",
    home: "/",
    navLabel: "页脚导航",
    compact: false,
  },
);
</script>
