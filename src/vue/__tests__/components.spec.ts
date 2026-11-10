import { describe, expect, it, vi, afterEach } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiModal from "../components/UiModal.vue";
import UiPopover from "../components/UiPopover.vue";
import UiIconButton from "../components/UiIconButton.vue";
import { useToast, __resetToasts } from "../composables/useToast";

/* ============================================================
   组件测试的清理约定
   ─────────────────────────────────────────────────────────
   ⚠️ 必须 unmount()，不能只用 document.body.innerHTML = ""。
   组件如果还活着，Teleport 的锚点被移走后，下一次响应式更新
   会尝试向 null 插入节点 —— 表现为「Unhandled Rejection」，
   而且事件监听不会解除，跨用例互相干扰。

   这里用 afterEach 统一收集并卸载。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

/* happy-dom 没有实现 <dialog> 的 showModal/close，补一个最小实现。
   真实浏览器里这两个方法是原生的，组件依赖的是标准行为。 */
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

function stubRaf() {
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 0;
  });
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("UiModal", () => {
  it("open 为 true 时调用 showModal 并渲染到 body", async () => {
    polyfillDialog();
    const open = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            UiModal,
            { open: open.value, title: "标题", "onUpdate:open": (v: boolean) => (open.value = v) },
            { default: () => "正文内容" },
          );
      },
    });
    track(mount(Host, { attachTo: document.body }));

    open.value = true;
    await nextTick();
    await nextTick();
    await nextTick();

    const dialog = document.body.querySelector("dialog.modal");
    expect(dialog).not.toBeNull();
    expect(dialog!.open).toBe(true);
    expect(dialog!.textContent).toContain("正文内容");
  });

  it("标题通过 aria-labelledby 关联", async () => {
    polyfillDialog();
    track(
      mount(UiModal, {
        props: { open: true, title: "确认删除" },
        attachTo: document.body,
      }),
    );
    await nextTick();
    await nextTick();

    const dialog = document.body.querySelector("dialog.modal")!;
    const labelledBy = dialog.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const titleEl = document.getElementById(labelledBy!);
    expect(titleEl?.textContent).toContain("确认删除");
  });

  it("关闭按钮触发 update:open", async () => {
    polyfillDialog();
    const wrapper = track(
      mount(UiModal, {
        props: { open: true, title: "标题" },
        attachTo: document.body,
      }),
    );
    await nextTick();
    await nextTick();

    const closeBtn = document.body.querySelector<HTMLButtonElement>(".modal .icon-btn");
    expect(closeBtn).not.toBeNull();
    closeBtn!.click();
    await nextTick();

    expect(wrapper.emitted("update:open")).toBeTruthy();
    expect(wrapper.emitted("update:open")![0]).toEqual([false]);
  });
});

describe("UiPopover", () => {
  it("点击触发器展开面板并设置 aria-expanded", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { role: "menu" },
        slots: {
          trigger: () => "打开菜单",
          default: () => h("div", { role: "menuitem", tabindex: "-1" }, "项目一"),
        },
        attachTo: document.body,
      }),
    );

    const trigger = wrapper.get("button");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.attributes("aria-haspopup")).toBe("menu");

    await trigger.trigger("click");
    await nextTick();
    await nextTick();

    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();
  });

  it("透传属性落到触发器按钮上", () => {
    stubRaf();
    /* 组件有 button 与 Teleport 两个根节点，Vue 的自动透传在 fragment 根上
       会失效并打警告。这条测试锁住显式 v-bind="$attrs" + inheritAttrs: false：
       文档里的「给 UiPopover 加 .select 当下拉触发器」依赖它。 */
    const wrapper = track(
      mount(UiPopover, {
        attrs: { class: "select", "data-test": "trigger" },
        slots: {
          trigger: () => "笔记",
          default: () => h("div", "面板内容"),
        },
        attachTo: document.body,
      }),
    );

    const trigger = wrapper.get("button");
    expect(trigger.classes()).toContain("select");
    expect(trigger.attributes("data-test")).toBe("trigger");
    expect(trigger.attributes("aria-expanded")).toBe("false");
  });

  it("按 Esc 关闭", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { role: "menu" },
        slots: {
          trigger: () => "打开",
          default: () => h("div", { role: "menuitem", tabindex: "-1" }, "项目"),
        },
        attachTo: document.body,
      }),
    );

    await wrapper.get("button").trigger("click");
    await nextTick();
    await nextTick();
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("true");

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    await nextTick();

    expect(wrapper.get("button").attributes("aria-expanded")).toBe("false");
  });

  it("点击外部关闭", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { role: "menu" },
        slots: {
          trigger: () => "打开",
          default: () => h("div", { role: "menuitem", tabindex: "-1" }, "项目"),
        },
        attachTo: document.body,
      }),
    );

    await wrapper.get("button").trigger("click");
    await nextTick();
    await nextTick();

    const outside = document.createElement("div");
    document.body.appendChild(outside);
    outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await nextTick();
    await nextTick();

    expect(wrapper.get("button").attributes("aria-expanded")).toBe("false");
  });
});

