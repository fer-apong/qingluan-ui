import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiPopover from "../components/UiPopover.vue";
import type { PopoverEntry } from "../components/UiPopover.vue";

/* ============================================================
   UiPopover 的数据驱动菜单与触发器元素
   ------------------------------------------------------------
   定位、翻转、动画是布局行为，happy-dom 算不出来 —— 那些由浏览器
   实测覆盖。这里守的是结构与交互：

     · items 渲染成菜单项 / 分隔线 / 分组
     · 图标列：任一项有图标时，所有项都留图标位（对齐的前提）
     · 禁用项不可点、不参与方向键
     · href 渲染成 <a>，且不禁用
     · 触发器 as=div 时不再产生嵌套 <button>
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

function stubRaf() {
  let id = 0;
  globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
    id += 1;
    cb(0);
    return id;
  }) as typeof requestAnimationFrame;
  globalThis.cancelAnimationFrame = (() => {}) as typeof cancelAnimationFrame;
}

async function settle(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

/** 打开面板（触发器默认是 button） */
async function openPanel(wrapper: VueWrapper): Promise<void> {
  await wrapper.get("button").trigger("click");
  await settle();
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("UiPopover items 渲染", () => {
  const ITEMS: PopoverEntry[] = [
    { key: "edit", label: "编辑", icon: "pencil" },
    { key: "dup", label: "复制", icon: "copy", disabled: true },
    { type: "divider" },
    { key: "docs", label: "文档", icon: "external-link", href: "/docs" },
    { key: "del", label: "删除", icon: "trash", danger: true },
  ];

  it("渲染项、分隔线，并自动带上 role=menu", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { items: ITEMS },
        slots: { trigger: () => "更多" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);

    const panel = document.body.querySelector('[role="menu"]');
    expect(panel).not.toBeNull();
    expect(panel!.className).toContain("dropdown__panel");
    expect(document.body.querySelectorAll('[role="menuitem"]').length).toBe(4);
    expect(document.body.querySelectorAll('[role="separator"]').length).toBe(1);
  });

  it("任一项有图标时，所有项都留图标位（对齐前提）", async () => {
    stubRaf();
    const mixed: PopoverEntry[] = [
      { key: "a", label: "有图标", icon: "star" },
      { key: "b", label: "没图标" },
    ];
    const wrapper = track(
      mount(UiPopover, {
        props: { items: mixed },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);

    /* 两个项都应有 .dropdown__icon 占位，但只有第一个有 svg */
    const icons = document.body.querySelectorAll(".dropdown__item .dropdown__icon");
    expect(icons.length).toBe(2);
    expect(icons[0]!.querySelector("svg")).not.toBeNull();
    expect(icons[1]!.querySelector("svg")).toBeNull();
  });

  it("全都带图标时也留图标位", async () => {
    stubRaf();
    const all: PopoverEntry[] = [
      { key: "a", label: "一", icon: "star" },
      { key: "b", label: "二", icon: "heart" },
    ];
    const wrapper = track(
      mount(UiPopover, {
        props: { items: all },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);
    expect(document.body.querySelectorAll(".dropdown__icon svg").length).toBe(2);
  });

  it("全都没有图标时不渲染图标列（不留无意义的空位）", async () => {
    stubRaf();
    const none: PopoverEntry[] = [
      { key: "a", label: "一" },
      { key: "b", label: "二" },
    ];
    const wrapper = track(
      mount(UiPopover, {
        props: { items: none },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);
    expect(document.body.querySelectorAll(".dropdown__icon").length).toBe(0);
  });

  it("href 项渲染成 <a>，其余是 <button>", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { items: ITEMS },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);

    const link = document.body.querySelector<HTMLAnchorElement>('a[href="/docs"]');
    expect(link).not.toBeNull();
    expect(link!.getAttribute("role")).toBe("menuitem");
    expect(link!.hasAttribute("disabled")).toBe(false);
    /* 非链接项是 button */
    expect(document.body.querySelector('button[role="menuitem"]')).not.toBeNull();
  });

  it("危险项带 dropdown__item--danger", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { items: ITEMS },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);
    expect(document.body.querySelectorAll(".dropdown__item--danger").length).toBe(1);
  });

  it("分组渲染 role=group 与组名", async () => {
    stubRaf();
    const grouped: PopoverEntry[] = [
      {
        type: "group",
        key: "g1",
        label: "基础操作",
        items: [
          { key: "a", label: "编辑" },
          { key: "b", label: "复制" },
        ],
      },
    ];
    const wrapper = track(
      mount(UiPopover, {
        props: { items: grouped },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);

    const group = document.body.querySelector('[role="group"]');
    expect(group).not.toBeNull();
    expect(group!.getAttribute("aria-label")).toBe("基础操作");
    expect(group!.querySelectorAll('[role="menuitem"]').length).toBe(2);
  });
});

describe("UiPopover 菜单交互", () => {
  const ITEMS: PopoverEntry[] = [
    { key: "edit", label: "编辑" },
    { key: "dup", label: "复制", disabled: true },
    { key: "del", label: "删除" },
  ];

  it("点菜单项发 select 并关闭", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { items: ITEMS },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);

    const first = document.body.querySelector<HTMLButtonElement>('[role="menuitem"]')!;
    first.click();
    await settle();

    expect(wrapper.emitted("select")?.[0]?.[0]).toBe("edit");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([false]);
  });

  it("点禁用项不发 select、不关闭", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { items: ITEMS },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);

    const disabled = document.body.querySelector<HTMLButtonElement>(
      '[role="menuitem"][aria-disabled="true"]',
    )!;
    expect(disabled.disabled).toBe(true);

    disabled.click();
    await settle();
    expect(wrapper.emitted("select")).toBeFalsy();
  });

  it("禁用项不参与方向键导航", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { items: ITEMS },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);

    const panel = document.body.querySelector<HTMLElement>('[role="menu"]')!;
    /* 打开后焦点在第一项 */
    expect(document.activeElement?.textContent?.trim()).toBe("编辑");

    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await settle();
    /* 跳过禁用项，直接到「删除」 */
    expect(document.activeElement?.textContent?.trim()).toBe("删除");
  });

  it("插槽模式（不传 items）仍然可用，且点 menuitem 会关闭", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { role: "menu" },
        slots: {
          trigger: () => "菜单",
          default: () => h("button", { role: "menuitem", class: "dropdown__item" }, "自定义项"),
        },
        attachTo: document.body,
      }),
    );
    await openPanel(wrapper);

    const item = document.body.querySelector<HTMLButtonElement>('[role="menuitem"]')!;
    expect(item).not.toBeNull();
    item.click();
    await settle();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([false]);
  });
});

