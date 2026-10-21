/* ============================================================
   通用 UI 规范 · Vue 组件入口
   ─────────────────────────────────────────────────────────
   只导出组件与 composables。样式不从这里走 ——
   使用方单独 `import 'ui-standards/styles'`。

   理由见 ARCHITECTURE.md §7「SSR 硬规则」：
   组件内 import CSS 会被打进 JS，SSR 下重复注入并产生首屏闪烁。
   ============================================================ */

/* ============================================================
   公共 API —— 已冻结（v1.3.1）
   ─────────────────────────────────────────────────────────
   下面导出的组件名、属性名、事件名、插槽名视为稳定契约。
   破坏性变更需要主版本号递增，并在 CHANGELOG 中列出迁移方法。

   冻结范围：
     · 组件名与导出名
     · props 名称、类型、默认值
     · emit 事件名与参数
     · 具名插槽
   不在此范围（内部实现，可自由调整）：
     · 内部 DOM 结构与类名细节
     · composable 的返回对象字段（除文档化的那几个）
   ============================================================ */

/* ---------- 组件 ---------- */
export { default as UiVisuallyHidden } from "./components/UiVisuallyHidden.vue";
export { default as UiIcon } from "./components/UiIcon.vue";
export { default as UiModal } from "./components/UiModal.vue";
export { default as UiDrawer } from "./components/UiDrawer.vue";
export { default as UiPopover } from "./components/UiPopover.vue";
export { default as UiSiteHeader } from "./components/UiSiteHeader.vue";
export { default as UiSiteFooter } from "./components/UiSiteFooter.vue";
export { default as UiPageHead } from "./components/UiPageHead.vue";
export { default as UiCard } from "./components/UiCard.vue";
export { default as UiProse } from "./components/UiProse.vue";
export { default as UiEmpty } from "./components/UiEmpty.vue";
export { default as UiSkeleton } from "./components/UiSkeleton.vue";
export { default as UiBreadcrumb } from "./components/UiBreadcrumb.vue";
export type { BreadcrumbItem } from "./components/UiBreadcrumb.vue";
export { default as UiList } from "./components/UiList.vue";
export type { ListItem } from "./components/UiList.vue";
export { default as UiSteps } from "./components/UiSteps.vue";
export type { StepItem } from "./components/UiSteps.vue";
export { default as UiTooltip } from "./components/UiTooltip.vue";
export { default as UiPagination } from "./components/UiPagination.vue";
export { default as UiToast } from "./components/UiToast.vue";
export { default as UiTabs } from "./components/UiTabs.vue";
export type { TabItem } from "./components/UiTabs.vue";

/* ---------- Composables ---------- */
export { useScrollLock, lockScroll, unlockScroll, getScrollLockCount } from "./composables/useScrollLock";
export { useDismiss } from "./composables/useDismiss";
export type { UseDismissOptions } from "./composables/useDismiss";
export { useFocusTrap } from "./composables/useFocusTrap";
export type { UseFocusTrapOptions } from "./composables/useFocusTrap";
export { useSticky } from "./composables/useSticky";
export type { UseStickyReturn } from "./composables/useSticky";
export { registerIcons, hasIcon, getIconMarkup } from "./composables/useIconRegistry";
export type { RegisterIconsOptions } from "./composables/useIconRegistry";
/* 已废弃：图标已内置，这两个导出仅为兼容旧代码保留，调用无效果。 */
export { provideIconSprite, useIconSprite } from "./composables/useIconSprite";
export { useToast } from "./composables/useToast";
export type { ToastItem, ToastTone, ToastOptions, UseToastReturn } from "./composables/useToast";
