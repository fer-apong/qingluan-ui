<template>
  <UiSiteHeader layout="single" sticky-nav>
    <template #logo>示例科技</template>

    <template #nav>
      <a class="site-nav__link is-active" href="#home">首页</a>
      <a class="site-nav__link" href="#products">产品</a>
      <a class="site-nav__link" href="#about">关于</a>
    </template>

    <template #actions>
      <button class="icon-btn" type="button" aria-label="切换深浅色" @click="toggleMode">
        <svg class="icon icon--20" viewBox="0 0 24 24" aria-hidden="true" fill="none"
             stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
        </svg>
      </button>
    </template>
  </UiSiteHeader>

  <main>
    <UiPageHead
      title="新项目模板"
      lead="这个页面只依赖 ui-standards 的发布资产，不引用规范站的任何文件。能正常显示，说明接入是完整的。"
    />

    <section class="container" style="padding-block: var(--space-10)">
      <h2 style="font-size: var(--fs-h2); font-weight: 600; margin-bottom: var(--space-5)">组件示例</h2>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--space-5)">
        <UiCard title="卡片" text="圆角 16、边框 1px、内边距 24。这些值都来自令牌，换主色时自动跟随。" />

        <UiCard title="可点击卡片" text="interactive 时渲染成 &lt;a&gt;，带 hover 阴影。" interactive href="#card" />
      </div>

      <div style="display: flex; gap: var(--space-3); flex-wrap: wrap; margin-top: var(--space-8)">
        <button class="btn btn--primary" type="button" @click="openModal = true">打开模态框</button>
        <button class="btn btn--secondary" type="button" @click="showToast">显示提示</button>
        <UiPopover role="menu">
          <template #trigger>下拉菜单</template>
          <button class="dropdown__item" type="button" role="menuitem" tabindex="-1">编辑</button>
          <button class="dropdown__item" type="button" role="menuitem" tabindex="-1">复制</button>
          <div class="dropdown__sep" role="separator"></div>
          <button class="dropdown__item dropdown__item--danger" type="button" role="menuitem" tabindex="-1">删除</button>
        </UiPopover>
      </div>

      <div style="margin-top: var(--space-10)">
        <UiTabs :tabs="tabs">
          <template #one>第一个面板的内容。</template>
          <template #two>第二个面板的内容。用 ← → 切换。</template>
        </UiTabs>
      </div>

      <div class="prose" style="margin-top: var(--space-10)">
        <h2>长文排版</h2>
        <p>这一段演示 <code>.prose</code>：行宽 720px、行高 1.75，适合帮助中心或说明页。</p>
        <div class="note">提示块。用 <code>.note</code>，警告用 <code>.note--warn</code>。</div>
      </div>
    </section>
  </main>

  <UiModal v-model:open="openModal" title="确认操作">
    <p>模态框用原生 <code>&lt;dialog&gt;</code>，自动处理 Esc、焦点陷阱与滚动锁。</p>

    <template #footer>
      <button class="btn btn--secondary" type="button" @click="openModal = false">取消</button>
      <button class="btn btn--primary" type="button" @click="confirm">确认</button>
    </template>
  </UiModal>

  <UiToast />
</template>

<script setup lang="ts">
import { ref } from "vue";
import {
  UiSiteHeader,
  UiPageHead,
  UiCard,
  UiModal,
  UiPopover,
  UiTabs,
  UiToast,
  useToast,
  type TabItem,
} from "ui-standards";

const openModal = ref(false);
const toast = useToast();

const tabs: TabItem[] = [
  { id: "one", label: "标签一" },
  { id: "two", label: "标签二" },
];

function showToast(): void {
  toast.success("已保存");
}

function confirm(): void {
  openModal.value = false;
  toast.success("操作已完成");
}

/* 深浅色切换：与规范站同一套约定，存 localStorage */
function toggleMode(): void {
  const root = document.documentElement;
  const current = root.getAttribute("data-theme");
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effective = current ?? (systemDark ? "dark" : "light");
  const next = effective === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try {
    localStorage.setItem("ui-color-mode", next);
  } catch {
    /* 忽略隐私模式写入失败 */
  }
}
</script>