describe("UiPopover 触发器元素", () => {
  it("默认触发器是 button，type=button", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        slots: { trigger: () => "x", default: () => "面板" },
        attachTo: document.body,
      }),
    );
    const trigger = wrapper.get("button");
    expect(trigger.attributes("type")).toBe("button");
    /* button 上不该再补 role="button" —— 原生语义已经够了 */
    expect(trigger.attributes("role")).toBeUndefined();
  });

  it("as=div 时触发器是 div，带 role/tabindex，且不产生嵌套 button", async () => {
    stubRaf();
    /* 这条守的是真实存在的 bug：UiMultiSelect 的触发器里还有
       「移除标签」的 <button>，套在 <button> 里就是非法 HTML。 */
    const wrapper = track(
      mount(UiPopover, {
        props: { as: "div" },
        slots: {
          trigger: () =>
            h("span", null, [
              "标签",
              h("button", { type: "button", class: "tag__remove" }, "×"),
            ]),
          default: () => "面板",
        },
        attachTo: document.body,
      }),
    );

    const trigger = wrapper.get("div[role='button']");
    expect(trigger.attributes("tabindex")).toBe("0");
    expect(trigger.find("button.tag__remove").exists()).toBe(true);
    /* 触发器元素本身不能是 button */
    expect(trigger.element.tagName).toBe("DIV");
    /* 整个面板里不能出现 button 套 button */
    expect(document.body.querySelector("button button")).toBeNull();
  });

  it("as=div 时 Enter 与 Space 都能打开", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { as: "div" },
        slots: { trigger: () => "x", default: () => "面板" },
        attachTo: document.body,
      }),
    );
    const trigger = wrapper.get("div[role='button']");

    await trigger.trigger("keydown", { key: "Enter" });
    await settle();
    expect(trigger.attributes("aria-expanded")).toBe("true");

    await trigger.trigger("keydown", { key: "Enter" });
    await settle();
    expect(trigger.attributes("aria-expanded")).toBe("false");

    await trigger.trigger("keydown", { key: " " });
    await settle();
    expect(trigger.attributes("aria-expanded")).toBe("true");
  });

  it("disabled 时点击不打开", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { disabled: true },
        slots: { trigger: () => "x", default: () => "面板" },
        attachTo: document.body,
      }),
    );
    await wrapper.get("button").trigger("click");
    await settle();
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("false");
  });
});

describe("UiPopover 无障碍属性", () => {
  it("items 模式下触发器带 aria-haspopup=menu", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { items: [{ key: "a", label: "一" }] },
        slots: { trigger: () => "x" },
        attachTo: document.body,
      }),
    );
    expect(wrapper.get("button").attributes("aria-haspopup")).toBe("menu");
  });

  it("role=dialog 时 aria-haspopup=dialog", async () => {
    stubRaf();
    const wrapper = track(
      mount(UiPopover, {
        props: { role: "dialog" },
        slots: { trigger: () => "x", default: () => "面板" },
        attachTo: document.body,
      }),
    );
    expect(wrapper.get("button").attributes("aria-haspopup")).toBe("dialog");
  });
});
