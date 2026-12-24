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
export { default as UiIconButton } from "./components/UiIconButton.vue";
export { default as UiButton } from "./components/UiButton.vue";
export { default as UiModal } from "./components/UiModal.vue";
export type { ModalSize, ModalCloseReason } from "./components/UiModal.vue";
export { default as UiCommandPalette } from "./components/UiCommandPalette.vue";
export type { CommandPaletteItem, CommandPaletteGroup } from "./components/UiCommandPalette.vue";
export { default as UiDrawer } from "./components/UiDrawer.vue";
export type { DrawerSize, DrawerSide, DrawerCloseReason } from "./components/UiDrawer.vue";
export { default as UiPopover } from "./components/UiPopover.vue";
/* items 模式的数据形状（类型，运行时零成本）——typed 消费方
   （admin 等）构造菜单数组时需要；v3.11.1 补导出 */
export type {
  PopoverEntry,
  PopoverItem,
  PopoverDivider,
  PopoverGroup,
  PopoverItemRole,
} from "./components/UiPopover.vue";
export { default as UiSiteHeader } from "./components/UiSiteHeader.vue";
export type { SiteNavLink } from "./components/UiSiteHeader.vue";
export { default as UiSiteFooter } from "./components/UiSiteFooter.vue";
export type { FooterGroup, FooterLink } from "./components/UiSiteFooter.vue";
export { default as UiPageHead } from "./components/UiPageHead.vue";
export { default as UiCard } from "./components/UiCard.vue";
export { default as UiProse } from "./components/UiProse.vue";
export { highlightCode, highlightProse, isSupportedLang } from "./prose/highlight";
export type { ProseLang } from "./prose/highlight";
export { default as UiEmpty } from "./components/UiEmpty.vue";
export { default as UiSkeleton } from "./components/UiSkeleton.vue";
export { default as UiTable } from "./components/UiTable.vue";
export { default as UiTableCheck } from "./components/UiTableCheck.vue";
export { default as UiDataTable } from "./components/UiDataTable.vue";
export type { DataTableColumn } from "./components/table-context";
export { default as UiAvatar } from "./components/UiAvatar.vue";
export { default as UiCalendar } from "./components/UiCalendar.vue";
export type { CalendarCell, CalendarPickInfo } from "./components/UiCalendar.vue";
/* 农历不依赖任何组件，单独导出 —— 表单项里要显示「九月十七」时不值得
   为此渲染一个日历。范围外的日期返回 null，调用方降级为只显示公历。 */
export {
  solarToLunar,
  solarTermOf,
  festivalOf,
  isHolidayOf,
  lunarInfoOf,
  ganzhiOf,
  LUNAR_RANGE,
} from "./lunar";
export type { LunarDate } from "./lunar";
/* ---------- 数据展示（v2.11 新增） ----------
   两个都是「浏览器里自己跑」的组件，没有请求、没有数据源：
   UiCountdown 只回答「离某个时刻还剩多久」，UiNumberAnimation 只回答
   「一个数从 A 变到 B」。语义色、尺寸、阈值一律不内置。 */
export { default as UiCountdown } from "./components/UiCountdown.vue";
export type { CountdownParts } from "./components/UiCountdown.vue";
export { default as UiNumberAnimation } from "./components/UiNumberAnimation.vue";
/* ---------- 行内提示与状态（admin 加深批次） ----------
   四件 admin 场景反复出现的小件：状态标签、分割线、行内提示、滚动区。
   样式全部复用 Foundation 既有类（.tag / .divider），组件补的是
   语义与接线（读屏角色、键盘滚动）—— 不引入第二套配色。
   UiDropdownMenu 不单独存在：UiPopover 的 items 模式就是菜单语义
   （role=menu + 方向键 + 分隔线 + danger 标红），再立一个组件名
   只会多一个名字要记。 */
