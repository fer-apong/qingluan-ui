import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiProse from "../components/UiProse.vue";
import { highlightCode } from "../prose/highlight";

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

  it("属性面只有 narrow / highlight —— 排版规则不通过 props 暴露", () => {
    /* 这条守的是「不要把 prose.css 的规则逐个做成 props」。
       一旦有人加 fontSize / lineHeight 之类的属性，这里会提醒：
       那些是排版规则，应该在样式表里改，不是实例配置。
       highlight 是开关，不是规则值 —— 它决定「要不要上色」，不决定配色。 */
    const w = track(mount(UiProse, { props: { narrow: true } }));
    expect(Object.keys(w.props()).sort()).toEqual(["highlight", "narrow"]);
  });
});

describe("narrow 开关", () => {
  /* 这条守的是一个真缺陷：narrow=false 只「不加 narrow 类」时，
     基础样式 .prose 自带的 max-width: 720px 仍然生效 —— 开关形同虚设。 */
  it("narrow=false 时显式加 prose--full", () => {
    const w = track(
      mount(UiProse, { props: { narrow: false }, slots: { default: () => "内容" } }),
    );
    const root = w.get(".prose");
    expect(root.classes()).toContain("prose--full");
    expect(root.classes()).not.toContain("prose--narrow");
  });

  it("narrow=true 时加 prose--narrow，不加 prose--full", () => {
    const w = track(mount(UiProse, { slots: { default: () => "内容" } }));
    const root = w.get(".prose");
    expect(root.classes()).toContain("prose--narrow");
    expect(root.classes()).not.toContain("prose--full");
  });
});

describe("代码高亮", () => {
  function mountWithCode(code: string, lang: string, props: Record<string, unknown> = {}) {
    const Host = defineComponent({
      setup: () => () =>
        h(UiProse, props, {
          default: () => h("pre", null, [
            h("code", { class: `language-${lang}` }, code),
          ]),
        }),
    });
    return track(mount(Host, { attachTo: document.body }));
  }

  it("默认给 language-xxx 的代码块上色", async () => {
    const w = mountWithCode("const a = 1;", "js");
    await nextTick();
    const code = w.get("code.language-js");
    expect(code.findAll(".tok")).not.toHaveLength(0);
    expect(code.attributes("data-highlighted")).toBe("1");
  });

  it("highlight=false 时不上色", async () => {
    const w = mountWithCode("const a = 1;", "js", { highlight: false });
    await nextTick();
    expect(w.get("code").findAll(".tok")).toHaveLength(0);
  });

  it("没有 language-xxx 的代码块不上色", async () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiProse, null, { default: () => h("pre", null, [h("code", null, "纯文本")]) }),
    });
    const w = track(mount(Host));
    await nextTick();
    expect(w.get("code").findAll(".tok")).toHaveLength(0);
  });

  it("不支持的语言原样保留", async () => {
    const w = mountWithCode("SELECT 1;", "sql");
    await nextTick();
    expect(w.get("code").text()).toBe("SELECT 1;");
    expect(w.get("code").findAll(".tok")).toHaveLength(0);
  });

  it("重复调用不二次包裹（幂等）", async () => {
    const w = mountWithCode("const a = 1;", "js");
    await nextTick();
    const before = w.get("code").html();
    /* 触发一次更新，onUpdated 会再调一遍 highlightProse */
    await w.setProps({ narrow: false });
    expect(w.get("code").html()).toBe(before);
  });
});

describe("highlightCode", () => {
  it("HTML 里的小于号被转义，不会当标签解析", () => {
    const html = highlightCode('const a = "<b>x</b>";', "js");
    expect(html).toContain("&lt;b&gt;");
    expect(html).not.toContain("<b>");
  });

  it("注释、字符串、关键字各有自己的 class", () => {
    const html = highlightCode('// 注释\nconst s = "x";', "js");
    expect(html).toContain("tok-c");
    expect(html).toContain("tok-k");
    expect(html).toContain("tok-s");
  });

  it("html 语言能认标签与属性", () => {
    const html = highlightCode('<div class="box">x</div>', "html");
    expect(html).toContain("tok-k");
    expect(html).toContain("tok-s");
  });

  it("css 语言能认属性名与数值", () => {
    const html = highlightCode(".a { color: red; width: 12px; }", "css");
    expect(html).toContain("tok-f");
    expect(html).toContain("tok-n");
  });

  it("未知语言返回转义后的纯文本", () => {
    expect(highlightCode("<x>", "rust")).toBe("&lt;x&gt;");
  });
});