describe("UiIconButton", () => {
  it("默认 type 是 button，避免在表单里误提交", () => {
    const wrapper = track(
      mount(UiIconButton, { props: { icon: "search", label: "搜索" }, attachTo: document.body }),
    );
    expect(wrapper.get("button").attributes("type")).toBe("button");
  });

  it("label 写进 aria-label —— 纯图标按钮的可访问名称只能来自这里", () => {
    const wrapper = track(
      mount(UiIconButton, { props: { icon: "trash", label: "删除这条记录" }, attachTo: document.body }),
    );
    expect(wrapper.get("button").attributes("aria-label")).toBe("删除这条记录");
  });

  it("图标恒为 20px，size 只改按钮盒子", () => {
    const md = track(mount(UiIconButton, { props: { icon: "search", label: "搜索" }, attachTo: document.body }));
    const sm = track(
      mount(UiIconButton, { props: { icon: "search", label: "搜索", size: "sm" }, attachTo: document.body }),
    );
    expect(md.get("svg").classes()).toContain("icon--20");
    expect(sm.get("svg").classes()).toContain("icon--20");
    expect(sm.get("button").classes()).toContain("icon-btn--sm");
  });

  it("tone=danger 加对应类；disabled 时原生 disabled 生效且点击不触发", async () => {
    const onClick = vi.fn();
    const wrapper = track(
      mount(UiIconButton, {
        props: { icon: "trash", label: "删除", tone: "danger", disabled: true },
        attrs: { onClick },
        attachTo: document.body,
      }),
    );
    const btn = wrapper.get("button");
    expect(btn.classes()).toContain("icon-btn--danger");
    expect(btn.attributes("disabled")).toBeDefined();
    await btn.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
  });

  /* filled 的默认值必须是 undefined。写成 false 会覆盖 UiIcon 的自动判断，
     让 9 个 -filled 与 71 个品牌 logo 全被按描边渲染 —— 多出一圈边，
     而页面上看不出「配置错了」。 */
  it("实心与品牌图标自动按填充渲染，线性图标不受影响", () => {
    const line = track(
      mount(UiIconButton, { props: { icon: "search", label: "搜索" }, attachTo: document.body }),
    );
    const solid = track(
      mount(UiIconButton, { props: { icon: "star-filled", label: "收藏" }, attachTo: document.body }),
    );
    const brandIcon = track(
      mount(UiIconButton, { props: { icon: "github", label: "GitHub", brand: true }, attachTo: document.body }),
    );

    expect(line.get("svg").classes()).not.toContain("icon--filled");
    expect(solid.get("svg").classes()).toContain("icon--filled");
    expect(brandIcon.get("svg").classes()).toContain("icon--filled");
  });

  it("显式传 filled=false 时仍能强制关掉填充", () => {
    const wrapper = track(
      mount(UiIconButton, {
        props: { icon: "star-filled", label: "收藏", filled: false },
        attachTo: document.body,
      }),
    );
    expect(wrapper.get("svg").classes()).not.toContain("icon--filled");
  });

  it("title 与 label 同源；传 title 时以 title 为准", () => {
    const same = track(
      mount(UiIconButton, { props: { icon: "star", label: "收藏" }, attachTo: document.body }),
    );
    expect(same.get("button").attributes("title")).toBe("收藏");

    const override = track(
      mount(UiIconButton, {
        props: { icon: "star", label: "收藏", title: "取消收藏" },
        attachTo: document.body,
      }),
    );
    expect(override.get("button").attributes("title")).toBe("取消收藏");
    /* aria-label 不受 title 影响 */
    expect(override.get("button").attributes("aria-label")).toBe("收藏");
  });

  /* 切换型按钮靠 aria-pressed 表达状态。属性透传必须通，
     否则使用方没法做「收藏 / 已收藏」这类按钮。 */
  it("aria-pressed 透传到 <button>，布尔值渲染成 true/false", () => {
    const on = track(
      mount(UiIconButton, {
        props: { icon: "star", label: "取消收藏" },
        attrs: { "aria-pressed": true },
        attachTo: document.body,
      }),
    );
    expect(on.get("button").attributes("aria-pressed")).toBe("true");

    const off = track(
      mount(UiIconButton, {
        props: { icon: "star", label: "收藏" },
        attrs: { "aria-pressed": false },
        attachTo: document.body,
      }),
    );
    expect(off.get("button").attributes("aria-pressed")).toBe("false");
  });
});

describe("useToast", () => {
  afterEach(() => {
    __resetToasts();
  });

  it("推入后可读到内容", () => {
    const toast = useToast();
    toast.success("已保存");
    expect(toast.items.value).toHaveLength(1);
    expect(toast.items.value[0]?.message).toBe("已保存");
    expect(toast.items.value[0]?.tone).toBe("success");
  });

  it("超过 3 条时移除最早的", () => {
    const toast = useToast();
    toast.info("一");
    toast.info("二");
    toast.info("三");
    toast.info("四");
    expect(toast.items.value).toHaveLength(3);
    expect(toast.items.value[0]?.message).toBe("二");
    expect(toast.items.value[2]?.message).toBe("四");
  });

  it("dismiss 可以移除指定项", () => {
    const toast = useToast();
    const id = toast.show("临时");
    expect(toast.items.value).toHaveLength(1);
    toast.dismiss(id);
    expect(toast.items.value).toHaveLength(0);
  });
});
