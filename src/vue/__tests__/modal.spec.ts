import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiModal from "../components/UiModal.vue";
import { getScrollLockCount } from "../composables/useScrollLock";

/* ============================================================
   UiModal 的能力
   ------------------------------------------------------------
   这一组守的是「不用真浏览器也能证明的部分」：结构、属性、事件、
   锁定规则、销毁时机。视觉（居中、贴底、动画）与真实焦点行为由
   浏览器实测覆盖 —— happy-dom 没有布局，算不出居中。

   ⚠️ 每个用例都要 unmount：Teleport 到 body 的锚点被清掉后，
      还活着的实例会在下一次更新时崩。
   ⚠️ 关闭要等退场动画的超时兜底（happy-dom 不派发 animationend），
      所以「关 → 开」的用例里都等 450ms。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

function polyfillDialog() {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & {
    showModal?: () => void;
    close?: () => void;
  };
  if (!proto.showModal) {
    proto.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    proto.close = function close(this: HTMLDialogElement) {
      this.open = false;
    };
  }
}

async function settle(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

/** 等退场动画的超时兜底走完 */
function waitExit(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 450));
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("UiModal 底部按钮", () => {
  it("okText / cancelText 渲染出两个按钮，顺序是取消在左", async () => {
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "保存", cancelText: "取消" },
        attachTo: document.body,
      }),
    );
    await settle();

    const buttons = [...document.body.querySelectorAll(".modal__foot .btn")];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(["取消", "保存"]);
  });

  it("不传任何文字时不渲染底部", async () => {
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "T", cancelText: "" },
        attachTo: document.body,
      }),
    );
    await settle();
    expect(document.body.querySelector(".modal__foot")).toBeNull();
  });

  it("okType=danger 用危险按钮", async () => {
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "删除", okType: "danger" },
        attachTo: document.body,
      }),
    );
    await settle();
    const ok = document.body.querySelector(".modal__foot .btn:last-child");
    expect(ok?.className).toContain("btn--danger");
  });

  it("点确定只发 ok，不自己关", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "保存" },
        attachTo: document.body,
      }),
    );
    await settle();

    document.body.querySelector<HTMLButtonElement>(".modal__foot .btn:last-child")!.click();
    await settle();

    expect(wrapper.emitted("ok")).toBeTruthy();
    expect(wrapper.emitted("update:open")).toBeFalsy();
    expect(document.body.querySelector<HTMLDialogElement>("dialog.modal")!.open).toBe(true);
  });

  it("只传 #footer 插槽、不传 okText 时也要渲染底部", async () => {
    /* hasFooter 只认 okText / cancelText 时，用插槽画底部的调用方会
       得到一个完全不渲染的底部 —— 按钮消失且没有任何报错。 */
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "T" },
        slots: {
          footer: () => h("button", { class: "my-save" }, "保存"),
        },
        attachTo: document.body,
      }),
    );
    await settle();
    expect(document.body.querySelector(".modal__foot")).not.toBeNull();
    expect(document.body.querySelector(".modal__foot .my-save")).not.toBeNull();
  });

  it("传 #footer 时整块替换默认按钮", async () => {
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "不该出现" },
        slots: {
          footer: () => h("button", { class: "my-save" }, "自定义保存"),
        },
        attachTo: document.body,
      }),
    );
    await settle();

    expect(document.body.querySelector(".modal__foot .my-save")).not.toBeNull();
    expect(document.body.querySelectorAll(".modal__foot .btn").length).toBe(0);
  });
});

describe("UiModal 提交锁定", () => {
  it("okLoading 为真时取消按钮与关闭按钮禁用", async () => {
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "保存", okLoading: true },
        attachTo: document.body,
      }),
    );
    await settle();

    const cancel = document.body.querySelector<HTMLButtonElement>(".modal__foot .btn--outline");
    const closeBtn = document.body.querySelector<HTMLButtonElement>(".modal__head button");
    expect(cancel?.disabled).toBe(true);
    expect(closeBtn?.disabled).toBe(true);
    expect(document.body.querySelector(".modal")?.getAttribute("aria-busy")).toBe("true");
  });

  it("okLoading 为真时 Esc 不关闭", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "保存", okLoading: true },
        attachTo: document.body,
      }),
    );
    await settle();

    const dialog = document.body.querySelector<HTMLDialogElement>("dialog.modal")!;
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await settle();

    expect(wrapper.emitted("update:open")).toBeFalsy();
  });

  it("okLoading 为假时 Esc 触发关闭并报 esc", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "保存" },
        attachTo: document.body,
      }),
    );
    await settle();

    const dialog = document.body.querySelector<HTMLDialogElement>("dialog.modal")!;
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await settle();

    expect(wrapper.emitted("update:open")?.[0]).toEqual([false]);
    expect(wrapper.emitted("cancel")?.[0]).toEqual(["esc"]);
  });

  it("dismissOnEsc=false 时 Esc 不关闭", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "保存", dismissOnEsc: false },
        attachTo: document.body,
      }),
    );
    await settle();

    const dialog = document.body.querySelector<HTMLDialogElement>("dialog.modal")!;
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await settle();

    expect(wrapper.emitted("update:open")).toBeFalsy();
  });
});

