/*
 * ui-standards 的类型垫片。
 *
 * 背景框架侧已知缺口（联动批次第 ⑥ 件）：npm 包声明了 types 入口
 * （dist/vue/index.d.ts），但发布产物未包含该目录，严格 TS 工程拿到
 * implicit any。垫片只声明 admin 实际用到的导出（组件宽化为
 * DefineComponent<any>，v-model 等属性不参与编译校验）；框架修复
 * 打包后此文件删除。
 */
declare module "ui-standards" {
  import type { DefineComponent } from "vue";

  type AnyComponent = DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;

  export const UiLocaleProvider: AnyComponent;
  export const UiToast: AnyComponent;
  export const UiSideNav: AnyComponent;
  export const UiTree: AnyComponent;
  export const UiDataTable: AnyComponent;
  export const UiBreadcrumb: AnyComponent;
  export const UiDrawer: AnyComponent;
  export const UiModal: AnyComponent;
  export const UiInput: AnyComponent;
  export const UiIconButton: AnyComponent;
  export const UiTextarea: AnyComponent;
  export const UiTabs: AnyComponent;
  export const UiPagination: AnyComponent;
  export const UiSwitch: AnyComponent;
  export const UiDescList: AnyComponent;
  export const UiIcon: AnyComponent;
  export const UiCard: AnyComponent;
  export const UiPageHead: AnyComponent;
  export const UiBrandPicker: AnyComponent;
  export const UiDarkModeToggle: AnyComponent;

  export type TreeItem = { id: string; label: string; children?: TreeItem[] };
  export type TreeKey = string;
  export type DescItem = { label: string; value: string };
  export type SideNavItem = { id: string; label: string; href?: string; icon?: string };
  export type SideNavGroup = {
    id: string;
    title?: string;
    items: SideNavItem[];
  };
  export type SideNavMode = "full" | "mini" | "drawer";
}
