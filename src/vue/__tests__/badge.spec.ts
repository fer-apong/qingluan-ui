import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiBadge from "../components/UiBadge.vue";

/* ============================================================
   UiBadge —— 状态标签
   样式复用 .tag 类：组件守的是语气到类名的映射与文字出口。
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

describe("语气映射", () => {
  it("默认 neutral：只有 .tag，不带语义修饰类", () => {
    const w = track(mount(UiBadge, { props: { text: "草稿" } }));
    const el = w.get("span");
    expect(el.classes()).toContain("tag");
    expect(el.classes()).toHaveLength(1);
  });

  it.each(["brand", "success", "warning", "error", "info"] as const)(
    "%s 落到 tag--%s",
    (tone) => {
      const w = track(mount(UiBadge, { props: { text: "X", tone } }));
      expect(w.get("span").classes()).toContain(`tag--${tone}`);
    },
  );
});

describe("文字出口", () => {
  it("text 属性渲染文字", () => {
    const w = track(mount(UiBadge, { props: { text: "待审" } }));
    expect(w.get("span").text()).toBe("待审");
  });

  it("默认插槽优先于 text", () => {
    const w = track(mount(UiBadge, { props: { text: "属性" }, slots: { default: "插槽" } }));
    expect(w.get("span").text()).toBe("插槽");
  });
});

/* ---------- 形态（variant） ---------- */

describe("variant", () => {
  it("默认 soft：不挂 outline 修饰类", () => {
    const w = track(mount(UiBadge, { props: { tone: "success", text: "成功" } }));
    expect(w.get(".tag").classes()).not.toContain("tag--outline");
    expect(w.get(".tag").classes()).toContain("tag--success");
  });

  it("outline 挂 tag--outline，tone 类保留（描边色走 currentColor）", () => {
    const w = track(
      mount(UiBadge, { props: { tone: "success", text: "成功", variant: "outline" } }),
    );
    expect(w.get(".tag").classes()).toContain("tag--outline");
    expect(w.get(".tag").classes()).toContain("tag--success");
  });
});
