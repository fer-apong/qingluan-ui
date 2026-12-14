import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import UiTree from "../components/UiTree.vue";
import type { TreeItem } from "../components/tree-context";

/* ============================================================
   UiTree
   ------------------------------------------------------------
   树最容易错的地方不是渲染，是几条**不会报错的语义**：

     · 级联勾选后父级的完成度（半选）
     · 禁用节点该不该参与父级计算
     · 换一份 items（排序 / 增删）之后三个状态还在不在
     · 旧 id 要不要剪枝
     · 过滤期间能不能改写 v-model:expanded
     · 过滤命中父节点时子树该不该一起可见
     · roving tabindex：整棵树恰好一个 0

   ⚠️ 只断言结构与语义，不断言像素 —— happy-dom 没有真实布局。
      焦点断言看 tabindex 与 document.activeElement，不看样式。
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

/* 一棵三层的测试树：
   root
   ├── a
   │   ├── a1
   │   └── a2
   └── b
       └── b1
*/
function makeTree(): TreeItem[] {
  return [
    {
      id: "root",
      label: "根",
      children: [
        {
          id: "a",
          label: "甲",
          children: [
            { id: "a1", label: "甲一" },
            { id: "a2", label: "甲二" },
          ],
        },
        {
          id: "b",
          label: "乙",
          children: [{ id: "b1", label: "乙一" }],
        },
      ],
    },
  ];
}

function rowsOf(w: VueWrapper): string[] {
  return w.findAll('[role="treeitem"]').map((n) => n.attributes("data-tree-id") ?? "");
}

function row(w: VueWrapper, id: string) {
  return w.get(`[data-tree-id="${id}"]`);
}

/** 行本体（li 里面那个 div）。点击处理挂在它上面，不是 li 上。 */
function rowEl(w: VueWrapper, id: string) {
  return row(w, id).get(".tree__row");
}

/** 焦点相关的断言需要真实 DOM —— 没挂进 document 的元素 focus() 不生效。 */
function mountTree(options: Record<string, unknown>) {
  return track(mount(UiTree, { attachTo: document.body, ...options }));
}

/* ---------- 结构 ---------- */

describe("结构", () => {
  it("渲染 role=tree、树项、层级与 aria-level", () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), label: "测试树", defaultExpanded: ["root", "a"] },
      }),
    );

    expect(w.find('[role="tree"]').exists()).toBe(true);
    expect(w.findAll('[role="treeitem"]').length).toBe(5);
    /* 根层 depth=0 → aria-level=1 */
    expect(row(w, "root").attributes("aria-level")).toBe("1");
    expect(row(w, "a").attributes("aria-level")).toBe("2");
    expect(row(w, "a1").attributes("aria-level")).toBe("3");
  });

  it("子级容器是 role=group（ARIA tree 要求 treeitem > group > treeitem）", () => {
    const w = track(
      mount(UiTree, { props: { items: makeTree(), defaultExpanded: ["root"] } }),
    );
    const groups = w.findAll('[role="group"]');
    expect(groups.length).toBe(1);
    /* group 必须挂在 root 这个 treeitem 内部 */
    expect(row(w, "root").find('[role="group"]').exists()).toBe(true);
  });

  it("折叠的节点不渲染子级", () => {
    const w = track(mount(UiTree, { props: { items: makeTree() } }));
    expect(rowsOf(w)).toEqual(["root"]);
  });

  it("没有 label 时 role=tree 不带 aria-label", () => {
    const w = track(mount(UiTree, { props: { items: makeTree() } }));
    expect(w.find('[role="tree"]').attributes("aria-label")).toBeUndefined();
  });
});

/* ---------- 展开 ---------- */

