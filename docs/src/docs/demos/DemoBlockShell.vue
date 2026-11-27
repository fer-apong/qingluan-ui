<template>
  <!-- 后台外壳（演示数据：审批后台，与「列表页」「详情页」「表单页」区块同一叙事宇宙——
       这个壳就是托着那些页面跑的骨架）。
       侧栏全高；顶栏（语言 / 主色 / 深浅）；内容区独立滚动；页脚。
       真实项目里给壳根 100dvh（这里 100% 跟随演示舞台的高度）。 -->
  <div class="shell-page" :class="{ 'shell-page--drawer': drawerOpen }">
    <!-- 移动端遮罩：抽屉开着时盖住内容，点它或按 Esc 关闭 -->
    <div v-if="drawerOpen" class="shell-page__mask" @click="closeDrawer"></div>

    <!-- 侧栏容器：全高。窄屏变成 fixed 抽屉滑入滑出。
         组件的 hidden 态是「0 宽收起 + 不可交互」，不用于抽屉。 -->
    <div class="shell-page__nav">
      <UiSideNav
        :groups="nav"
        :active-id="activeId"
        :mode="mode"
        brand="审批后台"
        :show-mode-toggle="!drawerOpen"
        label="主导航"
        @navigate="onNavigate"
        @update:mode="mode = $event"
      />
    </div>

    <div class="shell-page__main">
      <!-- 顶栏：把手（移动端）+ 当前页名 + 语言 / 主色 / 深浅。
           三件都是包内组件：写 html[data-brand] / [data-theme] / 语言包上下文。 -->
      <header class="shell-page__topbar">
        <button
          v-if="isNarrow"
          type="button"
          class="icon-btn shell-page__menu"
          aria-label="打开导航"
          @click="drawerOpen = true"
        >
          <UiIcon name="menu-2" :size="20" />
        </button>
        <span class="shell-page__crumb">{{ crumb }}</span>
        <div class="shell-page__tools">
          <UiBrandPicker />
          <UiDarkModeToggle />
          <select class="shell-page__lang" :value="locale" aria-label="界面语言" @change="onLocale">
            <option value="zh-CN">中文</option>
            <option value="en">English</option>
          </select>
        </div>
      </header>

      <!-- 内容区：独立滚动。页面级装配直接铺，分组靠卡片与分割线 -->
      <div class="shell-page__content">
        <!-- 工作台：壳内导航（切 activeId），不是路由跳转 -->
        <template v-if="activeId === 'home'">
          <UiPageHead fluid compact title="工作台" lead="上午好。今天有 3 件申请待审，最早的一件已等了 6 天。">
            <template #meta><span>演示环境 · 不发起真实请求</span></template>
          </UiPageHead>
          <div class="stack shell-page__body">
            <UiCard title="待审申请">
              <ul class="shell-page__todos">
                <li>A-1025 · 李冉 · 设备采购 · 2026-11-21 提交</li>
                <li>A-1029 · 吴桐 · 场地预订 · 2026-11-24 提交</li>
                <li>A-1030 · 陈晓 · 设备采购 · 2026-11-25 提交</li>
              </ul>
              <div class="row row--end shell-page__card-foot">
                <div class="col-auto">
                  <button type="button" class="btn btn--primary" @click="goApprovals">去处理</button>
                </div>
              </div>
            </UiCard>
            <UiCard title="公告">
              <p>本季度的审批额度与流程调整已发布，详见制度页。</p>
            </UiCard>
          </div>
        </template>

        <!-- 审批列表：极简版（只保留表格与分页）。
             完整装配（筛选、批量、三态）见「列表页」区块 -->
        <template v-else-if="activeId === 'approvals'">
          <UiPageHead fluid compact title="审批列表" lead="壳内切页的示例内容；完整装配见「列表页」区块。">
            <template #meta><span>演示环境 · 不发起真实请求</span></template>
          </UiPageHead>
          <UiDataTable
            caption="审批列表"
            :columns="columns"
            :data="rows"
            row-key="id"
            :page-size="5"
          >
            <template #cell-status="{ value }">
              <span class="tag" :class="statusTag[value] || 'tag--info'">{{ value }}</span>
            </template>
          </UiDataTable>
        </template>

        <!-- 设置：偏好开关，演示第三页的卡片分组 -->
        <template v-else>
          <UiPageHead fluid compact title="设置" lead="偏好开关是示例：真实项目换成你的配置面板。">
            <template #meta><span>演示环境 · 不发起真实请求</span></template>
          </UiPageHead>
          <div class="stack shell-page__body">
            <UiCard title="通知偏好">
              <div class="stack shell-page__prefs">
                <UiSwitch v-model="notifyMail" label="每日待办汇总邮件" />
                <UiSwitch v-model="notifyPush" label="审批结果推送" />
              </div>
            </UiCard>
          </div>
        </template>
      </div>

      <!-- 页脚：内容区滚动的收尾 -->
      <footer class="shell-page__footer">
        <span>审批后台 · 演示环境</span>
        <span>v1.0</span>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  UiBrandPicker,
  UiCard,
  UiDarkModeToggle,
  UiDataTable,
  UiIcon,
  UiPageHead,
  UiSideNav,
  UiSwitch,
  provideUiLocale,
} from "@/vue";
import type { SideNavGroup, SideNavItem, SideNavMode, UiLocaleName } from "@/vue";

