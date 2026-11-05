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

  /** 输入框 */
  "input.clear": string;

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

  /** 多选下拉 */
  "multiselect.placeholder": string;
  "multiselect.search": string;
  "multiselect.remove": string;
  "multiselect.empty": string;

  /** 侧边导航 */
  "sideNav.expand": string;
  "sideNav.collapse": string;

  /** 主题切换 */
  "theme.label": string;
  "theme.light": string;
  "theme.dark": string;
  "theme.system": string;

  /** 主题色选择 */
  "themePicker.title": string;
  /** 默认槽的显示名（项目自己生成的主色） */
  "themePicker.default": string;
  /** 默认槽的副行说明 */
  "themePicker.defaultLine": string;
  /** 触发器的可访问名称，"{name}" 会被替换成当前预置名 */
  "themePicker.current": string;
}

export type UiMessageKey = keyof UiMessages;
