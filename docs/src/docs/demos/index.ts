import { defineAsyncComponent, defineComponent, h } from "vue";
import DemoButton from "./DemoButton.vue";
import DemoAvatar from "./DemoAvatar.vue";
import DemoCalendar from "./DemoCalendar.vue";
import DemoCommandPalette from "./DemoCommandPalette.vue";
import DemoCollapse from "./DemoCollapse.vue";
import DemoCountBadge from "./DemoCountBadge.vue";
import DemoDataTable from "./DemoDataTable.vue";
import DemoBlockList from "./DemoBlockList.vue";
import DemoBlockDetail from "./DemoBlockDetail.vue";
import DemoBlockShell from "./DemoBlockShell.vue";
import DemoBlockHero from "./DemoBlockHero.vue";
import DemoTable from "./DemoTable.vue";
import DemoTableCss from "./DemoTableCss.vue";
import DemoPageShapes from "./DemoPageShapes.vue";
import DemoSelect from "./DemoSelect.vue";
import DemoSwitch from "./DemoSwitch.vue";
import DemoCheckboxGroup from "./DemoCheckboxGroup.vue";
import DemoRadioGroup from "./DemoRadioGroup.vue";
import DemoSegmented from "./DemoSegmented.vue";
import DemoFilterChips from "./DemoFilterChips.vue";
import DemoStepper from "./DemoStepper.vue";
import DemoUpload from "./DemoUpload.vue";
import DemoSlider from "./DemoSlider.vue";
import DemoCardSelect from "./DemoCardSelect.vue";
import DemoMultiSelect from "./DemoMultiSelect.vue";
import DemoTree from "./DemoTree.vue";
import DemoDescList from "./DemoDescList.vue";
import DemoTimeline from "./DemoTimeline.vue";
import DemoDatePicker from "./DemoDatePicker.vue";
import DemoCarousel from "./DemoCarousel.vue";
import DemoSideNav from "./DemoSideNav.vue";
import DemoSideNavDrawer from "./DemoSideNavDrawer.vue";
import DemoSideNavResponsive from "./DemoSideNavResponsive.vue";
import DemoFieldStructure from "./DemoFieldStructure.vue";
import DemoModal from "./DemoModal.vue";
import DemoDrawer from "./DemoDrawer.vue";
import DemoPopover from "./DemoPopover.vue";
import DemoInput from "./DemoInput.vue";
import DemoInputSlot from "./DemoInputSlot.vue";
import DemoTextarea from "./DemoTextarea.vue";
import DemoChoice from "./DemoChoice.vue";
import DemoTabs from "./DemoTabs.vue";
import DemoToast from "./DemoToast.vue";
import DemoTypesetting from "./DemoTypesetting.vue";
import DemoPagination from "./DemoPagination.vue";
import DemoLanding from "./DemoLanding.vue";
import DemoInstallSteps from "./DemoInstallSteps.vue";
import DemoBadge from "./DemoBadge.vue";
import DemoSeparator from "./DemoSeparator.vue";
import DemoAlert from "./DemoAlert.vue";
import DemoScrollArea from "./DemoScrollArea.vue";
import DemoCountdown from "./DemoCountdown.vue";
import DemoNumberAnimation from "./DemoNumberAnimation.vue";
import DemoBlockForm from "./DemoBlockForm.vue";
import DemoBlockLogin from "./DemoBlockLogin.vue";
import DemoFieldH from "./DemoFieldH.vue";
import {
  DemoBreadcrumb, DemoCard, DemoEmpty, DemoIcon, DemoList,
  DemoPageHead, DemoProse, DemoProseCode, DemoSkeleton, DemoSteps,
  DemoTooltip, DemoVisuallyHidden,
  DemoSiteHeader, DemoSiteFooter, DemoThemeToggle, DemoThemePicker, DemoLocaleProvider,
  DemoStepTabs, DemoStepTabsDynamic, DemoBackToTop, DemoIconButton, DemoIconInterface,
  DemoIconButtonIcons, DemoIconButtonToggle,
  DemoIconWall, DemoBrandWall, DemoRegisteredIcon,
} from "./DemoExtras";

/* ============================================================
   表单页的演示岛
   ─────────────────────────────────────────────────────────
   每个演示由真实组件渲染，页面里只留一个挂载点：

     <div data-demo="input"></div>

   这样做是为了让「演示」和「可复制代码」同源 —— 演示里看到的
   尺寸、状态、交互，就是使用者拿到组件后的样子。此前的做法是
   页面手写一份静态标记、旁边再贴一段代码，两者会悄悄分叉。

   ⚠️ 演示组件只属于文档站，不进发布包。
   ============================================================ */

/* 单形式演示：一个岛只渲染一种外观，与「① 外观」里的一行代码配对。
   用工厂而不是写 8 个 SFC —— 它们只差一个 variant。 */
const inputVariant = (variant: string) =>
  defineComponent({ setup: () => () => h(DemoInput, { variant }) });

const textareaVariant = (variant: string) =>
  defineComponent({ setup: () => () => h(DemoTextarea, { variant }) });

/* 其余表单组件的单形式工厂。它们只差 variant。 */
const variantOf = (comp: any) => (variant: string) =>
  defineComponent({ setup: () => () => h(comp, { variant }) });

