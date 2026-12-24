import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiCommandPalette from "../components/UiCommandPalette.vue";
import type { CommandPaletteGroup } from "../components/UiCommandPalette.vue";

/* ============================================================
   UiCommandPalette 的能力
   ------------------------------------------------------------
   守「不用真浏览器也能证明的部分」：过滤、键盘导航、aria、
   开关语义、事件。视觉（20vh 落位、浅染选中、动画）由浏览器
   实测覆盖 —— happy-dom 没有布局。

   ⚠️ 面板 Teleport 到 body，VTU 的 wrapper 搜不到 —— 一律走
      document.body.querySelector（与 modal.spec 同口径）。
   ⚠️ 每个用例都要 unmount：Teleport 锚点被清掉后，还活着的
      实例会在下一次更新时崩。
   ⚠️ 关闭要等退场动画的超时兜底（happy-dom 不派发 animationend），
      「关 → 开」的用例等 450ms。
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

const GROUPS: CommandPaletteGroup[] = [
  {
    id: "pages",
    label: "页面",
    items: [
      { id: "home", label: "开始使用", icon: "home" },
      /* current 与 disabled 都是「置灰不可选」：键盘导航跳过、Enter 落空 */
      { id: "colors", label: "颜色", icon: "palette", current: true },
      { id: "audit", label: "审计", icon: "shield", disabled: true },
    ],
  },
  {
    id: "actions",
    label: "动作",
    items: [
      { id: "theme-light", label: "浅色主题", keywords: "light theme" },
      { id: "theme-dark", label: "深色主题", keywords: "dark theme" },
    ],
  },
];

function mountPalette(props: Record<string, unknown> = {}): VueWrapper {
  return track(
    mount(UiCommandPalette, {
      props: { open: false, groups: GROUPS, ...props },
      attachTo: document.body,
    }),
  );
}

const dlg = () =>
  document.body.querySelector<HTMLDialogElement>("dialog.command-palette")!;
const inputEl = () =>
  document.body.querySelector<HTMLInputElement>(".command-palette__input")!;
const opts = () => [...document.body.querySelectorAll<HTMLElement>('[role="option"]')];
const byText = (text: string) =>
  opts().find((o) => o.textContent?.trim() === text)!;
const activeId = () => inputEl().getAttribute("aria-activedescendant") ?? "";

/** 原生键盘事件：@keydown 是原生监听，dispatch 即达 */
function pressKey(key: string): void {
  inputEl().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
}