export { default as UiBadge } from "./components/UiBadge.vue";
export type { BadgeTone } from "./components/UiBadge.vue";
export { default as UiCountBadge } from "./components/UiCountBadge.vue";
export { default as UiSeparator } from "./components/UiSeparator.vue";
export { default as UiAlert } from "./components/UiAlert.vue";
export type { AlertTone } from "./components/UiAlert.vue";
export { default as UiScrollArea } from "./components/UiScrollArea.vue";
/* ---------- 折叠与导航 ---------- */
export { default as UiCollapse } from "./components/UiCollapse.vue";
export { default as UiCollapseItem } from "./components/UiCollapseItem.vue";
export type { CollapseName } from "./components/collapse-context";
export { default as UiBreadcrumb } from "./components/UiBreadcrumb.vue";
export type { BreadcrumbItem } from "./components/UiBreadcrumb.vue";
export { default as UiList } from "./components/UiList.vue";
export type { ListItem } from "./components/UiList.vue";
/* 描述列表。后台详情页的主体（label-value 两列）。
   做成组件的理由不是样式（CSS 早就有），而是 <dl> 的语义结构与
   「字段存在但值为空」的处理 —— 两者手写都会漏。 */
export { default as UiDescList } from "./components/UiDescList.vue";
export type { DescItem } from "./components/UiDescList.vue";
/* 进度条。确定 / 不确定由 value 是否传决定，不是一个布尔开关 ——
   不传就是「这里有个进度条，但不知道多少」。
   ⚠️ aria-valuenow 由组件写，手写 <div class="progress"> 几乎一定漏。 */
export { default as UiProgress } from "./components/UiProgress.vue";
/* 图片灯箱。时间线的图片、商品图、单据查看都用它 ——
   不依赖时间线，单独可用。 */
export { default as UiLightbox } from "./components/UiLightbox.vue";
export type { LightboxImage } from "./components/UiLightbox.vue";
/* 时间线。只做事件流（「之前发生过什么」）——
   流程进度是 UiSteps 的职责，两者数据形状不同（事件流 vs 状态机）。
   ⚠️ 字段全部可空，空则整块不渲染；order 只反转显示，序号仍按数据顺序。 */
export { default as UiTimeline } from "./components/UiTimeline.vue";
export type {
  TimelineItem,
  TimelineImage,
  TimelineMeta,
  TimelineAction,
  TimelineAuthor,
  TimelineTone,
} from "./components/UiTimeline.vue";
/* 树形结构。三个状态各自一个 v-model —— 不设裸 v-model：
   expanded / checked / selected 互相独立，让「裸 v-model 绑哪个」
   靠猜就是口径混乱的源头。
   节点字段与 SideNavItem 对齐（id / label / icon / disabled / children）。 */
export { default as UiTree } from "./components/UiTree.vue";
export type { TreeItem, TreeKey, TreeNodeScope } from "./components/tree-context";
export { default as UiSteps } from "./components/UiSteps.vue";
export type { StepItem } from "./components/UiSteps.vue";
export { default as UiStepTabs } from "./components/UiStepTabs.vue";
export type { StepTabItem } from "./components/UiStepTabs.vue";
export { default as UiTooltip } from "./components/UiTooltip.vue";
export { default as UiPagination } from "./components/UiPagination.vue";
export { default as UiToast } from "./components/UiToast.vue";
export { default as UiTabs } from "./components/UiTabs.vue";
export type { TabItem } from "./components/UiTabs.vue";
/* 轮播图。内容是任意 HTML（图、卡片、视频都一样）——
   组件只负责「换页」，不认识内容，也没有任何图片相关属性。
   ⚠️ 高度由内容决定（取最高的那张），没有 height 属性；
      要定高就设 CSS 变量 --carousel-height。
   ⚠️ 自动播放默认关；没有内置暂停按钮，需要时在轮播外调 pause()。 */
export { default as UiCarousel } from "./components/UiCarousel.vue";
export { default as UiCarouselItem } from "./components/UiCarouselItem.vue";
export type { CarouselSlotScope } from "./components/carousel-context";

/* ---------- 表单字段（v2 新增） ----------
   这批组件的共同点：把标签关联、错误关联、必填与禁用语义全部接好，
   使用者只写"这个字段叫什么、值是什么、错在哪"。 */
export { default as UiField } from "./components/UiField.vue";
export { default as UiInput } from "./components/UiInput.vue";
export { default as UiTextarea } from "./components/UiTextarea.vue";
export { default as UiSelect } from "./components/UiSelect.vue";
export type { SelectOption } from "./components/UiSelect.vue";
export { default as UiSwitch } from "./components/UiSwitch.vue";
export { default as UiCheckboxGroup } from "./components/UiCheckboxGroup.vue";
export type { ChoiceOption } from "./components/UiCheckboxGroup.vue";
export { default as UiRadioGroup } from "./components/UiRadioGroup.vue";
export type { RadioOption } from "./components/UiRadioGroup.vue";
export { default as UiSegmented } from "./components/UiSegmented.vue";
export type { SegmentedOption } from "./components/UiSegmented.vue";
export { default as UiFilterChips } from "./components/UiFilterChips.vue";
export type { ChipOption } from "./components/UiFilterChips.vue";
export { default as UiStepper } from "./components/UiStepper.vue";

