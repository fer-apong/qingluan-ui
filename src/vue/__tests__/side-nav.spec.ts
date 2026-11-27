import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiSideNav from "../components/UiSideNav.vue";

/* ============================================================
   UiSideNav 的抽屉形态与 responsive 状态机
   ------------------------------------------------------------
   守「不用真浏览器也能证明的部分」：结构（--drawer / --drawer-open
   类、Teleport 到 body 的遮罩）、属性联动、关闭请求（遮罩 / Esc /
   点导航项）、responsive 断点状态机（stub matchMedia 驱动）。
   滑入动画与真实焦点行为由浏览器实测覆盖——happy-dom 没有布局。

   ⚠️ 遮罩 Teleport 到 body：每个用例都要 unmount，否则残留实例
      在下一次 body 更新时崩。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  vi.unstubAllGlobals();
});

function mountNav(props: Record<string, unknown> = {}) {
  return track(
    mount(UiSideNav, {
      props: {
        groups: [{ id: "g", items: [{ id: "home", label: "工作台" }] }],
        label: "nav",
        ...props,
      },
    }),
  );
}

function drawerProps(): Record<string, unknown> {
  return { drawer: true, drawerOpen: true };
}

describe("UiSideNav drawer", () => {
  it("常规形态不渲染遮罩、不带抽屉类", () => {
    const wrapper = mountNav();
    expect(wrapper.find(".side-nav").classes()).not.toContain("side-nav--drawer");
    expect(document.querySelector(".side-nav__mask")).toBeNull();
  });

  it("drawer + drawerOpen：带抽屉类，遮罩 Teleport 到 body 并处于打开态", () => {
    const wrapper = mountNav(drawerProps());
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--drawer");
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--drawer-open");
    const mask = document.querySelector(".side-nav__mask");
    expect(mask).not.toBeNull();
    expect(mask?.classList.contains("side-nav__mask--open")).toBe(true);
  });

  it("点遮罩：请求关闭抽屉", async () => {
    const wrapper = mountNav(drawerProps());
    document.querySelector(".side-nav__mask")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(wrapper.emitted("update:drawerOpen")).toEqual([[false]]);
  });

  it("Esc：请求关闭抽屉", async () => {
    const wrapper = mountNav(drawerProps());
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await nextTick();
    expect(wrapper.emitted("update:drawerOpen")).toEqual([[false]]);
  });

  it("抽屉里点导航项：navigate 照发，同时请求关闭抽屉", async () => {
    const wrapper = mountNav(drawerProps());
    wrapper.find(".side-nav__list button").trigger("click");
    await nextTick();
    expect(wrapper.emitted("navigate")).toHaveLength(1);
    expect(wrapper.emitted("update:drawerOpen")).toEqual([[false]]);
  });

  it("常规形态点导航项：只发 navigate，不请求关闭", async () => {
    const wrapper = mountNav();
    wrapper.find(".side-nav__list button").trigger("click");
    await nextTick();
    expect(wrapper.emitted("navigate")).toHaveLength(1);
    expect(wrapper.emitted("update:drawerOpen")).toBeUndefined();
  });

  it("drawerOpen 置回 false：滑入类与遮罩打开态移除，抽屉形态保留", async () => {
    const wrapper = mountNav(drawerProps());
    await wrapper.setProps({ drawerOpen: false });
    await nextTick();
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--drawer");
    expect(wrapper.find(".side-nav").classes()).not.toContain("side-nav--drawer-open");
    const mask = document.querySelector(".side-nav__mask");
    expect(mask?.classList.contains("side-nav__mask--open")).toBe(false);
  });
});

describe("UiSideNav responsive 状态机", () => {
  /* 可控的 matchMedia 替身：state 决定两路媒体查询的 matches。
     同时替换 window.matchMedia 与 globalThis.matchMedia——
     happy-dom 的 window 与 globalThis 不总是同一对象。 */
  function stubBreakpoints(): { set: (s: "lg" | "sm" | "xs") => void; fire: () => void } {
    let state: "lg" | "sm" | "xs" = "lg";
    const listeners = new Set<() => void>();
    const mqStub = (query: string) => ({
      media: query,
      /* getter：断点 state 变化后，mount 时缓存的 stub 对象也要拿到新值 */
      get matches() {
        return query.includes("1024") ? state === "lg" : state !== "xs";
      },
      addEventListener: (_t: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_t: string, cb: () => void) => listeners.delete(cb),
    });
    vi.stubGlobal("matchMedia", mqStub);
    (window as unknown as { matchMedia: typeof mqStub }).matchMedia = mqStub;
    return {
      set: (s) => { state = s; },
      fire: () => listeners.forEach((cb) => cb()),
    };
  }

  it("断点切换三态，并经 update:mode 通知", async () => {
    const bp = stubBreakpoints();
    const wrapper = mountNav({ responsive: true });
    await nextTick();
    expect(wrapper.emitted("update:mode")?.at(-1)).toEqual(["full"]);

    bp.set("sm"); bp.fire(); await nextTick();
    expect(wrapper.emitted("update:mode")?.at(-1)).toEqual(["mini"]);
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--mini");

    bp.set("xs"); bp.fire(); await nextTick();
    expect(wrapper.emitted("update:mode")?.at(-1)).toEqual(["drawer"]);
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--drawer");

    bp.set("lg"); bp.fire(); await nextTick();
    expect(wrapper.emitted("update:mode")?.at(-1)).toEqual(["full"]);
  });

  it("responsive：回宽档顺手收抽屉；进抽屉态不误发", async () => {
    const bp = stubBreakpoints();
    const wrapper = mountNav({ responsive: true, drawerOpen: true });
    await nextTick();
    /* 宽档下抽屉开着没意义：初始挂载组件就顺手收（emit false） */
    expect(wrapper.emitted("update:drawerOpen")).toEqual([[false]]);

    bp.set("xs"); bp.fire(); await nextTick(); // 进抽屉态
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--drawer");
    /* 抽屉态必须有遮罩（Teleport body）——漏了它，空白点击就关不掉抽屉 */
    expect(document.querySelector(".side-nav__mask--open")).not.toBeNull();
    expect(wrapper.emitted("update:drawerOpen")).toEqual([[false]]); // 不误发

    bp.set("lg"); bp.fire(); await nextTick(); // 回宽档
    expect(wrapper.emitted("update:drawerOpen")).toEqual([[false], [false]]);
  });

  it("非 responsive：不挂断点监听，mode 仍由属性驱动", async () => {
    const matchMediaSpy = vi.fn(() => ({
      matches: false,
      media: "",
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.stubGlobal("matchMedia", matchMediaSpy);
    (window as unknown as { matchMedia: typeof matchMediaSpy }).matchMedia = matchMediaSpy;
    const wrapper = mountNav({ mode: "mini" });
    await nextTick();
    expect(matchMediaSpy).not.toHaveBeenCalled();
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--mini");
  });
});