/** 原生输入：v-model 靠 input 事件同步 */
function typeQuery(text: string): void {
  inputEl().value = text;
  inputEl().dispatchEvent(new Event("input", { bubbles: true }));
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("UiCommandPalette 渲染与 aria", () => {
  it("打开后渲染分组、标题、图标，输入框是 combobox 且指向第一个可选中项", async () => {
    polyfillDialog();
    const wrapper = mountPalette({ open: true });
    await settle();

    expect(dlg().open).toBe(true);
    expect(opts()).toHaveLength(5);
    expect(dlg().textContent).toContain("页面");
    expect(dlg().textContent).toContain("动作");

    const listbox = document.body.querySelector('[role="listbox"]')!;
    expect(inputEl().getAttribute("aria-controls")).toBe(listbox.id);
    /* 首个可选中项是 home —— colors 是当前页、audit 无权限，都跳过 */
    expect(activeId()).toBe(opts()[0]!.id);
  });

  it("关闭态 dialog 不打开（top-layer 不存在，不挡页面）", () => {
    polyfillDialog();
    mountPalette();
    expect(dlg().open).toBe(false);
  });

  it('当前页项置灰且 aria-current="page"，无权限项 aria-disabled', async () => {
    polyfillDialog();
    mountPalette({ open: true });
    await settle();

    const colors = byText("颜色");
    expect(colors.getAttribute("aria-current")).toBe("page");
    expect(colors.getAttribute("aria-disabled")).toBe("true");
    expect(colors.className).toContain("command-palette__option--disabled");

    const audit = byText("审计");
    expect(audit.getAttribute("aria-disabled")).toBe("true");
    expect(audit.getAttribute("aria-current")).toBeNull();
  });
});

describe("UiCommandPalette 过滤", () => {
  it("按 label 子串过滤（不区分大小写），无匹配的组整组隐藏", async () => {
    polyfillDialog();
    mountPalette({ open: true });
    await settle();

    typeQuery("浅");
    await settle();

    expect(opts()).toHaveLength(1);
    expect(opts()[0]!.textContent?.trim()).toBe("浅色主题");
    expect(dlg().textContent).not.toContain("页面");
  });

  it("keywords 参与匹配但不可见", async () => {
    polyfillDialog();
    mountPalette({ open: true });
    await settle();

    typeQuery("light");
    await settle();
    expect(opts()).toHaveLength(1);
    expect(opts()[0]!.textContent?.trim()).toBe("浅色主题");
  });

  it("全部不匹配时空态可播报（role=status），列表里没有选项", async () => {
    polyfillDialog();
    mountPalette({ open: true });
    await settle();

    typeQuery("不存在的页");
    await settle();

    expect(opts()).toHaveLength(0);
    const empty = document.body.querySelector('[role="status"]');
    expect(empty?.textContent?.trim()).toBe("没有匹配的结果");
  });
});

describe("UiCommandPalette 键盘", () => {
  it("ArrowDown 跳过禁用项并在末尾循环回首个", async () => {
    polyfillDialog();
    mountPalette({ open: true });
    await settle();

    /* 首个活动项是 home；↓ 跳过 colors/audit 落到 theme-light */
    pressKey("ArrowDown");
    await settle();
    expect(activeId()).toBe(opts()[3]!.id);

    pressKey("ArrowDown");
    await settle();
    expect(activeId()).toBe(opts()[4]!.id);

    /* 循环：从最后一项回到第一项 */
    pressKey("ArrowDown");
    await settle();
    expect(activeId()).toBe(opts()[0]!.id);
  });

  it("ArrowUp 从首项循环到末项", async () => {
    polyfillDialog();
    mountPalette({ open: true });
    await settle();

    pressKey("ArrowUp");
    await settle();
    expect(activeId()).toBe(opts()[4]!.id);
  });

  it("Enter 选中活动项并请求关闭", async () => {
    polyfillDialog();
    const wrapper = mountPalette({ open: true });
    await settle();

    pressKey("ArrowDown");
    await settle();
    pressKey("Enter");
    await settle();

    const selected = wrapper.emitted("select");
    expect(selected).toHaveLength(1);
    expect((selected![0]![0] as { id: string }).id).toBe("theme-light");
    expect(wrapper.emitted("update:open")!.at(-1)).toEqual([false]);
  });

  it("过滤后只剩禁用项时无可选中项，Enter 落空", async () => {
    polyfillDialog();
    const wrapper = mountPalette({ open: true });
    await settle();

    typeQuery("颜色");
    await settle();
    expect(activeId()).toBe("");

    pressKey("Enter");
    await settle();
    expect(wrapper.emitted("select")).toBeUndefined();
  });
});

describe("UiCommandPalette 指针与开关", () => {
  it("点击选项即选中并关闭；悬停禁用项不夺走活动项", async () => {
    polyfillDialog();
    const wrapper = mountPalette({ open: true });
    await settle();

    byText("审计").dispatchEvent(new Event("pointerenter"));
    await settle();
    expect(activeId()).toBe(opts()[0]!.id);

    byText("深色主题").dispatchEvent(new Event("pointerenter"));
    await settle();
    expect(activeId()).toBe(byText("深色主题").id);

    byText("深色主题").click();
    await settle();
    const selected = wrapper.emitted("select");
    expect((selected![0]![0] as { id: string }).id).toBe("theme-dark");
    expect(wrapper.emitted("update:open")!.at(-1)).toEqual([false]);
  });

  it("Esc 关闭、退场后 dialog 收起；重开时查询已清空、焦点在输入框", async () => {
    polyfillDialog();
    const wrapper = mountPalette({ open: true });
    await settle();

    typeQuery("主题");
    dlg().dispatchEvent(new Event("cancel", { bubbles: true }));
    expect(wrapper.emitted("update:open")!.at(-1)).toEqual([false]);

    await wrapper.setProps({ open: false });
    await waitExit();
    expect(dlg().open).toBe(false);

    await wrapper.setProps({ open: true });
    await settle();
    expect(inputEl().value).toBe("");
    expect(document.activeElement).toBe(inputEl());
  });

  it("关闭后焦点还原到打开前的元素", async () => {
    polyfillDialog();
    const wrapper = mountPalette();
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    await wrapper.setProps({ open: true });
    await settle();
    await wrapper.setProps({ open: false });
    await waitExit();

    expect(document.activeElement).toBe(trigger);
  });

  it("重复的 item.id 在打开时明确告警，不静默", async () => {
    polyfillDialog();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const dup: CommandPaletteGroup[] = [
      { id: "g", items: [{ id: "x", label: "甲" }, { id: "x", label: "乙" }] },
    ];
    mountPalette({ open: true, groups: dup });
    await settle();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("重复的 item.id"));
    warn.mockRestore();
  });
});
