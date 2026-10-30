import DemoFieldStructure from "./DemoFieldStructure.vue";
import DemoInput from "./DemoInput.vue";
import DemoTextarea from "./DemoTextarea.vue";
import DemoSelect from "./DemoSelect.vue";
import DemoChoice from "./DemoChoice.vue";
import DemoSwitch from "./DemoSwitch.vue";
import DemoSegmented from "./DemoSegmented.vue";
import DemoTabs from "./DemoTabs.vue";
import DemoStepper from "./DemoStepper.vue";
import DemoPagination from "./DemoPagination.vue";
import DemoLanding from "./DemoLanding.vue";
import DemoInstallSteps from "./DemoInstallSteps.vue";
import {
  DemoBreadcrumb, DemoCard, DemoDrawer, DemoEmpty, DemoIcon, DemoList,
  DemoModal, DemoPageHead, DemoPopover, DemoProse, DemoSkeleton, DemoSteps,
  DemoTooltip, DemoToast, DemoVisuallyHidden,
  DemoUpload, DemoSlider, DemoCardSelect, DemoMultiSelect, DemoDatePicker,
  DemoSiteHeader, DemoSiteFooter, DemoSideNav, DemoThemeToggle, DemoThemePicker, DemoLocaleProvider,
  DemoStepTabs, DemoBackToTop, DemoIconButton, DemoIconInterface, DemoIconSizes,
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

export const FORM_DEMOS: Record<string, unknown> = {
  "field-structure": DemoFieldStructure,
  input: DemoInput,
  textarea: DemoTextarea,
  select: DemoSelect,
  choice: DemoChoice,
  switch: DemoSwitch,
  segmented: DemoSegmented,
  tabs: DemoTabs,
  stepper: DemoStepper,
  pagination: DemoPagination,

  /* 首页的「接上之后长这样」：字体 / 图标 / 控件 / 令牌四件事的活验证 */
  landing: DemoLanding,
  "steps-install": DemoInstallSteps,

  /* 其余组件：结构简单或需要触发状态的，统一放在 DemoExtras */
  empty: DemoEmpty,
  skeleton: DemoSkeleton,
  card: DemoCard,
  breadcrumb: DemoBreadcrumb,
  list: DemoList,
  steps: DemoSteps,
  "step-tabs": DemoStepTabs,
  "back-to-top": DemoBackToTop,
  tooltip: DemoTooltip,
  icon: DemoIcon,
  "icon-button": DemoIconButton,
  "icon-interface": DemoIconInterface,
  "icon-sizes": DemoIconSizes,
  "icon-wall": DemoIconWall,
  "brand-wall": DemoBrandWall,
  "registered-icon": DemoRegisteredIcon,
  prose: DemoProse,
  "page-head": DemoPageHead,
  "visually-hidden": DemoVisuallyHidden,
  modal: DemoModal,
  drawer: DemoDrawer,
  popover: DemoPopover,
  toast: DemoToast,

  upload: DemoUpload,
  slider: DemoSlider,
  "card-select": DemoCardSelect,
  "multi-select": DemoMultiSelect,
  "date-picker": DemoDatePicker,
  "site-header": DemoSiteHeader,
  "site-footer": DemoSiteFooter,
  "side-nav": DemoSideNav,
  "theme-toggle": DemoThemeToggle,
  "theme-picker": DemoThemePicker,
  "locale-provider": DemoLocaleProvider,
};