/* ============================================================
   后台外壳
   ------------------------------------------------------------
   装配要点：
     · 壳 = 侧栏（全高）+ 顶栏 + 内容区（独立滚动）+ 页脚。
       壳根要拿到高度：真实项目给 100dvh，本演示跟随舞台的固定高度。
       内容区滚起来之后，window 级悬浮件（如 UiBackToTop）监听不到
       它——要用悬浮件就得选「整页滚动」的壳形态（取舍见页面 ⑤ 边界）
     · 顶栏三件都是包内组件：UiBrandPicker 写 html[data-brand]（主色，
       需要接入预置主题，见「开始使用」）、UiDarkModeToggle 写
       html[data-theme]、语言切壳内的语言包上下文（provideUiLocale）
     · 侧栏状态机归装配层管：≥1024 展开（full）、640–1023 图标栏
       （mini）、<640 遮罩抽屉（fixed 滑入滑出，装配层 CSS 写）。
       组件的 hidden 态是「0 宽 + 不可交互」，不用于抽屉
     · 内容切换 = activeId + 条件渲染（壳内导航）；真实项目接
       vue-router 后把这三个 template 换成 RouterView，
       activeId 从路由取
     · 抽屉的唤出把手必须在侧栏之外（组件注释把这条定为使用方职责）；
       Esc / 点遮罩 / 点导航项都收抽屉
     · 「去处理」按钮从工作台切到审批列表——壳内导航的演示

   接真实数据要改两处：
     nav 的菜单树（换成接口返回的、已按权限裁剪好的结果）、
     rows / columns（简版列表换成你的数据；完整列表装配见「列表页」
     区块）。三个内容页接 vue-router 时：activeId 从路由取，
     navigate 回调里 router.push。语言切换在真实项目里用
     app.use(uiI18n, { locale }) 全局接，壳里不必自己 provide。

   ⚠️ 断点按视口（matchMedia）不按容器：后台外壳跟视口走是常态；
      跨断点会覆盖手动切换的形态——真实项目由布局系统统一管。
   ============================================================ */

/* 语言包上下文：壳内 provide，切的是组件内置文案（按钮 aria 等）。
   真实项目用 app.use(uiI18n, { locale }) 全局接 */
const locale = ref<UiLocaleName>("zh-CN");
provideUiLocale(locale);

function onLocale(e: Event): void {
  locale.value = (e.target as HTMLSelectElement).value as UiLocaleName;
}

/* 菜单树。真实项目换成接口返回的、已按权限裁剪好的结果 */
const nav: SideNavGroup[] = [
  {
    id: "g-work",
    title: "工作",
    items: [{ id: "home", label: "工作台", icon: "dashboard" }],
  },
  {
    id: "g-approval",
    title: "审批",
    items: [
      { id: "approvals", label: "审批列表", icon: "list" },
      { id: "settings", label: "设置", icon: "settings" },
    ],
  },
];

/* 当前内容页。真实项目接 vue-router 后从路由取 */
const activeId = ref("home");
const crumb = computed(
  () => ({ home: "工作台", approvals: "审批列表", settings: "设置" })[activeId.value] ?? "",
);

/* 侧栏形态：视口决定（≥1024 full / ≥640 mini / <640 抽屉里的 full），
   showModeToggle 可在 full ↔ mini 间手动切；跨断点会被视口覆盖 */
const mode = ref<SideNavMode>("full");
const drawerOpen = ref(false);
const isNarrow = ref(false);

let unbindMedia: (() => void) | undefined;
let unbindKey: (() => void) | undefined;

onMounted(() => {
  const lg = window.matchMedia("(min-width: 1024px)");
  const sm = window.matchMedia("(min-width: 640px)");
  const apply = (): void => {
    isNarrow.value = !sm.matches;
    if (lg.matches) {
      mode.value = "full";
      drawerOpen.value = false;
    } else if (sm.matches) {
      mode.value = "mini";
      drawerOpen.value = false;
    } else {
      /* 抽屉里显示完整侧栏（220px），不收成图标栏 */
      mode.value = "full";
    }
  };
  apply();
  lg.addEventListener("change", apply);
  sm.addEventListener("change", apply);
  unbindMedia = () => {
    lg.removeEventListener("change", apply);
    sm.removeEventListener("change", apply);
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === "Escape" && drawerOpen.value) closeDrawer();
  };
  window.addEventListener("keydown", onKey);
  unbindKey = () => window.removeEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
  unbindMedia?.();
  unbindKey?.();
});

