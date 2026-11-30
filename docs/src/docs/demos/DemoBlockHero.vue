<template>
  <!-- 官网首屏装配（演示品牌：青鸾 UI 框架——本库自己的品牌，官网语境
       与后台各块的审批宇宙互不相干）。
       页头玻璃浮层压深色 hero；左文案右截图轮播，窄屏纵向堆叠。
       分列用发布类栅格（g-12 g-lg-*），不再手写两栏样式。 -->
  <div class="hero-page">
    <UiSiteHeader overlay brand="青鸾" :links="links">
      <!-- 反白 logo：overlay 页头压深色底，用全白版；
           真实项目换成你的 logo（下面的 import 路径就是接缝） -->
      <template #logo>
        <img class="hero-page__logo" :src="logoInverse" alt="青鸾 QINGLUAN" />
      </template>
      <template #actions>
        <a class="hero-page__signin" href="#" @click.prevent="note('登录')">登录</a>
        <button type="button" class="btn btn--primary btn--sm" @click="note('开始使用')">开始使用</button>
      </template>
    </UiSiteHeader>

    <!-- 两栏 = 发布类栅格：窄屏各占满一行（g-12），≥1024 起平分。
         对齐与避让是分列之外的排印，仍在这里（见样式注释） -->
    <div class="grid-12 hero-page__body">
      <div class="g-12 g-lg-6 hero-page__copy">
        <p class="hero-page__eyebrow">QINGLUAN · VUE 3 组件工具包</p>
        <!-- 标题断行手动控制（br 标签）：窄列里自动断行会把「这件事」拆出孤字 -->
        <h1 class="hero-page__title">界面这件事，<br />别再从零拼</h1>
        <p class="hero-page__lead">
          组件、令牌与整页装配一次配齐，行为与无障碍都已接好；一处主色配置，
          色阶与深色方案整套生成——把时间花在你的业务上。
        </p>
        <div class="hero-page__cta">
          <button type="button" class="btn btn--primary btn--lg" @click="note('开始使用')">开始使用</button>
          <button type="button" class="btn btn--ghost btn--lg" @click="note('查看组件')">查看组件</button>
        </div>
        <p class="hero-page__trust">Vue 3 · 深浅色与多品牌开箱即用 · 后端无关</p>
      </div>

      <div class="g-12 g-lg-6 hero-page__visual">
        <!-- 截图轮播：文档站当前样貌。img 的 import 路径就是接缝——
             真实项目换成你的产品截图。截图要定高（aspect-ratio），
             否则加载前高度为 0，轮播切页会跳（轮播组件页 ⑤ 段）。 -->
        <!-- 浅色截图配暗色控件（controls-tone），窄列里按钮压图（
             arrow-position=inside）内容最大化——两属性常配对出现 -->
        <UiCarousel controls-tone="dark" arrow-position="inside" label="青鸾界面预览">
          <UiCarouselItem v-for="s in slides" :key="s.caption" :label="s.caption">
            <img class="hero-page__shot" :src="s.src" :alt="s.alt" />
          </UiCarouselItem>
        </UiCarousel>
      </div>
    </div>

    <UiToast />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount } from "vue";
import { UiCarousel, UiCarouselItem, UiSiteHeader, UiToast, useToast } from "@/vue";
import type { SiteNavLink } from "@/vue";
/* 资产走静态 import：构建期打包进产物，运行时路径不会在构建后失效。
   —— 这几行就是接缝：真实项目换成你的 logo 与产品截图 */
import logoInverse from "../../../demo/qingluan-logo-inverse.svg";
import shotShell from "../../../demo/qingluan-shot-shell.jpg";
import shotTheme from "../../../demo/qingluan-shot-theme.jpg";
import shotComponents from "../../../demo/qingluan-shot-components.jpg";
import shotDark from "../../../demo/qingluan-shot-dark.jpg";

const toast = useToast();

/* ============================================================
   官网首屏（Hero）
   ------------------------------------------------------------
   装配要点：
     · 页头 overlay（玻璃浮层、白字）压在深色 hero 上——overlay 只把
       文字转白，压浅色 hero 会看不清（组件页边界明写）；深色渐变 +
       主色光斑是它最稳的搭档。hero 根必须 position: relative，
       它是浮层（absolute）的定位基准
     · 品牌区用 #logo 插槽放图：深色底配反白版 logo（全白），
       浅底页头用正常版
     · 两栏分列用发布类栅格（grid-12 + g-12 g-lg-6 × 2）：
       窄屏纵向堆叠是栅格自带的，不用手写断点；对齐（垂直居中）
       与页头避让是分列之外的排印，在样式里
     · 主 CTA 实心、次 CTA ghost（白字半透明，天生配深色底）；
       页头的轻 CTA 是小档（btn--sm），与主区大档重复出现是官网常态
     · 眉题与光斑用主色浅阶 / color-mix 跟主题走：换主色整块跟着变
     · 轮播是 UiCarousel 默认形态（一屏一张、纯图标翻页钮）；
       每张截图定高（aspect-ratio），高度不随图片加载跳动

   接真实项目要改四处：
     资产 import（logo 与产品截图，换成你的文件）、
     links 的导航项（「#」换成你的路由）、
     文案区（眉题 / 标题 / 导语 / 信任行，换成你的产品话术）、
     slides 的标题与 alt（随你的截图换）。
     CTA 的 note() 换成真实入口。

   ⚠️ min-height 是演示素坯；真实项目要满屏首屏改 100svh
      （比 100vh 稳：手机地址栏收放不会跳）。
   ============================================================ */