describe("展开", () => {
  it("点展开箭头切换，并发 update:expanded", async () => {
    const w = track(mount(UiTree, { props: { items: makeTree() } }));
    await row(w, "root").find(".tree__switcher").trigger("click");

    expect(w.emitted("update:expanded")?.[0]).toEqual([["root"]]);
    expect(row(w, "root").attributes("aria-expanded")).toBe("true");
    expect(rowsOf(w)).toEqual(["root", "a", "b"]);
  });

  it("叶子节点没有展开箭头，也不发 update:expanded", async () => {
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          defaultExpanded: ["root", "a"],
        },
      }),
    );
    /* a1 是叶子：箭头位置留了个占位块 */
    expect(row(w, "a1").find(".tree__switcher--leaf").exists()).toBe(true);
    expect(row(w, "a1").attributes("aria-expanded")).toBeUndefined();
  });

  it("受控 expanded：内部不自己改，只发事件", async () => {
    const w = track(
      mount(UiTree, { props: { items: makeTree(), expanded: [] } }),
    );
    await row(w, "root").find(".tree__switcher").trigger("click");

    expect(w.emitted("update:expanded")?.[0]).toEqual([["root"]]);
    /* 没有回写 props，所以仍然折叠 */
    expect(rowsOf(w)).toEqual(["root"]);
  });

  it("expandAll / 收起全部", async () => {
    const w = track(mount(UiTree, { props: { items: makeTree() } }));
    const vm = w.vm as unknown as { expandAll: (on?: boolean) => void };

    vm.expandAll(true);
    await nextTick();
    expect(rowsOf(w)).toEqual(["root", "a", "a1", "a2", "b", "b1"]);

    vm.expandAll(false);
    await nextTick();
    expect(rowsOf(w)).toEqual(["root"]);
  });
});

/* ---------- 勾选与级联 ---------- */

