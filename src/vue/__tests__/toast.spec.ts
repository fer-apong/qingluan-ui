import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiToast from "../components/UiToast.vue";
import { __resetToasts, useToast } from "../composables/useToast";

/* ============================================================
   UiToast 的渲染与焦点
   ------------------------------------------------------------
   队列行为（上限、dismiss、定时器）在 components.spec.ts 里。
   这里守的是容器这一侧容易回归的事：

     · 单行提示与两段式（标题 + 说明）的渲染差异
     · 错误语气用 role="alert"，其余是 role="status"
     · 键盘关掉一条提示后，焦点不会掉到 body

   ⚠️ 容器 Teleport 到 body，所以断言要用 document 查询，
      wrapper.get() 只能看到 teleport 占位注释。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

function mountToast(props: Record<string, unknown> = {}) {
  const Host = defineComponent({
    setup: () => () => h(UiToast, props),
  });
  return track(mount(Host, { attachTo: document.body }));
}

function toastEls(): HTMLElement[] {
  return [...document.body.querySelectorAll<HTMLElement>(".toast")];
}

function regionEl(): HTMLElement {
  const el = document.body.querySelector<HTMLElement>(".toast-region");
  if (!el) throw new Error("找不到提示区域");
  return el;
}

beforeEach(() => {
  __resetToasts();
});

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  __resetToasts();
  document.body.innerHTML = "";
});

describe("UiToast 渲染", () => {
  it("只有 message 时是单行，不套标题样式", async () => {
    mountToast();
    useToast().success("已保存");
    await nextTick();

    const [toast] = toastEls();
    expect(toast!.textContent?.trim()).toBe("已保存");
    expect(toast!.querySelector(".toast__title")).toBeNull();
    expect(toast!.querySelector(".toast__desc")).toBeNull();
  });

  it("给了 description 时渲染两段式", async () => {
    mountToast();
    useToast().success("提交成功", { description: "我们会在 3 个工作日内与您联系" });
    await nextTick();

    expect(document.querySelector(".toast__title")?.textContent).toBe("提交成功");
    expect(document.querySelector(".toast__desc")?.textContent).toBe(
      "我们会在 3 个工作日内与您联系",
    );
  });

  it("错误语气是 role=alert，其余是 role=status", async () => {
    mountToast();
    const toast = useToast();
    toast.error("提交失败");
    toast.success("已保存");
    await nextTick();

    const [first, second] = toastEls();
    expect(first!.getAttribute("role")).toBe("alert");
    expect(second!.getAttribute("role")).toBe("status");
  });

  it("closable=false 时不渲染关闭按钮", async () => {
    mountToast({ closable: false });
    useToast().info("已同步");
    await nextTick();
    expect(document.querySelector(".toast__close")).toBeNull();
  });

  it("区域带可访问名称，且用 polite 而不是 assertive", () => {
    mountToast({ regionLabel: "系统通知" });
    expect(regionEl().getAttribute("aria-label")).toBe("系统通知");
    expect(document.querySelector('[aria-live="polite"]')).not.toBeNull();
    expect(document.querySelector('[aria-live="assertive"]')).toBeNull();
  });
});

describe("UiToast 焦点", () => {
  it("键盘关掉提示后焦点回到区域，不掉到 body", async () => {
    mountToast();
    useToast().success("已保存");
    await nextTick();

    const close = document.querySelector<HTMLButtonElement>(".toast__close")!;
    /* 模拟键盘操作：按钮本来就带着焦点，再按 Enter 触发 click */
    close.focus();
    close.click();
    await nextTick();
    await nextTick();

    expect(toastEls()).toHaveLength(0);
    expect(document.activeElement).toBe(regionEl());
  });

  it("鼠标点击关闭（按钮未聚焦）不抢焦点", async () => {
    mountToast();
    useToast().success("已保存");
    await nextTick();

    const close = document.querySelector<HTMLButtonElement>(".toast__close")!;
    /* 鼠标点击时按钮不会成为 activeElement */
    expect(document.activeElement).not.toBe(close);
    close.click();
    await nextTick();
    await nextTick();

    expect(toastEls()).toHaveLength(0);
    expect(document.activeElement).not.toBe(regionEl());
  });
});