describe("UiModal beforeClose", () => {
  it("返回 false 时不关闭", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "保存", beforeClose: () => false },
        attachTo: document.body,
      }),
    );
    await settle();

    const dialog = document.body.querySelector<HTMLDialogElement>("dialog.modal")!;
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await settle();
    await settle();

    expect(wrapper.emitted("update:open")).toBeFalsy();
  });

  it("返回 Promise<false> 时同样拦住", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "保存", beforeClose: async () => false },
        attachTo: document.body,
      }),
    );
    await settle();

    document.body.querySelector<HTMLButtonElement>(".modal__foot .btn--outline")!.click();
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await settle();

    expect(wrapper.emitted("update:open")).toBeFalsy();
  });

  it("点确定不经过 beforeClose", async () => {
    polyfillDialog();
    let asked = 0;
    const wrapper = track(
      mount(UiModal, {
        props: {
          open: true,
          title: "T",
          okText: "保存",
          beforeClose: () => {
            asked += 1;
            return true;
          },
        },
        attachTo: document.body,
      }),
    );
    await settle();

    document.body.querySelector<HTMLButtonElement>(".modal__foot .btn:last-child")!.click();
    await settle();

    expect(asked).toBe(0);
    expect(wrapper.emitted("ok")).toBeTruthy();
  });
});

describe("UiModal 内容销毁", () => {
  it("destroyOnClose 默认开启：关闭后内容消失，再开重新挂载", async () => {
    polyfillDialog();
    const open = ref(true);
    const mountCount = ref(0);
    const Probe = defineComponent({
      setup() {
        mountCount.value += 1;
        return () => h("div", { class: "probe" }, "内容");
      },
    });
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            UiModal,
            {
              open: open.value,
              title: "T",
              "onUpdate:open": (v: boolean) => (open.value = v),
            },
            { default: () => h(Probe) },
          );
      },
    });
    track(mount(Host, { attachTo: document.body }));
    await settle();
    expect(document.body.querySelector(".probe")).not.toBeNull();

    open.value = false;
    await waitExit();
    await settle();
    expect(document.body.querySelector(".probe")).toBeNull();
    expect(mountCount.value).toBe(1);

    open.value = true;
    await settle();
    expect(document.body.querySelector(".probe")).not.toBeNull();
    expect(mountCount.value).toBe(2);
  });

  it("destroyOnClose=false 时内容保留，输入值不丢", async () => {
    polyfillDialog();
    const open = ref(true);
    const text = ref("");
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            UiModal,
            {
              open: open.value,
              title: "T",
              destroyOnClose: false,
              "onUpdate:open": (v: boolean) => (open.value = v),
            },
            {
              default: () =>
                h("input", {
                  class: "keep",
                  value: text.value,
                  onInput: (event: Event) => {
                    text.value = (event.target as HTMLInputElement).value;
                  },
                }),
            },
          );
      },
    });
    track(mount(Host, { attachTo: document.body }));
    await settle();

    const input = document.body.querySelector<HTMLInputElement>(".keep")!;
    input.value = "草稿";
    input.dispatchEvent(new Event("input"));
    await settle();

    open.value = false;
    await waitExit();
    await settle();
    open.value = true;
    await settle();

    expect(document.body.querySelector<HTMLInputElement>(".keep")?.value).toBe("草稿");
  });
});

describe("UiModal 无障碍与档位", () => {
  it("description 接进 aria-describedby，没有时不渲染该属性", async () => {
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "T", description: "一句说明", okText: "好" },
        attachTo: document.body,
      }),
    );
    await settle();
    const dialog = document.body.querySelector("dialog.modal")!;
    const id = dialog.getAttribute("aria-describedby");
    expect(id).toBeTruthy();
    expect(document.getElementById(id!)?.textContent).toContain("一句说明");

    mounted.pop()?.unmount();
    document.body.innerHTML = "";

    track(
      mount(UiModal, {
        props: { open: true, title: "T", okText: "好" },
        attachTo: document.body,
      }),
    );
    await settle();
    expect(
      document.body.querySelector("dialog.modal")?.hasAttribute("aria-describedby"),
    ).toBe(false);
  });

  it("size 落到 modal--<size> 类上", async () => {
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "T", size: "lg", okText: "好" },
        attachTo: document.body,
      }),
    );
    await settle();
    expect(document.body.querySelector("dialog.modal")!.className).toContain("modal--lg");
  });
});

describe("UiModal 滚动锁", () => {
  it("打开时加锁，关闭后解锁", async () => {
    polyfillDialog();
    const open = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(UiModal, {
            open: open.value,
            title: "T",
            okText: "好",
            "onUpdate:open": (v: boolean) => (open.value = v),
          });
      },
    });
    track(mount(Host, { attachTo: document.body }));
    await settle();
    const before = getScrollLockCount();

    open.value = true;
    await settle();
    expect(getScrollLockCount()).toBe(before + 1);

    open.value = false;
    await waitExit();
    await settle();
    expect(getScrollLockCount()).toBe(before);
  });
});

describe("UiModal 嵌套上限", () => {
  it("第三层不会打开", async () => {
    polyfillDialog();
    const a = ref(true);
    const b = ref(true);
    const c = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h(UiModal, { open: a.value, title: "A", okText: "好" }, {
              default: () =>
                h(UiModal, { open: b.value, title: "B", okText: "好" }, {
                  default: () =>
                    h(UiModal, { open: c.value, title: "C", okText: "好" }, {
                      default: () => "第三层内容",
                    }),
                }),
            }),
          ]);
      },
    });
    track(mount(Host, { attachTo: document.body }));
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 50));
    await settle();

    const opened = document.body.querySelectorAll<HTMLDialogElement>("dialog.modal[open]");
    expect(opened.length).toBe(2);
  });
});