/* ---------- 更多控件（v2 新增） ---------- */
export { default as UiUpload } from "./components/UiUpload.vue";
export { default as UiSlider } from "./components/UiSlider.vue";
export { default as UiCardSelect } from "./components/UiCardSelect.vue";
export type { CardOption } from "./components/UiCardSelect.vue";
export { default as UiMultiSelect } from "./components/UiMultiSelect.vue";
export type { MultiSelectOption } from "./components/UiMultiSelect.vue";
export { default as UiDatePicker } from "./components/UiDatePicker.vue";

export { default as UiSideNav } from "./components/UiSideNav.vue";
export type { SideNavItem, SideNavGroup, SideNavMode } from "./components/UiSideNav.vue";

/* ---------- 主题与语言（v2 新增） ---------- */
export { default as UiBackToTop } from "./components/UiBackToTop.vue";
/* 两条独立的颜色轴，名字与 data 属性一一对应：
   UiDarkModeToggle → <html data-theme>（明暗）
   UiBrandPicker       → <html data-brand>（主色）
   ⚠️ 不留 `UiThemeToggle` / `UiThemePicker` 别名：两者都带 theme，
      而「主题」页讲的是主色 —— 一个名字同时指向两条轴正是要消除的问题。
      改名记在 CHANGELOG 2.5.0，旧名一次性断掉。 */
export { default as UiDarkModeToggle } from "./components/UiDarkModeToggle.vue";
export { default as UiBrandPicker } from "./components/UiBrandPicker.vue";
export { default as UiLocaleProvider } from "./components/UiLocaleProvider.vue";
export { useTheme, THEME_INIT_SCRIPT, THEME_STORAGE_KEY, THEME_ATTRIBUTE } from "./theme/useTheme";
export type { ThemeMode, ResolvedTheme, UseThemeOptions, UseThemeReturn } from "./theme/useTheme";
export { useThemePreset } from "./theme/useThemePreset";
export type { UseThemePresetOptions, UseThemePresetReturn } from "./theme/useThemePreset";
export {
  THEME_PRESETS,
  DEFAULT_BRAND_ID,
  DEFAULT_BRAND_COLOR_VAR,
  THEME_BRAND_INIT_SCRIPT,
  BRAND_ATTRIBUTE,
  BRAND_STORAGE_KEY,
} from "./theme/presets";
export type { ThemePreset } from "./theme/presets";
export {
  useUiLocale,
  setUiLocale,
  getUiLocale,
  provideUiLocale,
  registerUiLocale,
  getUiMessages,
  uiLocales,
  uiI18n,
} from "./i18n";
export type { UiMessageKey, UiMessages, UiLocaleName, UseUiLocaleReturn } from "./i18n";

/* ---------- Composables ---------- */
export { useScrollLock, lockScroll, unlockScroll, getScrollLockCount } from "./composables/useScrollLock";
export { useDismiss } from "./composables/useDismiss";
export type { UseDismissOptions } from "./composables/useDismiss";
export { useFocusTrap } from "./composables/useFocusTrap";
export type { UseFocusTrapOptions } from "./composables/useFocusTrap";
export { useSticky } from "./composables/useSticky";
export type { UseStickyReturn } from "./composables/useSticky";
export {
  registerIcons,
  hasIcon,
  getIcon,
  getIconMarkup,
  listIcons,
  DEFAULT_VIEW_BOX,
} from "./composables/useIconRegistry";
export type {
  RegisterIconsOptions,
  IconInput,
  RegisteredIcon,
} from "./composables/useIconRegistry";
export type {
  BuiltinIconName,
  BuiltinUiIconName,
  BuiltinBrandIconName,
} from "../icons/data.generated";
/* 已废弃：图标已内置，这两个导出仅为兼容旧代码保留，调用无效果。 */
export { provideIconSprite, useIconSprite } from "./composables/useIconSprite";
export { useToast } from "./composables/useToast";
export type { ToastItem, ToastTone, ToastOptions, UseToastReturn } from "./composables/useToast";
