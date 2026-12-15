import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiPageHead from "../components/UiPageHead.vue";

/* ============================================================
   UiPageHead 的结构与容器行为
   ------------------------------------------------------------
   这里守的是三件容易回归的事：

     · title / lead / #meta 的渲染条件（空值不渲染空节点）
     · fluid 决定是否包一层 .container —— 包错会多缩进一层
     · 标题始终是 h1（文档大纲依赖它）

   视觉（字号、留白）由浏览器实测覆盖，不写进单测。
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

describe("渲染条件", () => {
  it("title 渲染成 h1", () => {
    const w = track(mount(UiPageHead, { props: { title: "页面标题" } }));
    expect(w.get("h1").text()).toBe("页面标题");
    expect(w.get("h1").classes()).toContain("page-head__title");
  });

  it("lead 为空时不渲染导语段落", () => {
    const w = track(mount(UiPageHead, { props: { title: "标题" } }));
    expect(w.find(".page-head__lead").exists()).toBe(false);
  });

  it("没有 #meta 插槽时不渲染元信息行", () => {
    const w = track(mount(UiPageHead, { props: { title: "标题", lead: "导语" } }));
    expect(w.find(".page-head__meta").exists()).toBe(false);
  });

  it("#meta 传了就渲染", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiPageHead, { title: "标题" }, {
          meta: () => [h("span", null, "版本 v1.0"), h("span", null, "2026-11-03")],
        }),
    });
    const w = track(mount(Host));
    expect(w.get(".page-head__meta").findAll("span")).toHaveLength(2);
  });
});

describe("插槽覆盖属性", () => {
  it("默认插槽覆盖 title", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiPageHead, { title: "不该出现" }, { default: () => "插槽标题" }),
    });
    const w = track(mount(Host));
    expect(w.get("h1").text()).toBe("插槽标题");
    expect(w.get("h1").text()).not.toContain("不该出现");
  });

  it("#lead 覆盖 lead", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiPageHead, { title: "标题", lead: "不该出现" }, {
          lead: () => "插槽导语",
        }),
    });
    const w = track(mount(Host));
    expect(w.get(".page-head__lead").text()).toBe("插槽导语");
  });
});

describe("容器与形态", () => {
  it("默认包一层 .container", () => {
    const w = track(mount(UiPageHead, { props: { title: "标题" } }));
    expect(w.get(".page-head").element.firstElementChild?.classList).toContain("container");
  });

  it("fluid 不包 .container", () => {
    const w = track(mount(UiPageHead, { props: { title: "标题", fluid: true } }));
    const inner = w.get(".page-head").element.firstElementChild as HTMLElement;
    expect(inner.classList.contains("container")).toBe(false);
  });

  it("compact 加修饰类", () => {
    const w = track(mount(UiPageHead, { props: { title: "标题", compact: true } }));
    expect(w.get(".page-head").classes()).toContain("page-head--compact");
  });

  it("compact 与 fluid 可以同时用", () => {
    const w = track(
      mount(UiPageHead, { props: { title: "标题", compact: true, fluid: true } }),
    );
    expect(w.get(".page-head").classes()).toContain("page-head--compact");
    const inner = w.get(".page-head").element.firstElementChild as HTMLElement;
    expect(inner.classList.contains("container")).toBe(false);
  });
});

/* ---------- 动作槽（#actions） ---------- */

describe("动作槽 actions", () => {
  it("无槽不渲染动作容器（文档站零回归）", () => {
    const w = track(mount(UiPageHead, { props: { title: "标题" } }));
    expect(w.find(".page-head__actions").exists()).toBe(false);
    expect(w.find(".page-head__row").exists()).toBe(true);
  });

  it("有槽渲染右对齐动作区，内容进插槽", () => {
    const w = track(
      mount(UiPageHead, {
        props: { title: "标题" },
        slots: { actions: h("button", { type: "button" }, "新增") },
      }),
    );
    expect(w.get(".page-head__actions").text()).toBe("新增");
    expect(w.get(".page-head__row .page-head__main h1").text()).toBe("标题");
  });
});
