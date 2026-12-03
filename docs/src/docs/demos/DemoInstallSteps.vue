<template>
  <UiStepTabs v-model="active" :steps="steps" :label="t('di.label')">
    <template #install>
      <pre><span class="c"># 当前目录：你的项目根目录（有 package.json 的地方）</span>
npm i ui-standards

<span class="c"># 确认装上了，能看到版本号</span>
npm ls ui-standards</pre>
    </template>

    <template #theme>
      <p class="sub" v-html="t('di.themeSub')"></p>
      <pre><span class="c"># 当前目录：你的项目根目录</span>
npx ui-theme init

<span class="c"># 改 ui.config.json 里的 primary，然后</span>
npx ui-theme build</pre>
      <div class="note" v-html="t('di.themeNote')"></div>
    </template>

    <template #style>
      <pre><span class="c">// 当前文件：你的项目 src/main.ts</span>
<span class="k">import</span> <span class="c">'ui-standards/styles'</span>

<span class="c">// 纯英文站 / 内部后台，不想带中文字体包时改用轻量入口：</span>
<span class="c">// import 'ui-standards/styles/latin'</span></pre>
      <div class="note warn" v-html="t('di.styleWarn')"></div>
      <div class="note" v-html="t('di.styleNote')"></div>
    </template>

    <template #use>
      <pre><span class="c">&lt;!-- 当前文件：你的项目 src/App.vue --&gt;</span>
&lt;script setup lang=<span class="k">"ts"</span>&gt;
<span class="k">import</span> { UiField, UiInput, UiIcon } <span class="k">from</span> <span class="c">'ui-standards'</span>
&lt;/script&gt;

&lt;template&gt;
  &lt;UiField label=<span class="k">"项目名称"</span> required&gt;
    &lt;UiInput v-model=<span class="k">"name"</span> placeholder=<span class="k">"输入一个名称"</span> /&gt;
  &lt;/UiField&gt;

  &lt;UiIcon name=<span class="k">"search"</span> /&gt;          <span class="c">&lt;!-- 界面图标，20px --&gt;</span>
  &lt;UiIcon name=<span class="k">"github"</span> brand /&gt;    <span class="c">&lt;!-- 品牌 logo --&gt;</span>
&lt;/template&gt;</pre>
      <p class="sub" v-html="t('di.useSub')"></p>
    </template>
  </UiStepTabs>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { UiStepTabs } from "@/vue";
import { siteKey, useSiteT } from "../site-i18n";

/* ============================================================
   首页「三分钟接入」—— 四步用 UiStepTabs 承载
   ------------------------------------------------------------
   为什么不是「上面一个步骤条、下面平铺四段」：
   那样步骤条只是装饰，点了没反应，和内容没有关系 —— 读者会以为
   它是进度指示，实际却是静态图。这里用可切换的步骤导航，
   点哪步看哪步，且每一步的代码都能单独复制。

   ⚠️ 内容仍然是静态 HTML 片段（不是组件渲染）：这几段讲的是
      「在你自己项目里跑什么命令」，本身没有可交互的东西。
      真要看组件长什么样，见下面「接上之后长这样」那一块。

   ⚠️ 说明文字走站点字典（site-i18n 的 di.* 键），随站点语言切换；
      代码块与注释不翻译 —— 代码与文档同源，复制即用。
   ============================================================ */

const { t } = useSiteT();

const STEPS = [
  { id: "install", key: "di.s1" },
  { id: "theme", key: "di.s2" },
  { id: "style", key: "di.s3" },
  { id: "use", key: "di.s4" },
] as const;

const steps = computed(() =>
  STEPS.map((item) => ({ id: item.id, label: t(siteKey(item.key)) })),
);

/* 默认停在第一步。v-model 是受控用法，演示组件本身也支持非受控 */
const active = ref("install");
</script>
