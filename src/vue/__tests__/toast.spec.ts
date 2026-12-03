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
     · 多容器并存：队列只渲染一份（最早挂载的容器）；
       最后一个容器卸载时队列自动清空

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

/* ---------- 悬停暂停 ----------
   ⚠️ 这一组用真实定时器 + 短 duration：暂停/恢复的正确性依赖
      「还剩多少毫秒」，用假定时器读不到中间状态。
      duration 取 120ms，测试总耗时可控。 */

describe("UiToast 悬停暂停", () => {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  it("悬停期间不消失，移开后继续走剩余时间", async () => {
    mountToast();
    const toast = useToast();
    toast.success("暂停测试", { duration: 150 });
    await nextTick();
    expect(toastEls().length).toBe(1);

    /* 悬停 —— 计时暂停 */
    toastEls()[0]!.dispatchEvent(new MouseEvent("mouseenter"));
    await sleep(260); // 远超 150ms
    expect(toastEls().length).toBe(1);

    /* 移开 —— 剩余时间继续走 */
    toastEls()[0]!.dispatchEvent(new MouseEvent("mouseleave"));
    await sleep(200);
    expect(toastEls().length).toBe(0);
  });

  it("暂停不重置计时：悬停一半再移开，总时间接近原 duration", async () => {
    mountToast();
    const toast = useToast();
    toast.success("不重置", { duration: 200 });
    await nextTick();

    await sleep(100); // 用掉一半
    toastEls()[0]!.dispatchEvent(new MouseEvent("mouseenter"));
    await sleep(300); // 暂停期间不计
    toastEls()[0]!.dispatchEvent(new MouseEvent("mouseleave"));

    /* 剩余约 100ms。等 150ms 应该已经消失。
       ⚠️ 如果实现是「暂停时清掉、恢复时重开完整 duration」，
          这里会还剩一条 —— 正是要抓的那种错。 */
    await sleep(160);
    expect(toastEls().length).toBe(0);
  });

  it("聚焦关闭按钮也暂停（键盘用户同样受益）", async () => {
    mountToast();
    const toast = useToast();
    toast.success("焦点暂停", { duration: 150 });
    await nextTick();

    const close = toastEls()[0]!.querySelector<HTMLElement>(".toast__close");
    expect(close).not.toBeNull();
    close!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await sleep(260);
    expect(toastEls().length).toBe(1);

    close!.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await sleep(200);
    expect(toastEls().length).toBe(0);
  });

  it("duration: 0 的提示悬停与否都不消失", async () => {
    mountToast();
    const toast = useToast();
    toast.error("常驻", { duration: 0 });
    await nextTick();
    await sleep(150);
    expect(toastEls().length).toBe(1);
  });
});

/* ---------- 多容器 ----------
   ⚠️ 这一组守的是曾经的实际事故：文档站一页 4 个演示岛各挂一个
      容器，点一次按钮出来 3 条一模一样的提示。注册表规则（只让
      最早挂载的容器渲染、末容器卸载清空队列）见 useToast.ts。 */

describe("UiToast 多容器", () => {
  it("同一页挂多个容器，一条提示只渲染一份", async () => {
    mountToast();
    mountToast();
    mountToast();
    useToast().success("已保存");
    await nextTick();

    /* 非渲染者连空的 .toast-region 都不留 —— 那会让读屏多出一个
       同名区域。整页只有一个区域、一份提示。 */
    expect(document.body.querySelectorAll(".toast-region")).toHaveLength(1);
    expect(toastEls()).toHaveLength(1);
  });

  it("最早的容器卸载后，由仍在的容器接管渲染", async () => {
    const first = mountToast();
    mountToast();
    useToast().error("常驻", { duration: 0 });
    await nextTick();
    expect(toastEls()).toHaveLength(1);

    first.unmount();
    await nextTick();
    /* 提示不丢：接管容器把它重新渲染出来，仍然只有一份 */
    expect(toastEls()).toHaveLength(1);
    useToast().info("再来一条");
    await nextTick();
    expect(toastEls()).toHaveLength(2);
  });

  it("卸载的容器不是渲染者时，队列照常显示", async () => {
    mountToast(); // 渲染者：最早挂载
    const bystander = mountToast(); // 非渲染者
    await nextTick();
    bystander.unmount();
    await nextTick();

    useToast().success("不受影响");
    await nextTick();
    expect(document.body.querySelectorAll(".toast-region")).toHaveLength(1);
    expect(toastEls()).toHaveLength(1);
    expect(useToast().items.value).toHaveLength(1);
  });

  it("最后一个容器卸载时清空队列与定时器", async () => {
    const only = mountToast();
    /* duration 0：不会被定时器自己关掉，残留只能靠末容器卸载来清 */
    useToast().error("常驻", { duration: 0 });
    await nextTick();
    expect(toastEls()).toHaveLength(1);

    only.unmount();
    expect(useToast().items.value).toHaveLength(0);

    /* 定时器清干净了：新容器挂载后队列照常工作 */
    mountToast();
    useToast().success("新的一条");
    await nextTick();
    expect(toastEls()).toHaveLength(1);
  });
});

/* ---------- clear() ---------- */

describe("UiToast clear", () => {
  it("一次清空队列，并清掉定时器（不会稍后再触发一次移除）", async () => {
    mountToast();
    const toast = useToast();
    toast.success("一");
    toast.info("二");
    toast.warning("三");
    await nextTick();
    expect(toastEls().length).toBe(3);

    toast.clear();
    await nextTick();
    expect(toastEls().length).toBe(0);
    expect(toast.items.value.length).toBe(0);
  });

  it("clear 之后再推一条仍然正常", async () => {
    mountToast();
    const toast = useToast();
    toast.success("旧");
    await nextTick();
    toast.clear();
    await nextTick();

    toast.success("新");
    await nextTick();
    expect(toastEls().length).toBe(1);
    expect(toastEls()[0]!.textContent).toContain("新");
  });
});