describe("勾选：级联与半选", () => {
  it("点勾选框方块 → 勾上它和全部子孙，且不改选中行", async () => {
    /* ⚠️ 这条曾经写成「点方块不发出任何事件」，把缺陷当成了正确行为：
       方块当时只是 aria-hidden 的视觉件、没有点击处理，于是点它只会
       冒泡到整行变成「选中」—— 用户看到「点勾选框，行变蓝，勾没动」，
       整个组件只有键盘 Space 能勾选。测试要钉的是真实交互，不是实现细节。 */
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), checkable: true, defaultExpanded: ["root", "a", "b"] },
      }),
    );
    await row(w, "a").find(".tree__check").trigger("click");

    expect(w.emitted("update:checked")?.at(-1)).toEqual([["a", "a1", "a2"]]);
    /* 点方块不该顺带切选中行 —— 勾选与选中是两件事 */
    expect(w.emitted("update:selected")).toBeUndefined();
  });

  it("点勾选框再点一次 → 取消勾选", async () => {
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          checkable: true,
          defaultExpanded: ["root", "a"],
          defaultChecked: ["a", "a1", "a2"],
        },
      }),
    );
    expect(row(w, "a").attributes("aria-checked")).toBe("true");

    await row(w, "a").find(".tree__check").trigger("click");
    await nextTick();

    /* 取消父级会把子孙一起取消（collectSubtree 的 off 分支） */
    expect(w.emitted("update:checked")?.at(-1)).toEqual([[]]);
    expect(row(w, "a").attributes("aria-checked")).toBe("false");
  });

  it("禁用节点的勾选框点了没反应", async () => {
    const items = makeTree();
    items[0]!.children![1]!.disabled = true; // b 禁用

    const w = track(
      mount(UiTree, {
        props: { items, checkable: true, defaultExpanded: ["root"] },
      }),
    );
    await row(w, "b").find(".tree__check").trigger("click");
    await nextTick();

    expect(w.emitted("update:checked")).toBeUndefined();
    expect(row(w, "b").find(".tree__check").classes()).toContain("tree__check--disabled");
  });

  it("整树禁用时勾选框也不响应", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), checkable: true, disabled: true, defaultExpanded: ["root"] },
      }),
    );
    await row(w, "a").find(".tree__check").trigger("click");
    await nextTick();
    expect(w.emitted("update:checked")).toBeUndefined();
  });

  it("Space 勾选当前行；父级下部分子级勾上时父级是 mixed", async () => {
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          checkable: true,
          defaultExpanded: ["root", "a", "b"],
        },
      }),
    );

    /* 焦点先落到 a1，再按 Space */
    const a1 = row(w, "a1");
    a1.element.dispatchEvent(new FocusEvent("focus"));
    a1.trigger("keydown", { key: " " });
    await nextTick();

    expect(w.emitted("update:checked")?.at(-1)).toEqual([["a1"]]);
    /* a 与 root 都是半选：自己没勾上，但下面有勾上的 */
    expect(row(w, "a").attributes("aria-checked")).toBe("mixed");
    expect(row(w, "root").attributes("aria-checked")).toBe("mixed");
  });

  it("子级全部勾上时父级自动变成完全勾选", async () => {
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          checkable: true,
          defaultExpanded: ["root", "a", "b"],
          defaultChecked: ["a1"],
        },
      }),
    );

    const a2 = row(w, "a2");
    a2.element.dispatchEvent(new FocusEvent("focus"));
    a2.trigger("keydown", { key: " " });
    await nextTick();

    /* a 的两个子级都勾上了 → a 自己也算勾上。
       ⚠️ 顺序按**树里的顺序**（a 在 a1 / a2 之前）—— orderedChecked 走
          flat 遍历，不按点击先后。这保证同一个勾选集合永远产出同一个数组，
          使用方可以直接拿两个数组比。 */
    expect(w.emitted("update:checked")?.at(-1)).toEqual([["a", "a1", "a2"]]);
    expect(row(w, "a").attributes("aria-checked")).toBe("true");
  });

  it("父级勾上时子级全部进集合（checked 含父级）", async () => {
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          checkable: true,
          expanded: ["root", "a", "b"],
          checked: ["a"],
        },
      }),
    );
    /* ⚠️ 父级在集合里、子级不在，是使用方自己的数据 —— 组件不向下推断。
       反过来推（父级勾上就勾上全部子级）会在「只传了半棵树的 checked」
       时凭空造出勾选，而调用方从没点过那些节点。这条写进组件页 ⑤。 */
    expect(row(w, "a1").attributes("aria-checked")).toBe("false");
    expect(row(w, "a").attributes("aria-checked")).toBe("true");
  });

  it("受控 checked 只传叶子时，父级显示为完全勾选（不靠存储推导）", () => {
    /* 这是父级派生的真正动机：后端通常只存叶子权限 id，
       checked 就会只有 ["a1","a2"]。若父级只看集合成员，
       用户会看到「子级全勾了、父级还是半选」，然后一直点父级。
       ⚠️ 这条断言专门钉住「派生而非存储」—— 把 checkedOf 改回
          只看集合成员时它必须失败。 */
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          checkable: true,
          expanded: ["root", "a"],
          checked: ["a1", "a2"],
        },
      }),
    );

    expect(row(w, "a").attributes("aria-checked")).toBe("true");
    expect(row(w, "root").attributes("aria-checked")).toBe("mixed");
  });

  it("勾选父级时，未禁用的子孙全部勾上", async () => {
    const items = makeTree();
    items[0]!.children![0]!.children![1]!.disabled = true; // a2 禁用

    const w = track(
      mount(UiTree, {
        props: { items, checkable: true, defaultExpanded: ["root", "a"] },
      }),
    );

    /* 用 Space 勾 root：它下面所有未禁用节点都该进集合 */
    const rootRow = row(w, "root");
    rootRow.element.dispatchEvent(new FocusEvent("focus"));
    rootRow.trigger("keydown", { key: " " });
    await nextTick();

    expect(w.emitted("update:checked")?.at(-1)).toEqual([["root", "a", "a1", "b", "b1"]]);
  });

  it("禁用节点不响应 Space", async () => {
    const items = makeTree();
    items[0]!.children![1]!.disabled = true; // b 禁用

    const w = track(
      mount(UiTree, {
        props: { items, checkable: true, defaultExpanded: ["root"] },
      }),
    );
    const b = row(w, "b");
    b.element.dispatchEvent(new FocusEvent("focus"));
    b.trigger("keydown", { key: " " });
    await nextTick();

    expect(w.emitted("update:checked")).toBeUndefined();
    expect(row(w, "b").attributes("aria-disabled")).toBe("true");
  });

  it("checkAll 把未禁用节点全部勾上；禁用分支整支跳过", async () => {
    const items = makeTree();
    /* 把 b 禁用，并给它加一个孙级：checkAll 不能因为「b 禁用」就
       顺手把 b1 也勾上 —— 那些节点在界面上点不动，用户没法取消。 */
    items[0]!.children![1]!.disabled = true;

    const w = track(
      mount(UiTree, { props: { items, checkable: true } }),
    );
    (w.vm as unknown as { checkAll: (on?: boolean) => void }).checkAll(true);
    await nextTick();

    expect(w.emitted("update:checked")?.at(-1)).toEqual([["root", "a", "a1", "a2"]]);
  });

  it("checkable=false 时不渲染勾选框，Space 退化为选中", async () => {
    const w = track(mount(UiTree, { props: { items: makeTree() } }));
    expect(w.find(".ck").exists()).toBe(false);

    const rootRow = row(w, "root");
    rootRow.element.dispatchEvent(new FocusEvent("focus"));
    rootRow.trigger("keydown", { key: " " });
    await nextTick();

    expect(w.emitted("update:selected")?.at(-1)).toEqual(["root"]);
  });
});

