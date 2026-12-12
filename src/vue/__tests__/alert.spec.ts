import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiAlert from "../components/UiAlert.vue";

/* ============================================================
   UiAlert —— 行内提示
   守的是读屏语义（error 打断播报、其余礼貌播报）与图标接线。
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

describe("读屏语义", () => {
  it("error 用 role=alert（assertive，立即打断）", () => {
    const w = track(mount(UiAlert, { props: { tone: "error", text: "保存失败" } }));
    expect(w.get(".alert").attributes("role")).toBe("alert");
  });

  it.each(["info", "success", "warning"] as const)(
    "%s 用 role=status（polite）",
    (tone) => {
      const w = track(mount(UiAlert, { props: { tone, text: "X" } }));
      expect(w.get(".alert").attributes("role")).toBe("status");
    },
  );
});

describe("语气与图标", () => {
  it("四档语气落到类名", () => {
    for (const tone of ["info", "success", "warning", "error"] as const) {
      const w = track(mount(UiAlert, { props: { tone, text: "X" } }));
      expect(w.get(".alert").classes()).toContain(`alert--${tone}`);
    }
  });

  it("图标按语气自动给（不同语气渲染不同的图形）", () => {
    const info = track(mount(UiAlert, { props: { tone: "info", text: "X" } }));
    const warning = track(mount(UiAlert, { props: { tone: "warning", text: "X" } }));
    expect(info.find(".alert__icon").html()).not.toBe(warning.find(".alert__icon").html());
  });

  it("icon 覆盖自动图标，noIcon 不渲染", () => {
    const auto = track(mount(UiAlert, { props: { tone: "info", text: "X" } }));
    const custom = track(mount(UiAlert, { props: { tone: "info", text: "X", icon: "settings" } }));
    expect(custom.find(".alert__icon").html()).not.toBe(auto.find(".alert__icon").html());

    const w2 = track(mount(UiAlert, { props: { tone: "info", text: "X", noIcon: true } }));
    expect(w2.find(".alert__icon").exists()).toBe(false);
  });
});

describe("结构", () => {
  it("title 渲染为加粗行，正文随后", () => {
    const w = track(mount(UiAlert, { props: { title: "保存失败", text: "用户名已被占用" } }));
    expect(w.get(".alert__title").text()).toBe("保存失败");
    expect(w.get(".alert__text").text()).toBe("用户名已被占用");
  });

  it("actions 插槽渲染在消息右侧", () => {
    const w = track(mount(UiAlert, { props: { text: "X" }, slots: { actions: "<button>重试</button>" } }));
    expect(w.get(".alert__actions button").text()).toBe("重试");
  });

  it("title 缺省时不渲染标题行", () => {
    const w = track(mount(UiAlert, { props: { text: "只有正文" } }));
    expect(w.find(".alert__title").exists()).toBe(false);
  });
});
