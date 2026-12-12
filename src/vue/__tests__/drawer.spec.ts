import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiDrawer from "../components/UiDrawer.vue";

/* ============================================================
   UiDrawer 的能力
   ------------------------------------------------------------
   抽屉与对话框同源，但**默认值不同**：`destroyOnClose` 默认 false
   （关掉再开要保留筛选条件）。这条差异是刻意的，用一条用例钉住，
   防止以后「统一一下」把它改掉。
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

function waitExit(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 550));
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("UiDrawer 底部按钮", () => {
  it("默认不渲染底部（抽屉的动作因场景而异）", async () => {
    polyfillDialog();
    track(
      mount(UiDrawer, {
        props: { open: true, title: "筛选" },
        attachTo: document.body,
      }),
    );
    await settle();
    expect(document.body.querySelector(".drawer__foot")).toBeNull();
  });

  it("只传 #footer 插槽、不传 okText 时也要渲染底部", async () => {
    /* 这条钉住一个真发生过的 bug：hasFooter 只认 okText / cancelText，
       用插槽画底部的调用方得到的是一个完全不渲染的底部 ——
       按钮消失且没有任何报错。 */
    polyfillDialog();
    track(
      mount(UiDrawer, {
        props: { open: true, title: "T" },
        slots: {
          footer: () => h("button", { class: "my-apply" }, "应用筛选"),
        },
        attachTo: document.body,
      }),
    );
    await settle();
    expect(document.body.querySelector(".drawer__foot")).not.toBeNull();
    expect(document.body.querySelector(".drawer__foot .my-apply")).not.toBeNull();
  });

  it("传了 okText / cancelText 才渲染", async () => {
    polyfillDialog();
    track(
      mount(UiDrawer, {
        props: { open: true, title: "筛选", okText: "应用", cancelText: "重置" },
        attachTo: document.body,
      }),
    );
    await settle();
    const buttons = [...document.body.querySelectorAll(".drawer__foot .btn")];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(["重置", "应用"]);
  });
});

describe("UiDrawer 提交锁定", () => {
  it("okLoading 为真时取消与关闭按钮禁用，Esc 不关", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiDrawer, {
        props: { open: true, title: "T", okText: "应用", cancelText: "取消", okLoading: true },
        attachTo: document.body,
      }),
    );
    await settle();

    const cancel = document.body.querySelector<HTMLButtonElement>(".drawer__foot .btn--outline");
    const closeBtn = document.body.querySelector<HTMLButtonElement>(".drawer__head button");
    expect(cancel?.disabled).toBe(true);
    expect(closeBtn?.disabled).toBe(true);
    expect(document.body.querySelector(".drawer")?.getAttribute("aria-busy")).toBe("true");

    const dialog = document.body.querySelector<HTMLDialogElement>("dialog.drawer")!;
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    await settle();
    expect(wrapper.emitted("update:open")).toBeFalsy();
  });
});

describe("UiDrawer beforeClose", () => {
  it("返回 false 时拦住", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiDrawer, {
        props: { open: true, title: "T", okText: "应用", cancelText: "取消", beforeClose: () => false },
        attachTo: document.body,
      }),
    );
    await settle();

    document.body.querySelector<HTMLButtonElement>(".drawer__foot .btn--outline")!.click();
    await settle();
    await settle();
    expect(wrapper.emitted("update:open")).toBeFalsy();
  });
});

describe("UiDrawer 销毁策略", () => {
  it("destroyOnClose 默认 false：关掉再开保留内容与输入值", async () => {
    polyfillDialog();
    const open = ref(true);
    const text = ref("");
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            UiDrawer,
            {
              open: open.value,
              title: "T",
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
    input.value = "筛选草稿";
    input.dispatchEvent(new Event("input"));
    await settle();

    open.value = false;
    await waitExit();
    await settle();
    open.value = true;
    await settle();

    expect(document.body.querySelector<HTMLInputElement>(".keep")?.value).toBe("筛选草稿");
  });

  it("显式传 true 时才销毁", async () => {
    polyfillDialog();
    const open = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            UiDrawer,
            {
              open: open.value,
              title: "T",
              destroyOnClose: true,
              "onUpdate:open": (v: boolean) => (open.value = v),
            },
            { default: () => h("div", { class: "gone" }, "内容") },
          );
      },
    });
    track(mount(Host, { attachTo: document.body }));
    await settle();
    expect(document.body.querySelector(".gone")).not.toBeNull();

    open.value = false;
    await waitExit();
    await settle();
    expect(document.body.querySelector(".gone")).toBeNull();
  });
});

describe("UiDrawer 尺寸与方向", () => {
  it("size 与 side 落到类名上", async () => {
    polyfillDialog();
    track(
      mount(UiDrawer, {
        props: { open: true, title: "T", size: "lg", side: "left" },
        attachTo: document.body,
      }),
    );
    await settle();
    const cls = document.body.querySelector("dialog.drawer")!.className;
    expect(cls).toContain("drawer--lg");
    expect(cls).toContain("drawer--left");
  });
});

describe("UiDrawer 无障碍", () => {
  it("description 接进 aria-describedby", async () => {
    polyfillDialog();
    track(
      mount(UiDrawer, {
        props: { open: true, title: "T", description: "一句说明" },
        attachTo: document.body,
      }),
    );
    await settle();
    const id = document.body.querySelector("dialog.drawer")!.getAttribute("aria-describedby");
    expect(id).toBeTruthy();
    expect(document.getElementById(id!)?.textContent).toContain("一句说明");
  });
});

describe("UiDrawer 桌面档位（admin 加深批次）", () => {
  it("xl 档落到类名上", async () => {
    polyfillDialog();
    track(
      mount(UiDrawer, {
        props: { open: true, title: "T", size: "xl" },
        attachTo: document.body,
      }),
    );
    await settle();
    expect(document.body.querySelector("dialog.drawer")!.className).toContain("drawer--xl");
  });
});