function closeDrawer(): void {
  drawerOpen.value = false;
}

function onNavigate(item: SideNavItem): void {
  activeId.value = item.id;
  /* 抽屉里点完导航就收抽屉：内容已切换，遮罩该撤了 */
  drawerOpen.value = false;
}

function goApprovals(): void {
  activeId.value = "approvals";
}

/* 简版列表的数据与列：与「列表页」区块同一套演示事实 */
const columns = [
  { key: "name", label: "申请人" },
  { key: "task", label: "事项" },
  { key: "status", label: "状态" },
  { key: "date", label: "提交日期" },
];

const rows = [
  { id: "A-1024", name: "陈晓", task: "差旅报销", status: "通过", date: "2026-11-20" },
  { id: "A-1025", name: "李冉", task: "设备采购", status: "待审", date: "2026-11-21" },
  { id: "A-1026", name: "王冕", task: "合同用印", status: "通过", date: "2026-11-21" },
  { id: "A-1027", name: "赵一鸣", task: "服务器扩容", status: "驳回", date: "2026-11-22" },
  { id: "A-1028", name: "周雨", task: "培训报名", status: "通过", date: "2026-11-24" },
  { id: "A-1029", name: "吴桐", task: "场地预订", status: "待审", date: "2026-11-24" },
  { id: "A-1030", name: "陈晓", task: "设备采购", status: "待审", date: "2026-11-25" },
];

const statusTag: Record<string, string> = {
  通过: "tag--success",
  待审: "tag--info",
  驳回: "tag--error",
};

const notifyMail = ref(true);
const notifyPush = ref(false);
</script>

<style scoped>
/* 壳骨架：侧栏全高；顶栏 / 内容 / 页脚三段，内容区独立滚动。
   ⚠️ 行高必须锁定壳根（minmax(0, 100%)）：内容列若写 height:100%，
   在 auto 行里是循环引用——浏览器按内容高解析，行会被内容撑破壳根
   （grid item 的 min-height:auto 又放大它）。列不写高度，交给 stretch；
   min-height:0 允许内容区收缩出滚动。 */
.shell-page {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: minmax(0, 100%);
  height: 100%;
}
.shell-page__nav {
  min-height: 0;
}
/* 侧栏自身已带高度契约（.side-nav 根 height:100% + __scroll 内滚），
   容器给足高度即可，不需要替它操心 */

.shell-page__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

/* 顶栏：与侧栏品牌区同高（--topbar-h），两条底边对得齐 */
.shell-page__topbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--topbar-h);
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--border-subtle);
}
.shell-page__menu {
  flex: none;
}
.shell-page__crumb {
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}
.shell-page__tools {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.shell-page__lang {
  height: 32px;
  padding: 0 var(--space-2);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-body);
  font-size: var(--fs-ui);
}

/* 内容区：独立滚动；内边距让页面不贴边 */
.shell-page__content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--space-4) var(--space-5) var(--space-6);
}
.shell-page__body {
  padding-top: var(--space-4);
}
.shell-page__todos {
  margin: 0;
  padding-left: var(--space-5);
  color: var(--text-body);
}
.shell-page__card-foot {
  margin-top: var(--space-4);
}
.shell-page__prefs {
  padding: var(--space-2) 0;
}

/* 页脚 */
.shell-page__footer {
  flex: none;
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-5);
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}

/* 窄屏：侧栏容器变成 fixed 抽屉，滑入滑出由装配层写。
   ⚠️ 这套媒体查询 + 遮罩 + Esc 已在文档站外壳与本块各写一遍——
   「抄两遍」判据成立，组件线已排 UiSideNav 抽屉形态收编；
   收编后这里的装配层实现随之简化。 */
@media (max-width: 639.98px) {
  .shell-page {
    grid-template-columns: minmax(0, 1fr);
  }
  .shell-page__nav {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    width: var(--side-nav-width);
    transform: translateX(-100%);
    transition: transform var(--motion-move);
    z-index: var(--z-modal);
    box-shadow: var(--shadow-pop);
  }
  .shell-page--drawer .shell-page__nav {
    transform: translateX(0);
  }
  .shell-page__mask {
    position: fixed;
    inset: 0;
    z-index: calc(var(--z-modal) - 1);
    background: rgba(10, 10, 10, .45);
  }
  .shell-page__content {
    padding: var(--space-3) var(--space-4) var(--space-5);
  }
}
</style>
