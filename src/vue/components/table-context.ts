import { computed, reactive, ref, watch } from "vue";
import type { InjectionKey } from "vue";

/** 行的键。string | number，与列表项 id 同一套习惯。 */
export type TableKey = string | number;

export interface DataTableColumn {
  /** 列的字段名（取值的键，也是单元格插槽名 `cell-<key>`） */
  key: string;
  /** 列头文字，同时是卡片模式里的 data-label */
  label: string;
  /** 本列内容的水平对齐 */
  align?: "left" | "center" | "right";
  /** 表头是否可以点击排序（客户端排序） */
  sortable?: boolean;
  /**
   * 列宽提示（CSS width 值，如 "96px"、"8em"）。auto 布局下表格把它当
   * 首选宽 —— 内容更宽时仍会被撑开，要硬锁用短标签。
   */
  width?: string;
  /**
   * 固定列：横向滚动时钉在可视边缘。fixed 列**必须**配 width——
   * sticky 偏移量依赖显式宽度，缺 width 时 dev 模式 warn。
   */
  fixed?: "left" | "right";
  /**
   * 窄容器（< 700px）下固定列是否保持钉住。默认 "wide"——窄容器
   * 跟随滚动（参考站 shadcn-admin 的 pad 形态：只钉身份列，其余
   * 让位给内容）；"always" 则任何容器宽度下都钉（勾选列、身份列
   * 这类行锚用）。仅对 fixed 列有意义。
   */
  pin?: "always" | "wide";
}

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

/* UiTable / UiDataTable 与 UiTableCheck 之间只传「哪些行被勾了」这一件事。
   ⚠️ 单独使用 UiTableCheck（不在表格里）时拿不到上下文，
      它退化为自己管自己的普通勾选框 —— 仍然能用，但没有全选与
      半选，文档写明要包在表格里。 */
export const TABLE_SELECT_KEY: InjectionKey<TableSelectContext> = Symbol("ui-table-select");

/**
 * 行选择的状态机，UiTable 与 UiDataTable 共用。
 *
 * 受控判据照 UiCollapse：`getSelected()` 返回 undefined 才是非受控，
 * 返回数组（哪怕是空数组）都是受控 —— 「勾了等于没勾」这类 bug 的
 * 前提是受控父级没把事件回填，那要修父级，不是组件默默替它记账。
 *
 * 已渲染的行在 `register` / `unregister` 里进出：翻页换数据时随部件
 * 挂载 / 卸载自动增减，全选与半选永远只统计「眼前这几行」。
 */
export function useTableSelection(
  getSelected: () => TableKey[] | undefined,
  getDefault: () => TableKey[] | undefined,
  emitUpdate: (keys: TableKey[]) => void,
): TableSelectContext {
  const isControlled = computed(() => getSelected() !== undefined);
  const inner = ref<TableKey[]>([...(getDefault() ?? [])]);

  watch(
    getSelected,
    (v) => {
      if (isControlled.value && v) inner.value = [...v];
    },
    { immediate: true },
  );

  const selected = computed<TableKey[]>(() =>
    isControlled.value ? (getSelected() ?? []) : inner.value,
  );

  const renderedKeys = reactive(new Set<TableKey>());

  function commit(next: TableKey[]): void {
    inner.value = next;
    /* 受控时也要发 —— 不发给使用者，使用者的 model 就永远停在旧值 */
    emitUpdate(next);
  }

  function isChecked(key: TableKey): boolean {
    return selected.value.includes(key);
  }

  function toggle(key: TableKey): void {
    commit(
      isChecked(key) ? selected.value.filter((k) => k !== key) : [...selected.value, key],
    );
  }

  function toggleAll(): void {
    const keys = [...renderedKeys];
    const all = keys.length > 0 && keys.every((k) => selected.value.includes(k));
    commit(
      all
        ? selected.value.filter((k) => !renderedKeys.has(k))
        : [...new Set([...selected.value, ...keys])],
    );
  }

  const allSelected = computed(
    () => renderedKeys.size > 0 && [...renderedKeys].every((k) => selected.value.includes(k)),
  );
  const someSelected = computed(
    () => renderedKeys.size > 0 && [...renderedKeys].some((k) => selected.value.includes(k)),
  );

  return {
    isChecked,
    toggle,
    toggleAll,
    get allSelected() {
      return allSelected.value;
    },
    get someSelected() {
      return someSelected.value;
    },
    register: (key: TableKey) => void renderedKeys.add(key),
    unregister: (key: TableKey) => renderedKeys.delete(key),
  };
}