const selectVariant = variantOf(DemoSelect);
const switchVariant = variantOf(DemoSwitch);
const checkboxVariant = variantOf(DemoCheckboxGroup);
const radioVariant = variantOf(DemoRadioGroup);
const segmentedVariant = variantOf(DemoSegmented);
const chipsVariant = variantOf(DemoFilterChips);
const stepperVariant = variantOf(DemoStepper);
const uploadVariant = variantOf(DemoUpload);
const sliderVariant = variantOf(DemoSlider);
const cardVariant = variantOf(DemoCardSelect);
const multiVariant = variantOf(DemoMultiSelect);
const dateVariant = variantOf(DemoDatePicker);
const carouselVariant = variantOf(DemoCarousel);

/* 图表演示走异步加载 —— 必须先建组件再交给工厂，不能把
   defineAsyncComponent 写进渲染函数（每次渲染都会造一个新组件）。 */
const DemoChartAsync = defineAsyncComponent(() => import("./DemoChart.vue"));
const chartVariant = (variant: string) =>
  defineComponent({ setup: () => () => h(DemoChartAsync, { variant }) });

/* 弹窗：注册名是 modal-<variant>，variant 由组件自己从 props 读。
   用 map 生成而不是手写 11 行 —— 名字与变体一一对应，漏写会立刻报错。 */
const modalVariants = (_map: Record<string, unknown>) =>
  Object.fromEntries(
    Object.keys(_map).map((variant) => [
      `modal-${variant}`,
      defineComponent({
        setup: () => () => h(DemoModal, { variant: variant as never }),
      }),
    ]),
  );

/* 浮层同理：注册名 popover-<variant>。
   placement 变体要额外传方向，单独注册 12 个太啰嗦 —— 这里给
   「四个方向的 start 档」各一个岛，完整 12 种在组件页用表格说明。 */
const popoverVariants = (_map: Record<string, unknown>) =>
  Object.fromEntries(
    Object.keys(_map).map((variant) => [
      `popover-${variant}`,
      defineComponent({
        setup: () => () => h(DemoPopover, { variant: variant as never }),
      }),
    ]),
  );

/* 抽屉同理：注册名 drawer-<variant> */
const drawerVariants = (_map: Record<string, unknown>) =>
  Object.fromEntries(
    Object.keys(_map).map((variant) => [
      `drawer-${variant}`,
      defineComponent({
        setup: () => () => h(DemoDrawer, { variant: variant as never }),
      }),
    ]),
  );

