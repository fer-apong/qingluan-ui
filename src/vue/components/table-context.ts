import type { InjectionKey } from "vue";

/** 行的键。string | number，与列表项 id 同一套习惯。 */
export type TableKey = string | number;

export interface TableSelectContext {
  /** 某一行当前是否被勾选 */
  isChecked: (key: TableKey) => boolean;
  /** 勾选 / 取消某一行 */
  toggle: (key: TableKey) => void;
  /** 全选 / 清空当前已渲染的行（表头勾选框用） */
  toggleAll: () => void;
  /** 已渲染的行是否全部勾选 */
  allSelected: boolean;
  /** 已渲染的行是否勾了一部分（表头半选态） */
  someSelected: boolean;
  /** 行勾选框挂载 / 卸载时登记自己的键 —— 全选与半选只统计已渲染的行 */
  register: (key: TableKey) => void;
  unregister: (key: TableKey) => void;
}

/* UiTable 与 UiTableCheck 之间只有这一件事要传：哪些行被勾了。
   ⚠️ 单独使用 UiTableCheck（不在 UiTable 里）时拿不到上下文，
      它退化为自己管自己的普通勾选框 —— 仍然能用，但没有全选与
      半选，文档写明要包在 UiTable 里。 */
export const TABLE_SELECT_KEY: InjectionKey<TableSelectContext> = Symbol("ui-table-select");
