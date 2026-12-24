/**
 * 组件内置文案的键。
 *
 * 这里只收「组件自己会说出来」的文字：aria-label、默认标题、
 * 占位提示。业务文案（字段名、选项名、错误信息）永远由使用方传入，
 * 不进语言包 —— 否则语言包会变成第二份业务数据。
 */
export interface UiMessages {
  /** 分页 */
  "pagination.nav": string;
  "pagination.prev": string;
  "pagination.next": string;
  "pagination.page": string; // "{page}" 会被替换成页码
  "pagination.perPage": string;
  "pagination.perPageOption": string; // "{n}" 会被替换成条数
  "pagination.jumpTo": string;

  /** 灯箱 */
  "lightbox.actual": string;
  "lightbox.fit": string;
  "lightbox.prev": string;
  "lightbox.next": string;
  "lightbox.view": string;
  "lightbox.gallery": string;
  "timeline.pending": string;

  /** 输入框 */
  "input.clear": string;
  "input.showPassword": string;
  "input.hidePassword": string;

  /** 表格行选择 */
  "table.selectAll": string;
  "table.selectRow": string;

  /** 数据表 */
  "table.empty": string;

  /** 数字步进器 */
  "stepper.decrease": string;
  "stepper.increase": string;
  "stepper.value": string;

  /** 字段 */
  "field.optional": string;

  /** 标签页 / 分段控件 / 通用 */
  "tabs.label": string;
  "segmented.label": string;
  "stepTabs.label": string;
  /** 步骤条的状态文案（仅读屏可见） */
  "steps.done": string;
  "steps.current": string;
  "steps.pending": string;
  "backToTop.label": string;

  /** 文件上传 */
  "upload.pick": string;
  "upload.drop": string;
  "upload.remove": string;
  "upload.retry": string;
  "upload.progress": string; // "{percent}" 会被替换
  "upload.failed": string;

  /** 日期选择 */
  "date.placeholder": string;
  "date.prevMonth": string;
  "date.nextMonth": string;
  "date.today": string;
  "date.clear": string;
  "date.weekdays": string; // 逗号分隔，从周一开始
  "date.rangePlaceholder": string;
  "date.rangePickEnd": string;
  "date.rangePickStart": string;
  "date.rangeDays": string; // 含 {n}
  "date.pickMonth": string;
  "date.prevYear": string;
  "date.nextYear": string;
  "date.months": string; // 逗号分隔，一到十二月

  "calendar.prevWeek": string;
  "calendar.nextWeek": string;
  "calendar.lunar": string; // 选中日期下方信息条的前缀，如「农历」
  /** 月历标题，"{year}" 与 "{month}" 会被替换 */
  "calendar.monthTitle": string;
  /** 周历标题里的单日，"{month}" 与 "{day}" 会被替换 */
  "calendar.dayShort": string;
  /** 月历标题按钮的可访问名称 */
  "calendar.pickMonth": string;
  /** 节假日的读屏后缀 */
  "calendar.holiday": string;

  /** 倒计时 */
  "countdown.day": string; // "{n}" 会被替换成天数
  "countdown.finished": string; // 走到 0 时的读屏播报

  /** 多选下拉 */
  "multiselect.placeholder": string;
  "multiselect.search": string;
  "multiselect.remove": string;
  "multiselect.empty": string;

  /** 侧边导航 */
  "sideNav.expand": string;
  "sideNav.collapse": string;
  "sideNav.closeNav": string;

  /** 明暗模式（UiDarkModeToggle，写 data-theme） */
  "darkMode.label": string;
  "darkMode.light": string;
  "darkMode.dark": string;
  "darkMode.system": string;

  /** 主色选择（UiBrandPicker，写 data-brand） */
  "brandPicker.title": string;
  /** 默认槽的显示名（项目自己生成的主色） */
  "brandPicker.default": string;
  /** 默认槽的副行说明 */
  "brandPicker.defaultLine": string;
  /** 触发器的可访问名称，"{name}" 会被替换成当前预置名 */
  "brandPicker.current": string;

  /** 轮播图（UiCarousel） */
  "carousel.label": string;
  "carousel.prev": string;
  "carousel.next": string;
  /** 单张的序号播报，"{current}" 与 "{total}" 会被替换 */
  "carousel.slide": string;
  /** 指示点这一组的名称 */
  "carousel.dots": string;

  /** 命令面板（UiCommandPalette） */
  "commandPalette.label": string;
  "commandPalette.placeholder": string;
  "commandPalette.empty": string;
}

export type UiMessageKey = keyof UiMessages;
