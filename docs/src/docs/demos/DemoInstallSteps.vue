<template>
  <UiStepTabs v-model="active" :steps="STEPS" label="三分钟接入">
    <template #install>
      <pre><span class="c"># 当前目录：你的项目根目录（有 package.json 的地方）</span>
npm i ui-standards

<span class="c"># 确认装上了，能看到版本号</span>
npm ls ui-standards</pre>
    </template>

    <template #theme>
      <p class="sub">一条命令做三件事：写 <code>ui.config.json</code>、建
        <code>src/styles/</code>、把两行 import 接到你的样式入口。之后改主色
        只需要改配置再跑 <code>build</code>。</p>
      <pre><span class="c"># 当前目录：你的项目根目录</span>
npx ui-theme init

<span class="c"># 改 ui.config.json 里的 primary，然后</span>
npx ui-theme build</pre>
      <div class="note">
        <b>配置与产物都落在你自己项目里，不在 <code>node_modules</code>。</b>
        重装依赖、升级版本、<code>npm ci</code> 都不会丢 —— 它们就是普通源码文件。
        <br><br>
        生成器会拒绝不可用的主色并说明原因（明度超出可用带、色阶不单调等），
        同时给出最近的可用色。<b>照着换一个，不要改阈值</b>。
      </div>
    </template>

    <template #style>
      <pre><span class="c">// 当前文件：你的项目 src/main.ts</span>
<span class="k">import</span> <span class="c">'ui-standards/styles'</span>

<span class="c">// 纯英文站 / 内部后台，不想带中文字体包时改用轻量入口：</span>
<span class="c">// import 'ui-standards/styles/latin'</span></pre>
      <div class="note warn">
        <b>顺序不能反。</b><code>ui-theme init</code> 会把你的
        <code>tokens.generated.css</code> 接在规范样式之后 —— 两者都是
        <code>:root</code> 变量，后引入的赢。手动调整时若把生成结果放前面，
        页面会静默用回包内默认主色。
      </div>
      <div class="note">
        <b>要用预置主题切换器</b>（页头那个调色板按钮）：样式入口已经带上了
        <code>theme-presets.generated.css</code>，组件直接用
        <code>&lt;UiThemePicker /&gt;</code> 即可。预置清单位于
        <code>src/theme/presets.json</code>；改完要重新生成 CSS 变量块，
        使用方项目里把对应的变量块一起放进自己的样式入口。
      </div>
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
      <p class="sub">图标名直接写，不需要配路径，也不需要复制 sprite ——
        组件内置图标数据。名字写错不会报错，只是显示空白：
        用之前先查 <a class="link-brand" href="icons.html">「图标」页</a>。</p>
    </template>
  </UiStepTabs>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiStepTabs } from "@/vue";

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
   ============================================================ */

const STEPS = [
  { id: "install", label: "装包" },
  { id: "theme", label: "生成配色" },
  { id: "style", label: "引样式" },
  { id: "use", label: "用组件" },
];

/* 默认停在第一步。v-model 是受控用法，演示组件本身也支持非受控 */
const active = ref("install");
</script>
