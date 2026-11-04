<template>
  <!-- 代码块与高亮：演示「加 language-xxx 就自动上色」 -->
  <UiProse v-if="variant === 'code'">
    <pre><code class="language-ts">// 给代码块加上 language-xxx，挂载后自动上色
interface ToastOptions {
  duration?: number;   // 0 = 不自动关闭
  description?: string;
}

const toast = useToast();
toast.success("已保存", { duration: 3000 });</code></pre>
  </UiProse>

  <!-- 五种语义提示块 -->
  <div v-else-if="variant === 'notes'" class="tsdemo__notes">
    <div class="prose">
      <div class="note"><b>默认（品牌色）</b>补充说明、前置条件这类中性信息。</div>
    </div>
    <div class="prose">
      <div class="note note--warn"><b>警告</b>可能造成数据丢失或不可逆后果的操作。</div>
    </div>
    <div class="prose">
      <div class="note note--success"><b>成功</b>操作已生效、校验已通过。</div>
    </div>
    <div class="prose">
      <div class="note note--error"><b>错误</b>操作失败，并且说明了原因。</div>
    </div>
    <div class="prose">
      <div class="note note--info"><b>信息</b>背景、延伸阅读、相关链接。</div>
    </div>
  </div>

  <!-- 全宽 vs 窄栏：同一段内容放进两个容器，看出 max-width 的差别。
       ⚠️ 演示舞台只有 670 左右宽，放一个 .prose 看不出 720 上限 ——
          必须给两个不同宽度的容器并排，对比才成立。 -->
  <div v-else-if="variant === 'full'" class="tsdemo__compare">
    <div class="tsdemo__compare-col tsdemo__compare-col--narrow">
      <span class="tsdemo__tag">narrow（默认 720 上限）</span>
      <UiProse>
        <p>限宽时正文收在 720px 内。容器比它窄时跟着容器走 —— 像这里，文字只在 237px 内换行，一句话被拆成好几行。</p>
        <table>
          <thead><tr><th>季度</th><th>收入</th><th>成本</th><th>毛利</th><th>毛利率</th><th>订单数</th></tr></thead>
          <tbody>
            <tr><td>Q1</td><td>¥ 1,284,000</td><td>¥ 742,000</td><td>¥ 542,000</td><td>42.2%</td><td>3,120</td></tr>
            <tr><td>Q2</td><td>¥ 1,536,000</td><td>¥ 861,000</td><td>¥ 675,000</td><td>43.9%</td><td>3,684</td></tr>
          </tbody>
        </table>
      </UiProse>
    </div>

    <div class="tsdemo__compare-col">
      <span class="tsdemo__tag">:narrow="false"</span>
      <UiProse :narrow="false">
        <p>取消限宽后内容跟容器走。同一句话在 368px 里只要两三行 —— 并排图表、宽表格要的就是这个横向空间。</p>
        <table>
          <thead><tr><th>季度</th><th>收入</th><th>成本</th><th>毛利</th><th>毛利率</th><th>订单数</th></tr></thead>
          <tbody>
            <tr><td>Q1</td><td>¥ 1,284,000</td><td>¥ 742,000</td><td>¥ 542,000</td><td>42.2%</td><td>3,120</td></tr>
            <tr><td>Q2</td><td>¥ 1,536,000</td><td>¥ 861,000</td><td>¥ 675,000</td><td>43.9%</td><td>3,684</td></tr>
          </tbody>
        </table>
      </UiProse>
    </div>
  </div>

  <!-- 标题阶梯 -->
  <UiProse v-else-if="variant === 'headings'">
    <!-- ⚠️ 这些 h2/h3/h4 是「文章内部」的标题（演示内容），不是页面章节。
         加 data-demo-heading 让文档站的标题规则与右栏目录跳过它们 ——
         否则页面上会出现一个假的「安装」章节。 -->
    <h2 data-demo-heading>安装</h2>
    <p>安装方式取决于项目环境。两种都只用一条命令。</p>
    <h3 data-demo-heading>从包管理器安装</h3>
    <p>推荐这一种，版本可追溯。装完引入样式入口，组件与样式就都就位了。</p>
    <h4 data-demo-heading>离线环境</h4>
    <p>不能联网时用仓库里打好的整包 zip，解压后直接引用。</p>
  </UiProse>

  <!-- 行长：一段有代表性的正文 -->
  <UiProse v-else-if="variant === 'measure'">
    <p>产品在出厂前会经过三轮测试：功能、环境与寿命。每一轮都有明确的通过标准，任一项不达标都会退回上一环节。用户拿到的说明书里只写结论，但结论背后的测试条件是这套流程的一部分。</p>
    <p>这段话的行长就是上限值。把浏览器窗口拉宽，文字不会跟着变宽 —— 超过 720px 的部分留白，而不是把句子拉得更长。</p>
  </UiProse>

  <!-- 段落与行内元素 -->
  <UiProse v-else-if="variant === 'inline'">
    <p>普通段落。链接自动带品牌色与下划线，例如<a href="#04">这篇接入说明</a>，悬停时下划线加粗。</p>
    <p>行内代码也接管了：<code>npm i ui-standards</code> 显示为等宽字体加浅底。强调用 <strong>加粗</strong> 或 <em>斜体</em>。</p>
  </UiProse>

  <!-- 列表 -->
  <UiProse v-else-if="variant === 'lists'">
    <p>无序列表：</p>
    <ul>
      <li>第一项，一句话说清一件事</li>
      <li>第二项</li>
      <li>第三项</li>
    </ul>
    <p>有序列表同样的缩进与间距，只换标记：</p>
    <ol>
      <li>打开设置</li>
      <li>选择「通知」</li>
      <li>关闭不需要的渠道</li>
    </ol>
  </UiProse>

  <!-- 引用与分隔线 -->
  <UiProse v-else-if="variant === 'quote'">
    <blockquote>规范的价值不在写得多全，而在两个人都按同一份做时，结果一样。</blockquote>
    <p>分隔线用于切换话题：</p>
    <hr>
    <p>后半段从头开始，阅读节奏重新起一拍。</p>
  </UiProse>

  <!-- 表格 -->
  <UiProse v-else-if="variant === 'table'">
    <table>
      <thead><tr><th>参数</th><th>默认</th><th>说明</th></tr></thead>
      <tbody>
        <tr><td class="text-mono">duration</td><td>4000</td><td>自动关闭时间（毫秒）</td></tr>
        <tr><td class="text-mono">tone</td><td>info</td><td>语气，四个可选值</td></tr>
      </tbody>
    </table>
  </UiProse>

  <!-- 图片 -->
  <UiProse v-else-if="variant === 'image'">
    <img src="../../../demo/hero-workspace-960.webp" alt="一张桌面照片，作为长文配图的示例" width="960" height="617">
    <p>图片单独成段时不加图注；需要图注时在 figure 里配 figcaption，或用一行小字。</p>
  </UiProse>
</template>

<script setup lang="ts">
import { UiProse } from "@/vue";

/* ============================================================
   排版页的演示岛
   ------------------------------------------------------------
   每一节一个变体，与页面上那段代码块一一对应。

   ⚠️ 用 UiProse 渲染而不是手写 .prose：代码示例要能被「挂载后自动
      高亮」这条能力覆盖 —— 手写 div 不经过组件生命周期，高亮不生效。
      这也顺带保证了演示与代码同源。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?:
      | "measure"
      | "full"
      | "headings"
      | "inline"
      | "lists"
      | "quote"
      | "code"
      | "table"
      | "image"
      | "notes";
  }>(),
  { variant: "measure" },
);
</script>