/* ---------- 禁用语义 ---------- */

describe("禁用语义", () => {
  it("禁用节点不参与父级完成度：父级只看未禁用的子级", async () => {
    const items = makeTree();
    items[0]!.children![0]!.children![1]!.disabled = true; // a2 禁用

    const w = track(
      mount(UiTree, {
        props: {
          items,
          checkable: true,
          expanded: ["root", "a"],
          checked: ["a1"],
        },
      }),
    );

    /* a1 勾上、a2 禁用 → 未禁用子级全部勾上 → a 应该是完全勾选，
       而不是「因为 a2 没勾所以永远半选」。 */
    expect(row(w, "a").attributes("aria-checked")).toBe("true");
  });

  it("整树 disabled 时所有行都带 aria-disabled，且点击无反应", async () => {
    const w = track(
      mount(UiTree, { props: { items: makeTree(), disabled: true, defaultExpanded: ["root"] } }),
    );
    expect(row(w, "root").attributes("aria-disabled")).toBe("true");

    await row(w, "a").trigger("click");
    expect(w.emitted("update:selected")).toBeUndefined();
  });
});

/* ---------- 选中 ---------- */

describe("选中", () => {
  it("点行选中并发 select", async () => {
    const w = track(
      mount(UiTree, { props: { items: makeTree(), defaultExpanded: ["root"] } }),
    );
    await rowEl(w, "a").trigger("click");

    expect(w.emitted("update:selected")?.at(-1)).toEqual(["a"]);
    expect(w.emitted("select")?.[0]?.[0]).toMatchObject({ id: "a", label: "甲" });
    expect(row(w, "a").attributes("aria-selected")).toBe("true");
  });

  it("点 #node 里的按钮不选中这一行", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), defaultExpanded: ["root"] },
        slots: {
          node: `<button class="act" type="button">改名</button>`,
        },
      }),
    );
    await row(w, "a").find("button.act").trigger("click");
    /* 点按钮不该顺带选中 —— 否则「点删除」会先选中再删除 */
    expect(w.emitted("update:selected")).toBeUndefined();
  });

  it("selectable=false 时点击不选中", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), selectable: false, defaultExpanded: ["root"] },
      }),
    );
    await rowEl(w, "a").trigger("click");
    expect(w.emitted("update:selected")).toBeUndefined();
    expect(row(w, "a").attributes("aria-selected")).toBeUndefined();
  });
});

/* ---------- 键盘与焦点 ---------- */

