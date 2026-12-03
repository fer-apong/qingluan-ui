import { describe, expect, it } from "vitest";
import { h, createSSRApp } from "vue";
import { mount } from "@vue/test-utils";
import { renderToString } from "vue/server-renderer";
import UiVisuallyHidden from "../components/UiVisuallyHidden.vue";

describe("UiVisuallyHidden", () => {
  it("渲染 span 并带 u-sr-only 类", () => {
    const wrapper = mount(UiVisuallyHidden, { slots: { default: "跳转到主内容" } });
    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.classes()).toContain("u-sr-only");
    expect(wrapper.text()).toBe("跳转到主内容");
  });

  it("as 属性可切换标签", () => {
    const wrapper = mount(UiVisuallyHidden, {
      props: { as: "div" },
      slots: { default: "x" },
    });
    expect(wrapper.element.tagName).toBe("DIV");
  });

  it("SSR 渲染不依赖 window", async () => {
    const app = createSSRApp({
      render: () => h(UiVisuallyHidden, null, { default: () => "内容" }),
    });
    const html = await renderToString(app);
    expect(html).toContain("u-sr-only");
    expect(html).toContain("内容");
  });
});