/* 导航项。真实项目换成你的栏目与路由；演示里没有别的页面可去 */
const links: SiteNavLink[] = [
  { href: "#", label: "产品" },
  { href: "#", label: "定价" },
  { href: "#", label: "文档" },
];

/* 轮播截图。真实项目换成你的产品截图；alt 写清界面里有什么 */
const slides = [
  {
    src: shotShell,
    caption: "整页装配 · 后台外壳",
    alt: "后台系统界面：侧栏导航、工作台问候语与待审申请卡片",
  },
  {
    src: shotTheme,
    caption: "十三套预置主题，一处配置全站换色",
    alt: "主题页：按色相排列的十三个主题色按钮",
  },
  {
    src: shotComponents,
    caption: "组件开箱即用，行为与无障碍已接好",
    alt: "组件页：按分类排列的组件目录卡片",
  },
  {
    src: shotDark,
    caption: "深色模式开箱即用",
    alt: "深色模式下的组件目录页",
  },
];

function note(what: string): void {
  toast.info(`演示环境：「${what}」未接入，替换成你的路由或流程`);
}

/* 组件卸载时清掉未关闭的提示：提示队列是全局单例，不随组件销毁 */
onBeforeUnmount(() => toast.clear());
</script>

<style scoped>
/* hero 根：relative 是页头浮层（overlay = absolute）的定位基准；
   深色底是 overlay 白字的前提。背景三层：纯色兜底（渐变加载前、
   对比度检查取的就是它）+ 主色光斑 + 纵向渐变。
   光斑用 color-mix 掺出主色的半透明——颜色来自令牌，换主色跟着变。
   ⚠️ 光斑中心避让页头横带：页头文字全宽横贯，压进光斑亮心的
   笔画会把对比度拉到 3:1 以下（实测踩过）。中心放在轮播后面。 */
.hero-page {
  position: relative;
  min-height: 640px;
  color: #fff;
  background-color: #0b1424;
  background-image:
    radial-gradient(50% 32% at 78% 44%, color-mix(in oklab, var(--color-primary-400) 30%, transparent), transparent 70%),
    linear-gradient(168deg, #142440 0%, #0a1222 62%);
}

/* 两栏的排印部分：垂直居中对齐 + 页头避让 + 素坯限宽。
   分列交给上面的栅格类（g-12 g-lg-*），这里不写 grid-template */
.hero-page__body {
  /* 视觉列与文案列底对齐：图挂在文案块底部，重心下移不显飘 */
  align-items: end;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  /* 顶部内边距 = 页头高 + 呼吸：overlay 浮在内容上面，主体要让位 */
  padding: 116px clamp(24px, 6vw, 56px) 72px;
}

/* 眉题：主色浅阶 + 字距，压深底读得清 */
.hero-page__eyebrow {
  margin: 0 0 var(--space-3);
  color: var(--color-primary-200);
  font-size: var(--fs-ui);
  font-weight: var(--fw-medium);
  letter-spacing: 0.2em;
}
.hero-page__title {
  margin: 0 0 var(--space-4);
  color: #fff;
  /* 上限用 h1 档：手动断成两行后每行 5–6 字，大字档放不下 */
  font-size: clamp(30px, 4.6vw, var(--fs-h1));
  line-height: 1.2;
}
.hero-page__lead {
  margin: 0 0 var(--space-6);
  max-width: 34em;
  color: #c6d2e2;
  font-size: var(--fs-lead);
  line-height: 1.7;
}
/* CTA 组：主按钮实心、次按钮 ghost（白字半透明，天生配深色底）。
   能换行（flex-wrap）——窄屏两个大按钮挤一行会溢出 */
.hero-page__cta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin: 0 0 var(--space-4);
}
.hero-page__trust {
  margin: 0;
  color: #9fb0c3;
  font-size: var(--fs-ui);
}

/* 页头里的反白 logo 与登录链接（插槽 / actions） */
.hero-page__logo {
  display: block;
  height: 26px;
  width: auto;
}
.hero-page__signin {
  color: #fff;
  font-size: var(--fs-ui);
  text-decoration: none;
  margin-right: var(--space-3);
}
.hero-page__signin:hover {
  text-decoration: underline;
}
/* 极窄视口（≤480）藏登录链接：nav 是 min-width:0 的可收缩子项，
   容器被压窄后内容（overflow: visible）会画进 actions 的地盘——
   两个白字叠在一起。登录入口让路，真实项目收进汉堡抽屉 */
@media (max-width: 480px) {
  .hero-page__logo {
    height: 20px;
  }
  .hero-page__signin {
    display: none;
  }
}

/* 截图：深底上浮浅框（产品截图位）。16:10 定高——
   高度不随图片加载跳动（轮播组件页 ⑤ 段） */
.hero-page__shot {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  object-position: top;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  box-shadow: 0 24px 48px rgb(0 0 0 / 0.35);
}
</style>