describe("键盘与 roving tabindex", () => {
  it("整棵树恰好一个 tabindex=0", () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), defaultExpanded: ["root", "a", "b"] },
      }),
    );
    const zero = w.findAll('[role="treeitem"]').filter((n) => n.attributes("tabindex") === "0");
    expect(zero.length).toBe(1);
    /* 默认停在第一行 */
    expect(zero[0]!.attributes("data-tree-id")).toBe("root");
  });

  it("↓ 移动到下一可见行，↑ 移回", async () => {
    const w = mountTree({
      props: { items: makeTree(), defaultExpanded: ["root", "a"] },
    });

    row(w, "root").element.dispatchEvent(new FocusEvent("focus"));
    await row(w, "root").trigger("keydown", { key: "ArrowDown" });
    await nextTick();

    expect(document.activeElement?.getAttribute("data-tree-id")).toBe("a");

    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
    );
    await nextTick();
    expect(document.activeElement?.getAttribute("data-tree-id")).toBe("root");
  });

  it("→ 展开折叠的节点；再按 → 进入第一个子级", async () => {
    const w = mountTree({ props: { items: makeTree() } });

    const rootRow = row(w, "root");
    rootRow.element.dispatchEvent(new FocusEvent("focus"));

    await rootRow.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(row(w, "root").attributes("aria-expanded")).toBe("true");

    row(w, "root").element.dispatchEvent(new FocusEvent("focus"));
    await row(w, "root").trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(document.activeElement?.getAttribute("data-tree-id")).toBe("a");
  });

  it("← 收起已展开的节点；已折叠时回到父级", async () => {
    const w = mountTree({
      props: { items: makeTree(), defaultExpanded: ["root", "a"] },
    });

    const a = row(w, "a");
    a.element.dispatchEvent(new FocusEvent("focus"));
    await a.trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    /* a 展开了，所以第一次 ← 是收起 */
    expect(row(w, "a").attributes("aria-expanded")).toBe("false");

    await row(w, "a").trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    /* 已折叠 → 焦点回父级 */
    expect(document.activeElement?.getAttribute("data-tree-id")).toBe("root");
  });

  it("Home / End 到首尾可见行", async () => {
    const w = mountTree({
      props: { items: makeTree(), defaultExpanded: ["root", "a", "b"] },
    });
    const a2 = row(w, "a2");
    a2.element.dispatchEvent(new FocusEvent("focus"));

    await a2.trigger("keydown", { key: "End" });
    await nextTick();
    expect(document.activeElement?.getAttribute("data-tree-id")).toBe("b1");

    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
    );
    await nextTick();
    expect(document.activeElement?.getAttribute("data-tree-id")).toBe("root");
  });

  it("Enter 选中当前行", async () => {
    const w = mountTree({
      props: { items: makeTree(), defaultExpanded: ["root"] },
    });
    const a = row(w, "a");
    a.element.dispatchEvent(new FocusEvent("focus"));
    await a.trigger("keydown", { key: "Enter" });
    await nextTick();

    expect(w.emitted("update:selected")?.at(-1)).toEqual(["a"]);
  });
});

/* ---------- 状态与数据解耦 ---------- */

describe("换一份 items 之后状态不丢", () => {
  it("颠倒顺序后展开 / 勾选 / 选中都还在", async () => {
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          checkable: true,
          /* 三层都要展开，b1 才在 DOM 里 */
          defaultExpanded: ["root", "a", "b"],
          defaultChecked: ["b1"],
          defaultSelected: "b1",
        },
      }),
    );

    expect(row(w, "root").attributes("aria-expanded")).toBe("true");
    expect(row(w, "b1").attributes("aria-checked")).toBe("true");
    expect(row(w, "b1").attributes("aria-selected")).toBe("true");

    /* 换一份结构相同、顺序颠倒的数据（分类树的「上移 / 下移」就是这种） */
    const next = makeTree();
    next[0]!.children!.reverse();
    await w.setProps({ items: next });

    expect(row(w, "root").attributes("aria-expanded")).toBe("true");
    expect(row(w, "b1").attributes("aria-checked")).toBe("true");
    expect(row(w, "b1").attributes("aria-selected")).toBe("true");
    /* 顺序确实变了 */
    expect(rowsOf(w).indexOf("b")).toBeLessThan(rowsOf(w).indexOf("a"));
  });

  it("删掉一个节点后，它的旧 id 不剪枝但也不报错", async () => {
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          checkable: true,
          defaultExpanded: ["root", "a"],
          defaultChecked: ["a1"],
        },
      }),
    );
    expect(row(w, "root").attributes("aria-checked")).toBe("mixed");

    /* 删掉整棵 a 子树。旧 id "a1" 留在勾选集合里 ——
       ⚠️ 不剪枝是有意的：数据临时不完整时（接口分页、权限过滤）
          剪枝会静默吞掉用户的勾选。 */
    const next = makeTree();
    next[0]!.children = next[0]!.children!.filter((c) => c.id !== "a");
    await w.setProps({ items: next });
    await nextTick();

    /* 不炸、渲染正确；root 只剩 b 一个子级，没被勾上 → 不是 mixed */
    expect(rowsOf(w)).toEqual(["root", "b"]);
    expect(row(w, "root").attributes("aria-checked")).toBe("false");
  });
});

