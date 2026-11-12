import type { InjectionKey } from "vue";

/** 展开项的名字。string | number，与列表项 id 同一套习惯。 */
export type CollapseName = string | number;

export interface CollapseContext {
  /** 某一项当前是否展开 */
  isOpen: (name: CollapseName) => boolean;
  /** 点了某一项的标题 */
  toggle: (name: CollapseName) => void;
  /** 是否手风琴模式（同时只开一项） */
  accordion: boolean;
}

/* UiCollapse 与 UiCollapseItem 之间只有这三件事要传。
   ⚠️ 不用 provide/inject 的默认值兜底「单独使用 UiCollapseItem」——
      那种用法下 accordion 与受控都失效，是静默降级。inject 拿不到时
      UiCollapseItem 自己维护内部状态（仍然能用），但文档写明要包在
      UiCollapse 里。 */
export const COLLAPSE_KEY: InjectionKey<CollapseContext> = Symbol("ui-collapse");
