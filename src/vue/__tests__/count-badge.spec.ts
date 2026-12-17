import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiCountBadge from "../components/UiCountBadge.vue";

/* ============================================================
   UiCountBadge —— 计数角标
   守四件事：数值渲染、max 截断（99+）、danger/neutral 两档类名、
   读屏补字的默认插槽，以及空值不渲染。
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

describe("UiCountBadge", () => {
  it("渲染计数值，默认 danger 档", () => {
    const w = track(mount(UiCountBadge, { props: { value: 3 } }));
    const el = w.get(".count-badge");
    expect(el.text()).toBe("3");
    expect(el.classes()).toContain("count-badge--danger");
  });

  it("数值超过 max 显示「{max}+」（显式传入才截断）", () => {
    const w = track(mount(UiCountBadge, { props: { value: 128, max: 99 } }));
    expect(w.get(".count-badge").text()).toBe("99+");
  });

  it("不传 max 不截断——页签的精确计数不能糊成 99+", () => {
    const w = track(mount(UiCountBadge, { props: { value: 128 } }));
    expect(w.get(".count-badge").text()).toBe("128");
  });

  it("恰好等于 max 不截断", () => {
    const w = track(mount(UiCountBadge, { props: { value: 99, max: 99 } }));
    expect(w.get(".count-badge").text()).toBe("99");
  });

  it("neutral 档换类名（页签/侧栏的安静计数）", () => {
    const w = track(mount(UiCountBadge, { props: { value: 8, tone: "neutral" } }));
    expect(w.get(".count-badge").classes()).toContain("count-badge--neutral");
  });

  it("dot 形态：无数字的纯点，不带文本", () => {
    const w = track(mount(UiCountBadge, { props: { dot: true } }));
    const el = w.get(".count-badge");
    expect(el.classes()).toContain("count-badge--dot");
    expect(el.text()).toBe("");
    expect(w.find(".count-badge .u-sr-only").exists()).toBe(false);
  });

  it("dot 形态保持 tone 类（红点/灰点）", () => {
    const red = track(mount(UiCountBadge, { props: { dot: true } }));
    const gray = track(mount(UiCountBadge, { props: { dot: true, tone: "neutral" } }));
    expect(red.get(".count-badge").classes()).toContain("count-badge--danger");
    expect(gray.get(".count-badge").classes()).toContain("count-badge--neutral");
  });

  it("默认插槽进胶囊（读屏补字），随文本一起念出", () => {
    const w = track(mount(UiCountBadge, { props: { value: 5 }, slots: { default: '<span class="u-sr-only">项</span>' } }));
    expect(w.get(".count-badge .u-sr-only").text()).toBe("项");
    expect(w.get(".count-badge").text().replace(/\s+/g, "")).toBe("5项");
  });

  it("空串不渲染", () => {
    const w = track(mount(UiCountBadge, { props: { value: "" } }));
    expect(w.find(".count-badge").exists()).toBe(false);
  });
});
