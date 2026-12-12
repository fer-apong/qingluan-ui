import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiSeparator from "../components/UiSeparator.vue";

/* ============================================================
   UiSeparator —— 分割线
   守两件事：横向是 <hr>（语义分隔符），纵向是带 role 的 div
   （<hr> 没有竖向语义）。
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

it("默认横向：渲染 <hr class=divider>", () => {
  const w = track(mount(UiSeparator));
  const hr = w.get("hr");
  expect(hr.classes()).toContain("divider");
});

it("vertical：渲染 div + role=separator + aria-orientation", () => {
  const w = track(mount(UiSeparator, { props: { orientation: "vertical" } }));
  const el = w.get("div.divider--v");
  expect(el.attributes("role")).toBe("separator");
  expect(el.attributes("aria-orientation")).toBe("vertical");
});
