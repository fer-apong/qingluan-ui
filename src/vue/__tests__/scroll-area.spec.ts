import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiScrollArea from "../components/UiScrollArea.vue";

/* ============================================================
   UiScrollArea —— 滚动区
   守的是键盘可达的开关：label 传了才有 region 语义与 tabindex，
   不给就是纯样式容器，不抢 Tab 序。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

it("传 label：region + aria-label + 可聚焦", () => {
  const w = track(mount(UiScrollArea, { props: { label: "通知列表" }, slots: { default: "<p>内容</p>" } }));
  const el = w.get(".scroll-area");
  expect(el.attributes("role")).toBe("region");
  expect(el.attributes("aria-label")).toBe("通知列表");
  expect(el.attributes("tabindex")).toBe("0");
});

it("不传 label：纯样式容器，无 role 无 tabindex", () => {
  const w = track(mount(UiScrollArea, { slots: { default: "<p>内容</p>" } }));
  const el = w.get(".scroll-area");
  expect(el.attributes("role")).toBeUndefined();
  expect(el.attributes("tabindex")).toBeUndefined();
});

it("插槽内容渲染在内", () => {
  const w = track(mount(UiScrollArea, { props: { label: "X" }, slots: { default: "<p>长列表</p>" } }));
  expect(w.get(".scroll-area p").text()).toBe("长列表");
});