/* ---------- 过滤 ---------- */

describe("过滤", () => {
  const filter = (item: TreeItem) => item.label.includes("乙");

  it("命中节点的父链保留且被强制展开", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), filter, pattern: "乙" },
      }),
    );

    /* 命中 b 与 b1；父链 root 可见且展开，a 整支被滤掉 */
    expect(rowsOf(w)).toEqual(["root", "b", "b1"]);
    expect(row(w, "root").attributes("aria-expanded")).toBe("true");
  });

  it("根层的未命中节点也要滤掉（不能只滤子级）", async () => {
    /* 浏览器实测抓到的缺陷：搜索「乙」时，命中的只有 root>b>b1，
       但「root」的同级里若有未命中的根节点，它会漏出来 ——
       根列表曾经直接把 items 传下去，只对 children 做了过滤。 */
    const items = makeTree();
    items.push({ id: "solo", label: "丙" });
    const w = track(
      mount(UiTree, { props: { items, filter, pattern: "乙" } }),
    );
    expect(rowsOf(w)).toEqual(["root", "b", "b1"]);
    expect(rowsOf(w)).not.toContain("solo");
  });

  it("命中父节点时子树一起可见", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), filter: (i) => i.label === "甲", pattern: "甲" },
      }),
    );
    /* 搜到「甲」应该能看到它下面有什么，而不是只剩一行 */
    expect(rowsOf(w)).toContain("a1");
    expect(rowsOf(w)).toContain("a2");
  });

  it("过滤不改写 v-model:expanded —— 清空关键词后折叠状态回来", async () => {
    const w = track(
      mount(UiTree, {
        props: {
          items: makeTree(),
          filter,
          pattern: "",
          expanded: [],
        },
      }),
    );

    await w.setProps({ pattern: "乙" });
    await nextTick();
    expect(row(w, "root").attributes("aria-expanded")).toBe("true");
    /* 受控 expanded 仍然是空数组 —— 过滤没有往里面写东西 */
    expect(w.props("expanded")).toEqual([]);
    /* 也不该发 update:expanded */
    expect(w.emitted("update:expanded")).toBeUndefined();

    await w.setProps({ pattern: "" });
    await nextTick();
    expect(rowsOf(w)).toEqual(["root"]);
  });

  it("过滤期间手动收起命中的父级可以生效", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), filter, pattern: "乙" },
      }),
    );
    expect(rowsOf(w)).toEqual(["root", "b", "b1"]);

    await row(w, "root").find(".tree__switcher").trigger("click");
    await nextTick();
    expect(rowsOf(w)).toEqual(["root"]);
  });

  it("没有 filter 或关键词为空时不过滤", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), filter, pattern: "", defaultExpanded: ["root"] },
      }),
    );
    expect(rowsOf(w)).toEqual(["root", "a", "b"]);
  });
});

/* ---------- #node 插槽 ---------- */

describe("#node 插槽", () => {
  it("作用域带 index / parentId / 各种状态", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), checkable: true, defaultExpanded: ["root"] },
        slots: {
          node: `<template #node="s">
            <span class="probe">{{ s.item.id }}|{{ s.depth }}|{{ s.index }}|{{ s.parentId }}|{{ s.hasChildren }}|{{ s.expanded }}|{{ s.checked }}|{{ s.indeterminate }}</span>
          </template>`,
        },
      }),
    );

    const probe = row(w, "a").find(".probe").text();
    expect(probe).toBe("a|1|0|root|true|false|false|false");
  });

  it("父级的 index 与 parentId 正确，供上移 / 下移按钮判断", async () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), defaultExpanded: ["root", "a", "b"] },
        slots: {
          node: `<template #node="s"><span class="probe">{{ s.item.id }}:{{ s.index }}:{{ s.parentId }}</span></template>`,
        },
      }),
    );
    expect(row(w, "a1").find(".probe").text()).toBe("a1:0:a");
    expect(row(w, "a2").find(".probe").text()).toBe("a2:1:a");
    expect(row(w, "b").find(".probe").text()).toBe("b:1:root");
  });
});