export const FORM_DEMOS: Record<string, unknown> = {
  "field-structure": DemoFieldStructure, /* 横排形态（容器级预设 .fields--h） */
  "field-h-wrap": defineComponent({ setup: () => () => h(DemoFieldH, { variant: "wrap" }) }),
  "field-h-two": defineComponent({ setup: () => () => h(DemoFieldH, { variant: "two" }) }),
  input: DemoInput,
  "input-sm": inputVariant("sm"),
  "input-md": inputVariant("md"),
  "input-lg": inputVariant("lg"),
  "input-prefix": inputVariant("prefix"),
  "input-suffix": inputVariant("suffix"),
  "input-clearable": inputVariant("clearable"),
  "input-password": inputVariant("password"),
  "input-error": inputVariant("error"),
  "input-disabled": inputVariant("disabled"),
  "input-slot": DemoInputSlot,
  textarea: DemoTextarea,
  "textarea-md": textareaVariant("md"),
  "textarea-rows-2": textareaVariant("rows-2"),
  "textarea-rows-8": textareaVariant("rows-8"),
  "textarea-maxlength": textareaVariant("maxlength"),
  "textarea-count": textareaVariant("count"),
  "textarea-error": textareaVariant("error"),
  "textarea-disabled": textareaVariant("disabled"),
  "textarea-readonly": textareaVariant("readonly"),

  /* ---- 单形式演示（① 外观用） ---- */
  "select-md": selectVariant("md"),
  "select-placeholder": selectVariant("placeholder"),
  "select-required": selectVariant("required"),
  "select-optional": selectVariant("optional"),
  "select-error": selectVariant("error"),
  "select-disabled": selectVariant("disabled"),
  "select-option-disabled": selectVariant("option-disabled"),

  "switch-md": switchVariant("md"),
  "switch-off": switchVariant("off"),
  "switch-sm": switchVariant("sm"),
  "switch-error": switchVariant("error"),
  "switch-disabled-off": switchVariant("disabled-off"),
  "switch-disabled-on": switchVariant("disabled-on"),

  "checkbox-md": checkboxVariant("md"),
  "checkbox-row": checkboxVariant("row"),
  "checkbox-required": checkboxVariant("required"),
  "checkbox-error": checkboxVariant("error"),
  "checkbox-disabled": checkboxVariant("disabled"),
  "checkbox-option-disabled": checkboxVariant("option-disabled"),

  "radio-md": radioVariant("md"),
  "radio-row": radioVariant("row"),
  "radio-required": radioVariant("required"),
  "radio-error": radioVariant("error"),
  "radio-disabled": radioVariant("disabled"),
  "radio-option-disabled": radioVariant("option-disabled"),

  "segmented-md": segmentedVariant("md"),
  "segmented-wide": segmentedVariant("wide"),
  "segmented-option-disabled": segmentedVariant("option-disabled"),
  "segmented-badge": segmentedVariant("badge"),

  "chips-md": chipsVariant("md"),
  "chips-single": chipsVariant("single"),
  "chips-single-cleared": chipsVariant("single-cleared"),
  "chips-required": chipsVariant("required"),
  "chips-error": chipsVariant("error"),
  "chips-disabled": chipsVariant("disabled"),
  "chips-option-disabled": chipsVariant("option-disabled"),

  "stepper-md": stepperVariant("md"),
  "stepper-at-min": stepperVariant("at-min"),
  "stepper-at-max": stepperVariant("at-max"),
  "stepper-sm": stepperVariant("sm"),
  "stepper-lg": stepperVariant("lg"),
  "stepper-step": stepperVariant("step"),
  "stepper-error": stepperVariant("error"),
  "stepper-disabled": stepperVariant("disabled"),

  "upload-md": uploadVariant("md"),
  "upload-sm": uploadVariant("sm"),
  "upload-single": uploadVariant("single"),
  "upload-multiple": uploadVariant("multiple"),
  "upload-error": uploadVariant("error"),
  "upload-disabled": uploadVariant("disabled"),
  "upload-image": uploadVariant("image"),

  "slider-md": sliderVariant("md"),
  "slider-no-ticks": sliderVariant("no-ticks"),
  "slider-range": sliderVariant("range"),
  "slider-error": sliderVariant("error"),
  "slider-disabled": sliderVariant("disabled"),

  "card-select-md": cardVariant("md"),
  "card-select-two-col": cardVariant("two-col"),
  "card-select-required": cardVariant("required"),
  "card-select-error": cardVariant("error"),
  "card-select-option-disabled": cardVariant("option-disabled"),
  "card-select-disabled": cardVariant("disabled"),

  "multi-select-md": multiVariant("md"),
  "multi-select-filled": multiVariant("filled"),
  "multi-select-collapse": multiVariant("collapse"),
  "multi-select-required": multiVariant("required"),
  "multi-select-error": multiVariant("error"),
  "multi-select-disabled": multiVariant("disabled"),
  "multi-select-option-disabled": multiVariant("option-disabled"),

  "date-picker-md": dateVariant("md"),
  "date-picker-limited": dateVariant("limited"),
  "date-picker-required": dateVariant("required"),
  "date-picker-error": dateVariant("error"),
  "date-picker-disabled": dateVariant("disabled"),
  "date-picker-range": dateVariant("range"),
  "date-picker-range-filled": dateVariant("range-filled"),
  "date-picker-range-error": dateVariant("range-error"),

  select: DemoSelect,
  choice: DemoChoice,
  switch: DemoSwitch,
  segmented: DemoSegmented,
  tabs: DemoTabs,
  /* 药丸式与具名插槽各一个岛：一形式一个岛，才能与代码块一一配对 */
  "tabs-pill": defineComponent({ setup: () => () => h(DemoTabs, { variant: "pill" }) }),
  "tabs-slots": defineComponent({ setup: () => () => h(DemoTabs, { variant: "slots" }) }),
  "tabs-disabled": defineComponent({ setup: () => () => h(DemoTabs, { variant: "disabled" }) }),
  "tabs-tab-slot": defineComponent({ setup: () => () => h(DemoTabs, { variant: "tab-slot" }) }),
  stepper: DemoStepper,
  pagination: DemoPagination,
  /* 分页的三个形态：少量页 / 中间页 / 末页 */
  "pagination-few": defineComponent({
    setup: () => () => h(DemoPagination, { variant: "few" }),
  }),
  "pagination-middle": defineComponent({
    setup: () => () => h(DemoPagination, { variant: "middle" }),
  }),
  "pagination-last": defineComponent({
    setup: () => () => h(DemoPagination, { variant: "last" }),
  }),
  "pagination-size": defineComponent({
    setup: () => () => h(DemoPagination, { variant: "size" }),
  }),
  "pagination-jump": defineComponent({
    setup: () => () => h(DemoPagination, { variant: "jump" }),
  }),

  /* 首页的「接上之后长这样」：字体 / 图标 / 控件 / 令牌四件事的活验证 */
  landing: DemoLanding,
  "steps-install": DemoInstallSteps,

  /* 其余组件：结构简单或需要触发状态的，统一放在 DemoExtras */
  empty: DemoEmpty,
  /* 两种语义 + 三条插槽各一个岛：一个岛只演示一件事，代码块才对得上 */
  "empty-filter": defineComponent({ setup: () => () => h(DemoEmpty, { variant: "filter" }) }),
  "empty-icon": defineComponent({ setup: () => () => h(DemoEmpty, { variant: "icon" }) }),
  "empty-title": defineComponent({ setup: () => () => h(DemoEmpty, { variant: "title" }) }),
  "empty-desc": defineComponent({ setup: () => () => h(DemoEmpty, { variant: "desc" }) }),
  "empty-actions": defineComponent({ setup: () => () => h(DemoEmpty, { variant: "actions" }) }),
  skeleton: DemoSkeleton,
  /* 四种预设 + 单块各一个岛：一种形状一段代码 */
  "skeleton-list": defineComponent({ setup: () => () => h(DemoSkeleton, { variant: "list" }) }),
  "skeleton-table": defineComponent({ setup: () => () => h(DemoSkeleton, { variant: "table" }) }),
  "skeleton-paragraph": defineComponent({
    setup: () => () => h(DemoSkeleton, { variant: "paragraph" }),
  }),
  "skeleton-block": defineComponent({ setup: () => () => h(DemoSkeleton, { variant: "block" }) }),
  /* 应用演示：骨架嵌进 UiCard / 三态切换 */
  "skeleton-in-card": defineComponent({
    setup: () => () => h(DemoSkeleton, { variant: "in-card" }),
  }),
  "skeleton-states": defineComponent({
    setup: () => () => h(DemoSkeleton, { variant: "states" }),
  }),
  /* ① 外观拆成两个岛：「一个变体只演示一件事」 */
  "card-basic": defineComponent({ setup: () => () => h(DemoCard, { variant: "basic" }) }),
  /* 结构化头部：description 副题 + actions 动作区（admin 加深批次） */
  "card-head": defineComponent({ setup: () => () => h(DemoCard, { variant: "head" }) }),
  "card-interactive": defineComponent({
    setup: () => () => h(DemoCard, { variant: "interactive" }),
  }),
  /* 卡片的三个插槽各一个岛：媒体区 / 标题行 / 底栏 */
  "card-media": defineComponent({ setup: () => () => h(DemoCard, { variant: "media" }) }),
  "card-title": defineComponent({ setup: () => () => h(DemoCard, { variant: "title" }) }),
  "card-footer": defineComponent({ setup: () => () => h(DemoCard, { variant: "footer" }) }),
  "card-footer-note": defineComponent({
    setup: () => () => h(DemoCard, { variant: "footer-note" }),
  }),
  /* 默认插槽放结构（列表）/ padded=false 自己控制留白 */
  "card-rich": defineComponent({ setup: () => () => h(DemoCard, { variant: "rich" }) }),
  "card-flush": defineComponent({ setup: () => () => h(DemoCard, { variant: "flush" }) }),
  breadcrumb: DemoBreadcrumb,
  /* 中间层没有地址：是分组节点，不该画成当前页 */
  "breadcrumb-group": defineComponent({
    setup: () => () => h(DemoBreadcrumb, { variant: "group" }),
  }),
  /* 折叠后的结果：首项 + … + 末两项（组件不做折叠，靠裁 items） */
  "breadcrumb-folded": defineComponent({
    setup: () => () => h(DemoBreadcrumb, { variant: "folded" }),
  }),
  list: DemoList,
  /* 整列都是按钮：点了在下方回显 */
  "list-buttons": defineComponent({
    setup: () => () => h(DemoList, { variant: "buttons" }),
  }),
  /* 五个字段齐全：图标 + 标题/说明 + 右侧元信息 + 链接 */
  "list-rich": defineComponent({
    setup: () => () => h(DemoList, { variant: "rich" }),
  }),
  /* 无分隔线、不可点：纯展示 */
  "list-plain": defineComponent({
    setup: () => () => h(DemoList, { variant: "plain" }),
  }),
  steps: DemoSteps,
  /* 停在第 1 步：没有已完成项 */
  "steps-start": defineComponent({
    setup: () => () => h(DemoSteps, { variant: "start" }),
  }),
  /* 停在最后一步：全部完成 */
  "steps-end": defineComponent({
    setup: () => () => h(DemoSteps, { variant: "end" }),
  }),
  /* 九步：步数多时横向滚动 */
  "steps-many": defineComponent({
    setup: () => () => h(DemoSteps, { variant: "many" }),
  }),
  "step-tabs": DemoStepTabs,
  /* 五步：折行后整组连接线关掉 */
  "step-tabs-five": defineComponent({
    setup: () => () => h(DemoStepTabs, { variant: "five" }),
  }),
  /* start=0：序号从 0 开始 */
  "step-tabs-zero": defineComponent({
    setup: () => () => h(DemoStepTabs, { variant: "zero" }),
  }),
  /* 步骤与每步内容都来自（模拟的）接口，插槽名动态生成 */
  "step-tabs-dynamic": DemoStepTabsDynamic,
  "back-to-top": DemoBackToTop,
  /* 真实阈值：跟着页面滚动显隐 */
  "back-to-top-live": defineComponent({
    setup: () => () => h(DemoBackToTop, { variant: "live" }),
  }),
  tooltip: DemoTooltip,
  /* 文字提示的四个首选方向 */
  "tooltip-placement": defineComponent({
    setup: () => () => h(DemoTooltip, { variant: "placement" }),
  }),
  /* 文字提示的 #content 插槽：提示文字里带按键 */
  "tooltip-content": defineComponent({ setup: () => () => h(DemoTooltip, { variant: "content" }) }),
  icon: DemoIcon,
  "icon-button": DemoIconButton,
  /* 切换型（aria-pressed）与三种图标来源 */
  "icon-button-toggle": DemoIconButtonToggle,
  "icon-button-icons": DemoIconButtonIcons,
  "icon-interface": DemoIconInterface,
  "icon-wall": DemoIconWall,
  "brand-wall": DemoBrandWall,
  "registered-icon": DemoRegisteredIcon,
  prose: DemoProse,
  "prose-highlight-on": defineComponent({ setup: () => () => h(DemoProseCode, { variant: "on" }) }),
  "prose-highlight-off": defineComponent({ setup: () => () => h(DemoProseCode, { variant: "off" }) }),
  /* 排版页的九个演示，与页面上的代码块一一对应。
     ⚠️ 逐个写出来而不是 Object.fromEntries —— check-component-pages
        从源码里抓注册名，动态生成的键它看不见（会报「没有注册」）。 */
  "typesetting-measure": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "measure" }) }),
  "typesetting-full": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "full" }) }),
  "typesetting-headings": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "headings" }) }),
  "typesetting-inline": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "inline" }) }),
  "typesetting-lists": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "lists" }) }),
  "typesetting-quote": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "quote" }) }),
  "typesetting-code": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "code" }) }),
  "typesetting-table": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "table" }) }),
  "typesetting-image": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "image" }) }),
  "typesetting-figure": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "figure" }) }),
  "typesetting-notes": defineComponent({ setup: () => () => h(DemoTypesetting, { variant: "notes" }) }),
  "page-head": DemoPageHead,
  /* 内页与「已在容器里」两种形态 */
  "page-head-compact": defineComponent({
    setup: () => () => h(DemoPageHead, { variant: "compact" }),
  }),
  "page-head-fluid": defineComponent({
    setup: () => () => h(DemoPageHead, { variant: "fluid" }),
  }),
  /* 两个插槽：标题里加图标徽章 / 导语里加链接 */
  "page-head-title-slot": defineComponent({
    setup: () => () => h(DemoPageHead, { variant: "title-slot" }),
  }),
  "page-head-lead-slot": defineComponent({
    setup: () => () => h(DemoPageHead, { variant: "lead-slot" }),
  }),
  /* 叠在背景图上：.hero + .img-frame--scrim + UiPageHead fluid */
  "page-head-hero": defineComponent({
    setup: () => () => h(DemoPageHead, { variant: "hero" }),
  }),
  "visually-hidden": DemoVisuallyHidden,
  /* 重复的相同链接各自补区分信息 —— aria-label 做不到的那个用例 */
  "visually-hidden-repeat": defineComponent({
    setup: () => () => h(DemoVisuallyHidden, { variant: "repeat" }),
  }),
  /* 弹窗按形式拆开：一形式一个岛，才能与「① 外观」的代码块一一配对。
     注册名 = modal-<variant>。 */
  ...modalVariants({
    confirm: DemoModal,
    form: DemoModal,
    loading: DemoModal,
    long: DemoModal,
    "size-sm": DemoModal,
    "size-md": DemoModal,
    "size-lg": DemoModal,
    "size-full": DemoModal,
    nested: DemoModal,
    "title-slot": DemoModal,
    "footer-slot": DemoModal,
    keyboard: DemoModal,
  }),
  /* 命令面板：两个变体直接字面量注册（数量少，不值得进工厂；
     工厂拼名是 `<camelCase前缀>-<键>`，kebab 注册名对不上） */
  "command-palette-nav": defineComponent({
    setup: () => () => h(DemoCommandPalette, { variant: "nav" }),
  }),
  "command-palette-actions": defineComponent({
    setup: () => () => h(DemoCommandPalette, { variant: "actions" }),
  }),
  ...drawerVariants({
    form: DemoDrawer,
    "title-slot": DemoDrawer,
    "footer-slot": DemoDrawer,
  }),
  ...popoverVariants({
    menu: DemoPopover,
    icons: DemoPopover,
    placement: DemoPopover,
    "trigger-div": DemoPopover,
    "trigger-link": DemoPopover,
    "danger": DemoPopover,
    "item-slot": DemoPopover,
    panel: DemoPopover,
  }),
  toast: DemoToast,
  "toast-clear": defineComponent({ setup: () => () => h(DemoToast, { variant: "clear" }) }),
  "toast-pause": defineComponent({ setup: () => () => h(DemoToast, { variant: "pause" }) }),
  /* 推送参数的三种组合：说明 / 常驻 / 缩短停留 */
  "toast-options": defineComponent({
    setup: () => () => h(DemoToast, { variant: "options" }),
  }),

  "site-header": DemoSiteHeader,
  /* 页头的三种形态：单行 / 两行 / 三层 */
  "site-header-two": defineComponent({
    setup: () => () => h(DemoSiteHeader, { variant: "two" }),
  }),
  "site-header-three": defineComponent({
    setup: () => () => h(DemoSiteHeader, { variant: "three" }),
  }),
  /* #logo 插槽：整张 logo 图片（图形 + 名称做在一起） */
  "site-header-logo-slot": defineComponent({
    setup: () => () => h(DemoSiteHeader, { variant: "logo-slot" }),
  }),
  "site-footer": DemoSiteFooter,
  /* 页脚的后台式形态与图片 logo 形态 */
  "site-footer-compact": defineComponent({
    setup: () => () => h(DemoSiteFooter, { variant: "compact" }),
  }),
  "site-footer-logo": defineComponent({
    setup: () => () => h(DemoSiteFooter, { variant: "logo" }),
  }),
  /* #brand 插槽（地址电话这类非链接信息）与默认插槽（替换整个链接栏） */
  "site-footer-brand-slot": defineComponent({
    setup: () => () => h(DemoSiteFooter, { variant: "brand-slot" }),
  }),
  "site-footer-custom-cols": defineComponent({
    setup: () => () => h(DemoSiteFooter, { variant: "custom-cols" }),
  }),
  "side-nav": DemoSideNav,
  "side-nav-mini": defineComponent({
    setup: () => () => h(DemoSideNav, { variant: "mini" }),
  }),
  "side-nav-hidden": defineComponent({
    setup: () => () => h(DemoSideNav, { variant: "hidden" }),
  }),
  "side-nav-brand-slot": defineComponent({
    setup: () => () => h(DemoSideNav, { variant: "brand-slot" }),
  }),
  "side-nav-brand-text": defineComponent({
    setup: () => () => h(DemoSideNav, { variant: "brand-text" }),
  }),
  "side-nav-brand-compact": defineComponent({
    setup: () => () => h(DemoSideNav, { variant: "brand-compact" }),
  }),
  "side-nav-foot-slot": defineComponent({
    setup: () => () => h(DemoSideNav, { variant: "foot" }),
  }),
  "side-nav-drawer": DemoSideNavDrawer,
  "side-nav-responsive": DemoSideNavResponsive,
  "side-nav-states": defineComponent({
    setup: () => () => h(DemoSideNav, { variant: "states" }),
  }),
  "dark-mode-toggle": DemoThemeToggle,
  "brand-picker": DemoThemePicker,
  "locale-provider": DemoLocaleProvider,
  /* 注册第三门语言：看「缺键回退中文」 */
  /* 自己的组件用 t() 读内置文案 */
  "locale-provider-t-fn": defineComponent({
    setup: () => () => h(DemoLocaleProvider, { variant: "t-fn" }),
  }),
  "locale-provider-custom": defineComponent({
    setup: () => () => h(DemoLocaleProvider, { variant: "custom" }),
  }),
  /* 带文字的按钮。五个变体对应组件页五段代码。 */
  "button-tone": defineComponent({ setup: () => () => h(DemoButton, { variant: "tone" }) }),
  "button-size": defineComponent({ setup: () => () => h(DemoButton, { variant: "size" }) }),
  "button-icon": defineComponent({ setup: () => () => h(DemoButton, { variant: "icon" }) }),
  "button-state": defineComponent({ setup: () => () => h(DemoButton, { variant: "state" }) }),
  "button-layout": defineComponent({ setup: () => () => h(DemoButton, { variant: "layout" }) }),
  "button-event": defineComponent({ setup: () => () => h(DemoButton, { variant: "event" }) }),
  /* 头像：四档尺寸 / 形状 / 三种回退 / 菜单 / 表格行内 */
  "avatar-size": defineComponent({ setup: () => () => h(DemoAvatar, { variant: "size" }) }),
  "avatar-shape": defineComponent({ setup: () => () => h(DemoAvatar, { variant: "shape" }) }),
  "avatar-fallback": defineComponent({ setup: () => () => h(DemoAvatar, { variant: "fallback" }) }),
  "avatar-menu": defineComponent({ setup: () => () => h(DemoAvatar, { variant: "menu" }) }),
  "avatar-table": defineComponent({ setup: () => () => h(DemoAvatar, { variant: "table" }) }),
  /* 日历：基础 / 周历 / 农历开关 / 禁用 / 起始日 / 三个菜谱 */
  "calendar-basic": defineComponent({ setup: () => () => h(DemoCalendar, { variant: "basic" }) }),
  "calendar-week": defineComponent({ setup: () => () => h(DemoCalendar, { variant: "week" }) }),
  "calendar-holiday": defineComponent({
    setup: () => () => h(DemoCalendar, { variant: "holiday" }),
  }),
  "calendar-picker": defineComponent({
    setup: () => () => h(DemoCalendar, { variant: "picker" }),
  }),
  "calendar-lunar-off": defineComponent({
    setup: () => () => h(DemoCalendar, { variant: "lunar-off" }),
  }),
  "calendar-disabled": defineComponent({
    setup: () => () => h(DemoCalendar, { variant: "disabled" }),
  }),
  "calendar-week-start": defineComponent({
    setup: () => () => h(DemoCalendar, { variant: "week-start" }),
  }),
  "calendar-scene-schedule": defineComponent({
    setup: () => () => h(DemoCalendar, { variant: "scene-schedule" }),
  }),
  "calendar-scene-booking": defineComponent({
    setup: () => () => h(DemoCalendar, { variant: "scene-booking" }),
  }),
  "calendar-scene-heatmap": defineComponent({
    setup: () => () => h(DemoCalendar, { variant: "scene-heatmap" }),
  }),
  /* 折叠面板：基础 / 摘要 / 手风琴 / 标题层级 / 禁用 / 受控 */
  "collapse-basic": defineComponent({ setup: () => () => h(DemoCollapse, { variant: "basic" }) }),
  "collapse-extra": defineComponent({ setup: () => () => h(DemoCollapse, { variant: "extra" }) }),
  "collapse-accordion": defineComponent({ setup: () => () => h(DemoCollapse, { variant: "accordion" }) }),
  "collapse-icon": defineComponent({ setup: () => () => h(DemoCollapse, { variant: "icon" }) }),
  "collapse-heading": defineComponent({ setup: () => () => h(DemoCollapse, { variant: "heading" }) }),
  "collapse-disabled": defineComponent({ setup: () => () => h(DemoCollapse, { variant: "disabled" }) }),
  "collapse-controlled": defineComponent({ setup: () => () => h(DemoCollapse, { variant: "controlled" }) }),
  /* 表格：caption 隐藏 / 可见 / 卡片模式 / 合计行 */
  "table-basic": defineComponent({ setup: () => () => h(DemoTable, { variant: "basic" }) }),
  "table-caption-visible": defineComponent({
    setup: () => () => h(DemoTable, { variant: "caption-visible" }),
  }),
  "table-cards": defineComponent({ setup: () => () => h(DemoTable, { variant: "cards" }) }),
  "table-foot": defineComponent({ setup: () => () => h(DemoTable, { variant: "foot" }) }),
  "table-select": defineComponent({ setup: () => () => h(DemoTable, { variant: "select" }) }),
  "table-framed": defineComponent({ setup: () => () => h(DemoTable, { variant: "framed" }) }),
  "data-table-fixed": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "fixed" }) }),
  "data-table-basic": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "basic" }) }),
  "data-table-framed": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "framed" }) }),
  "data-table-sort": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "sort" }) }),
  "data-table-select": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "select" }) }),
  "data-table-cards": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "cards" }) }),
  "data-table-uncontrolled": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "uncontrolled" }) }),
  "data-table-select-cards": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "select-cards" }) }),
  /* admin 形态：UiBadge 状态列 + 操作列约定（列宽 + 右对齐 + 行内菜单） */
  "data-table-actions": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "actions" }) }),
  /* 插槽：#toolbar 真过滤且空态常驻；#toolbar + #bulk 完整列表页形态 */
  "data-table-toolbar": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "toolbar" }) }),
  "data-table-list-page": defineComponent({ setup: () => () => h(DemoDataTable, { variant: "list-page" }) }),
  /* 手写版：只用 .tablewrap + .table 两个类，不挂组件 */
  "table-css-plain": defineComponent({
    setup: () => () => h(DemoTableCss, { variant: "plain" }),
  }),
  "table-css-cards": defineComponent({
    setup: () => () => h(DemoTableCss, { variant: "cards" }),
  }),
  /* 页面形态：四个「排列方式」，不是新组件。
     每个形态对应 pages.html 里一段可复制骨架。 */
  "shape-list": defineComponent({
    setup: () => () => h(DemoPageShapes, { variant: "list" }),
  }),
  "shape-detail": defineComponent({
    setup: () => () => h(DemoPageShapes, { variant: "detail" }),
  }),
  "shape-form": defineComponent({
    setup: () => () => h(DemoPageShapes, { variant: "form" }),
  }),
  "shape-setting": defineComponent({
    setup: () => () => h(DemoPageShapes, { variant: "setting" }),
  }),
  /* 倒计时：四个场景 + 一个插槽排版。每个都带开始 / 结束状态与重播入口 ——
     读者打开页面看到的不是 00:00:00。 */
  "countdown-payment": defineComponent({
    setup: () => () => h(DemoCountdown, { variant: "payment" }),
  }),
  "countdown-resend": defineComponent({
    setup: () => () => h(DemoCountdown, { variant: "resend" }),
  }),
  "countdown-event": defineComponent({
    setup: () => () => h(DemoCountdown, { variant: "event" }),
  }),
  "countdown-slot": defineComponent({
    setup: () => () => h(DemoCountdown, { variant: "slot" }),
  }),
  /* 数值动画：KPI / 百分比 / 金额格式 / 静态 / 目标值变化 */
  "number-animation-kpi": defineComponent({
    setup: () => () => h(DemoNumberAnimation, { variant: "kpi" }),
  }),
  "number-animation-percent": defineComponent({
    setup: () => () => h(DemoNumberAnimation, { variant: "percent" }),
  }),
  "number-animation-currency": defineComponent({
    setup: () => () => h(DemoNumberAnimation, { variant: "currency" }),
  }),
  "number-animation-static": defineComponent({
    setup: () => () => h(DemoNumberAnimation, { variant: "static" }),
  }),
  "number-animation-change": defineComponent({
    setup: () => () => h(DemoNumberAnimation, { variant: "change" }),
  }),
  /* 树形结构：三个真实场景（权限 / 组织 / 分类）+ 单选 + 禁用 */
  "tree-permission": defineComponent({
    setup: () => () => h(DemoTree, { variant: "permission" }),
  }),
  "tree-org": defineComponent({
    setup: () => () => h(DemoTree, { variant: "org" }),
  }),
  "tree-category": defineComponent({
    setup: () => () => h(DemoTree, { variant: "category" }),
  }),
  "tree-select": defineComponent({
    setup: () => () => h(DemoTree, { variant: "select" }),
  }),
  "tree-disabled": defineComponent({
    setup: () => () => h(DemoTree, { variant: "disabled" }),
  }),
  /* ④ 段：默认渲染 / 三个状态独立 / 插槽作用域 / 对外方法 */
  "tree-default": defineComponent({
    setup: () => () => h(DemoTree, { variant: "default" }),
  }),
  "tree-state": defineComponent({
    setup: () => () => h(DemoTree, { variant: "state" }),
  }),
  "tree-slot": defineComponent({
    setup: () => () => h(DemoTree, { variant: "slot" }),
  }),
  "tree-methods": defineComponent({
    setup: () => () => h(DemoTree, { variant: "methods" }),
  }),
  /* 描述列表：订单详情 / 自定义取值 / 插槽版多值 / 强制堆叠 / 空值 */
  "desc-order": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "order" }),
  }),
  "desc-custom": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "custom" }),
  }),
  "desc-slot": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "slot" }),
  }),
  "desc-stacked": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "stacked" }),
  }),
  "desc-empty": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "empty" }),
  }),
  "desc-empty-text": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "empty-text" }),
  }),
  /* 进度条：档位与语义色 / 不确定态 / 按步数 / 带可见读数 */
  "progress-tone": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "progress-tone" }),
  }),
  "progress-indeterminate": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "progress-indeterminate" }),
  }),
  "progress-steps": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "progress-steps" }),
  }),
  "progress-label": defineComponent({
    setup: () => () => h(DemoDescList, { variant: "progress-label" }),
  }),
  /* 时间线 / 灯箱 / 步骤条纵向 */
  "timeline-audit": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "audit" }),
  }),
  "timeline-history": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "history" }),
  }),
  "timeline-images": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "images" }),
  }),
  "timeline-fields": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "fields" }),
  }),
  "timeline-horizontal": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "horizontal" }),
  }),
  "timeline-pending": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "pending" }),
  }),
  "timeline-icons": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "icons" }),
  }),
  "timeline-preview-off": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "preview-off" }),
  }),
  "lightbox-gallery": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "lightbox" }),
  }),
  "lightbox-single": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "lightbox-single" }),
  }),
  "lightbox-close": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "lightbox-close" }),
  }),
  "lightbox-decorative": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "lightbox-decorative" }),
  }),
  "steps-vertical": defineComponent({
    setup: () => () => h(DemoTimeline, { variant: "steps-vertical" }),
  }),

  /* 轮播图。七个形式结构差别大（大图 / 卡片列表 / 视频 / 纵向 /
     缩略图条），共用一个 SFC，由 variant 决定渲染哪一个。 */
  "carousel-hero": carouselVariant("hero"),
  "carousel-people": carouselVariant("people"),
  "carousel-card": carouselVariant("card"),
  "carousel-video": carouselVariant("video"),
  "carousel-vertical": carouselVariant("vertical"),
  "carousel-autoplay": carouselVariant("autoplay"),
  "carousel-thumbs": carouselVariant("thumbs"),
  "carousel-tone": carouselVariant("tone"),

  /* 图表。⚠️ 整个演示组件走异步加载：echarts 约 172 KB gzip，
     静态引入会让 17 个页面全部下载（构建不报错，只是全站变慢）。
     动态 import 让 Vite 切出独立 chunk，只有打开 charts.html 才取。
     ⚠️ 必须**先**定义异步组件再进工厂 —— 在 render 里调
        defineAsyncComponent 会每次重渲染都造一个新组件，图表会被
        反复销毁重建，而且每次都重新下载。 */
  "chart-bar": chartVariant("bar"),
  "chart-line": chartVariant("line"),
  "chart-card": chartVariant("card"),

  /* 区块（装配层参考实现）。⚠️ 不带 variant —— 这个文件会被原样复制进
     使用方项目，变体脚手架属于噪音。注册名即区块名，与 docs/block-*.html
     一一对应；代码同源由 scripts/check-blocks.mjs 强制比对。 */
  "block-form": DemoBlockForm,
  "block-login": DemoBlockLogin,
  "block-list": DemoBlockList,
  "block-detail": DemoBlockDetail,
  "block-shell": DemoBlockShell,
  "block-hero": DemoBlockHero,

  /* ---------- 徽章 / 分割线 / 行内提示 / 滚动区（admin 加深批次） ----------
     键名逐个字面写出：check-component-pages 用正则从本文件抓名字，
     动态生成的键它看不见。 */
  "badge-neutral": defineComponent({ setup: () => () => h(DemoBadge, { variant: "neutral" }) }),
  "badge-brand": defineComponent({ setup: () => () => h(DemoBadge, { variant: "brand" }) }),
  "badge-success": defineComponent({ setup: () => () => h(DemoBadge, { variant: "success" }) }),
  "badge-warning": defineComponent({ setup: () => () => h(DemoBadge, { variant: "warning" }) }),
  "badge-error": defineComponent({ setup: () => () => h(DemoBadge, { variant: "error" }) }),
  "badge-info": defineComponent({ setup: () => () => h(DemoBadge, { variant: "info" }) }),

  /* 计数角标：警报红 / 安静中性 / 上限截断 / 纯点 */
  "count-badge-basic": defineComponent({ setup: () => () => h(DemoCountBadge, { variant: "basic" }) }),
  "count-badge-neutral": defineComponent({ setup: () => () => h(DemoCountBadge, { variant: "neutral" }) }),
  "count-badge-max": defineComponent({ setup: () => () => h(DemoCountBadge, { variant: "max" }) }),
  "count-badge-dot": defineComponent({ setup: () => () => h(DemoCountBadge, { variant: "dot" }) }),

  "separator-horizontal": defineComponent({
    setup: () => () => h(DemoSeparator, { variant: "horizontal" }),
  }),
  "separator-vertical": defineComponent({
    setup: () => () => h(DemoSeparator, { variant: "vertical" }),
  }),

  "alert-info": defineComponent({ setup: () => () => h(DemoAlert, { variant: "info" }) }),
  "alert-success": defineComponent({ setup: () => () => h(DemoAlert, { variant: "success" }) }),
  "alert-warning": defineComponent({ setup: () => () => h(DemoAlert, { variant: "warning" }) }),
  "alert-error": defineComponent({ setup: () => () => h(DemoAlert, { variant: "error" }) }),
  "alert-actions": defineComponent({ setup: () => () => h(DemoAlert, { variant: "actions" }) }),

  "scroll-area-region": defineComponent({
    setup: () => () => h(DemoScrollArea, { variant: "region" }),
  }),
  "scroll-area-plain": defineComponent({
    setup: () => () => h(DemoScrollArea, { variant: "plain" }),
  }),
  /* 基础用法主例：父容器限定（壳定高 + flex 剩余） */
  "scroll-area-shell": defineComponent({
    setup: () => () => h(DemoScrollArea, { variant: "shell" }),
  }),
};
