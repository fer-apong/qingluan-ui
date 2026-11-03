import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiProse from "../components/UiProse.vue";

/* ============================================================
   UiProse 的结构
   ------------------------------------------------------------
   这个组件只有一层薄壳：包 .prose、给宽度开关。排版规则本身在
   prose.css 里按元素名定义，不是组件职责 —— 所以这里只守两件事：

     · 根元素是 .prose，narrow 控制修饰类
     · 插槽内容原样透传，不包额外节点

   规则的视觉效果由浏览器实测覆盖（typesetting 页）。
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

describe("结构", () => {
  it("默认渲染 .prose 且带 narrow 修饰类", () => {
    const w = track(mount(UiProse, { slots: { default: () => "内容" } }));
    const root = w.get(".prose");
    expect(root.classes()).toContain("prose--narrow");
    expect(root.text()).toBe("内容");
  });

  it("narrow=false 时不带 narrow 修饰类", () => {
    const w = track(
      mount(UiProse, { props: { narrow: false }, slots: { default: () => "内容" } }),
    );
    expect(w.get(".prose").classes()).not.toContain("prose--narrow");
  });

  it("插槽内容原样透传，不额外包一层", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiProse, null, {
          default: () => [h("h2", null, "标题"), h("p", null, "段落")],
        }),
    });
    const w = track(mount(Host));
    const root = w.get(".prose");
    /* 直接子元素就是 h2 / p，中间没有包裹 div */
    expect(root.element.children).toHaveLength(2);
    expect(root.element.children[0]!.tagName).toBe("H2");
    expect(root.element.children[1]!.tagName).toBe("P");
  });

  it("空插槽也能渲染，不报错", () => {
    const w = track(mount(UiProse));
    expect(w.get(".prose").element.children).toHaveLength(0);
  });

  it("只有 narrow 一个属性 —— 排版规则不通过 props 暴露", () => {
    /* 这条守的是「不要把 prose.css 的规则逐个做成 props」。
       一旦有人加 fontSize / lineHeight 之类的属性，这里会提醒：
       那些是排版规则，应该在样式表里改，不是实例配置。 */
    const w = track(mount(UiProse, { props: { narrow: true } }));
    expect(Object.keys(w.props()).sort()).toEqual(["narrow"]);
  });
});