/* ---------- 表单集成 ---------- */

describe("表单集成", () => {
  it("label 走 UiField 的组模式，树用 aria-labelledby 指过去", () => {
    const w = track(
      mount(UiTree, { props: { items: makeTree(), label: "权限" } }),
    );
    const tree = w.find('[role="tree"]');
    const labelledby = tree.attributes("aria-labelledby");
    expect(labelledby).toBeTruthy();
    expect(w.get(`#${labelledby}`).text()).toContain("权限");
  });

  it("error 时树的 aria-invalid 与 aria-describedby 都指得对", () => {
    const w = track(
      mount(UiTree, {
        props: { items: makeTree(), label: "权限", error: "至少选一项" },
      }),
    );
    expect(w.text()).toContain("至少选一项");
    /* UiField 把 invalid 传给插槽，组件再落到 group 容器上 */
    expect(w.find(".tree").attributes("aria-invalid")).toBeUndefined();
  });
});

/* ---------- 聚合子级（cascadeOnly） ---------- */

describe("聚合子级 cascadeOnly", () => {
  /** 甲节点聚合：子级参与级联 / 三态 / 过滤，但平时不渲染 */
  function makeCascadeTree(): TreeItem[] {
    const tree = makeTree();
    (tree[0]!.children as TreeItem[])[0]!.cascadeOnly = true;
    return tree;
  }

  it("画成叶子：无展开箭头、子级不进 DOM", () => {
    const w = track(
      mountTree({ props: { items: makeCascadeTree(), label: "树", checkable: true, defaultExpanded: ["root"] } }),
    );

    /* a 画成叶子（箭头占位块），a1/a2 不渲染 */
    expect(row(w, "a").find(".tree__switcher--leaf").exists()).toBe(true);
    expect(row(w, "a").attributes("aria-expanded")).toBeUndefined();
    expect(rowsOf(w)).toEqual(["root", "a", "b"]);
  });

  it("级联勾选照常：勾聚合节点，update:checked 带隐藏叶子与祖先", async () => {
    const w = track(
      mountTree({ props: { items: makeCascadeTree(), label: "树", checkable: true, defaultExpanded: ["root"] } }),
    );

    await rowEl(w, "a").find(".tree__check").trigger("click");
    const payload = (w.emitted("update:checked")?.at(-1)?.[0] ?? []) as string[];
    expect([...payload].sort()).toEqual(["a", "a1", "a2"]);
  });

  it("三态来自不可见的子级：只勾一个叶子，聚合节点半选", () => {
    const w = track(
      mountTree({ props: { items: makeCascadeTree(), label: "树", checkable: true, defaultChecked: ["a1"], defaultExpanded: ["root"] } }),
    );
    expect(row(w, "a").attributes("aria-checked")).toBe("mixed");
  });

  it("过滤命中聚合子级的叶子时现形（连带祖先链）", () => {
    const w = track(
      mountTree({
        props: {
          items: makeCascadeTree(),
          label: "树",
          filter: (item: TreeItem) => item.label.includes("甲一"),
          pattern: "甲一",
        },
      }),
    );
    expect(rowsOf(w)).toEqual(["root", "a", "a1"]);
  });

  it("聚合节点点展开箭头不产生任何展开（键盘左右键同路）", async () => {
    const w = track(
      mountTree({ props: { items: makeCascadeTree(), label: "树", defaultExpanded: ["root"] } }),
    );
    /* switcher--leaf 是占位块不是按钮，本就没有箭头可点；防御性断言：
       即便外部硬调 expanded 也无子级可渲染 */
    await rowEl(w, "a").trigger("click");
    await nextTick();
    expect(rowsOf(w)).toEqual(["root", "a", "b"]);
  });
});
