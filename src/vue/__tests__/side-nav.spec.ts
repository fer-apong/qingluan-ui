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

  it("mini 档渲染跟随档位：分组标题不再渲染", async () => {
    const bp = stubBreakpoints();
    const wrapper = mountNav({
      responsive: true,
      groups: [
        {
          id: "g",
          title: "运营",
          items: [{ id: "home", label: "工作台" }],
        },
      ],
    });
    await nextTick();
    /* full 档：分组标题渲染 */
    expect(wrapper.find(".side-nav__group-title").exists()).toBe(true);

    bp.set("sm"); bp.fire(); await nextTick();
    /* mini 档：栏宽只剩图标位，标题读 props.mode（停在默认 full）时
       会照常渲染进窄栏 —— 判档必须读组件实际所处的档位。 */
    expect(wrapper.find(".side-nav__group-title").exists()).toBe(false);
  });

  it("形态按钮在 responsive 宽档下真正生效；断点跨越重置偏好", async () => {
    const bp = stubBreakpoints();
    const wrapper = mountNav({ responsive: true, showModeToggle: true });
    await nextTick(); // lg → full
    wrapper.find(".side-nav__mode-btn").trigger("click");
    await nextTick();
    /* 此前按钮只发事件不写状态机 —— 类名停在 full，点了等于没点 */
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--mini");
    expect(wrapper.emitted("update:mode")?.at(-1)).toEqual(["mini"]);

    /* 断点跨越重新定档：用户偏好让位（跟手不如跟窗） */
    bp.set("lg"); bp.fire(); await nextTick();
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--full");
  });

  /* happy-dom 这个版本的 localStorage 不可用（只挂了个占位对象），
     组件里的 try/catch 会把它吞掉 —— 那样就测不到「偏好被记住」。
     同 v2-features.spec 的做法：装一个最小实现。 */
  function memoryStorage(): Storage {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear: () => map.clear(),
      getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
      key: (index: number) => [...map.keys()][index] ?? null,
      removeItem: (key: string) => {
        map.delete(key);
      },
      setItem: (key: string, value: string) => {
        map.set(key, String(value));
      },
    } as Storage;
  }

  it("折叠档记忆：宽档 toggle 写入，重挂载与跨档回宽档都恢复", async () => {
    Object.defineProperty(window, "localStorage", {
      value: memoryStorage(),
      configurable: true,
      writable: true,
    });
    const bp = stubBreakpoints();
    const wrapper = mountNav({
      responsive: true,
      showModeToggle: true,
      storageKey: "test-sidenav-mode",
    });
    await nextTick();
    /* 没记过 → 落回 full（现状不变） */
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--full");

    wrapper.find(".side-nav__mode-btn").trigger("click");
    await nextTick();
    expect(localStorage.getItem("test-sidenav-mode")).toBe("mini");

    /* 刷新 = 重挂载：宽档从记忆恢复 */
    wrapper.unmount();
    const again = mountNav({
      responsive: true,
      showModeToggle: true,
      storageKey: "test-sidenav-mode",
    });
    await nextTick();
    expect(again.find(".side-nav").classes()).toContain("side-nav--mini");

    /* 跨档往返：窄档由断点接管（记忆不参与），回宽档恢复用户选择 */
    bp.set("sm"); bp.fire(); await nextTick();
    expect(again.find(".side-nav").classes()).toContain("side-nav--mini");
    bp.set("lg"); bp.fire(); await nextTick();
    expect(again.find(".side-nav").classes()).toContain("side-nav--mini");
  });

  it("不传 storageKey：不读写存储，断点跨越仍重置偏好", async () => {
    const store = memoryStorage();
    Object.defineProperty(window, "localStorage", {
      value: store,
      configurable: true,
      writable: true,
    });
    const bp = stubBreakpoints();
    const wrapper = mountNav({ responsive: true, showModeToggle: true });
    await nextTick();
    wrapper.find(".side-nav__mode-btn").trigger("click");
    await nextTick();
    expect(localStorage.length).toBe(0);

    bp.set("lg"); bp.fire(); await nextTick();
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--full");
  });

  it("抽屉档没有形态切换按钮（点不动的按钮比没有按钮更糟）", async () => {
    const bp = stubBreakpoints();
    const wrapper = mountNav({ responsive: true, showModeToggle: true, drawerOpen: true });
    await nextTick();
    bp.set("xs"); bp.fire(); await nextTick();
    expect(wrapper.find(".side-nav").classes()).toContain("side-nav--drawer");
    expect(wrapper.find(".side-nav__mode-btn").exists()).toBe(false);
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
