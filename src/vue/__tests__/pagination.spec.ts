import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiPagination from "../components/UiPagination.vue";

/* ============================================================
   UiPagination 的边界处理
   ------------------------------------------------------------
   页码序列、aria-current、首末禁用、点击事件在
   content-components.spec.ts 里。这里守的是三件容易回归的事：

     · 总页数 < 2 时整个不渲染（文档写死了这条）
     · page 越界时显示钳位，aria-current 仍能命中
     · 越界时点当前页不重复发事件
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

describe("总页数不足时不渲染", () => {
  it("totalPages=1 不渲染 nav", () => {
    const w = track(mount(UiPagination, { props: { page: 1, totalPages: 1 } }));
    expect(w.find("nav").exists()).toBe(false);
  });

  it("totalPages=0 按 1 处理，同样不渲染", () => {
    const w = track(mount(UiPagination, { props: { page: 1, totalPages: 0 } }));
    expect(w.find("nav").exists()).toBe(false);
  });

  it("totalPages=2 渲染（两页才有翻页意义）", () => {
    const w = track(mount(UiPagination, { props: { page: 1, totalPages: 2 } }));
    expect(w.find("nav").exists()).toBe(true);
    expect(w.findAll(".pagination__item")).toHaveLength(4);
  });
});

describe("page 越界", () => {
  it("page 超过 totalPages 时高亮最后一页", () => {
    const w = track(mount(UiPagination, { props: { page: 10, totalPages: 5 } }));
    const current = w.findAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0]!.text()).toBe("5");
    /* 末页时下一页应禁用 */
    const items = w.findAll(".pagination__item");
    expect(items[items.length - 1]!.attributes("disabled")).toBeDefined();
  });

  it("page 小于 1 时高亮第一页，上一页禁用", () => {
    const w = track(mount(UiPagination, { props: { page: 0, totalPages: 5 } }));
    expect(w.get('[aria-current="page"]').text()).toBe("1");
    expect(w.findAll(".pagination__item")[0]!.attributes("disabled")).toBeDefined();
  });

  it("越界时点当前页不重复发事件", async () => {
    const w = track(mount(UiPagination, { props: { page: 10, totalPages: 5 } }));
    await w.get('[aria-current="page"]').trigger("click");
    expect(w.emitted("update:page")).toBeUndefined();
  });

  it("越界时点上一页，发出的是钳位后的页码", async () => {
    const w = track(mount(UiPagination, { props: { page: 10, totalPages: 5 } }));
    const prev = w.findAll(".pagination__item")[0]!;
    await prev.trigger("click");
    expect(w.emitted("update:page")?.[0]).toEqual([4]);
  });
});

describe("折叠序列", () => {
  /** 页码按钮上的数字（不含上一页/下一页的空文本按钮） */
  function numbers(w: VueWrapper): string[] {
    return w
      .findAll(".pagination__item")
      .map((b) => b.text())
      .filter((t) => /^\d+$/.test(t));
  }

  it("20 页停在第 1 页：右侧一个省略号，共 7 个位置", () => {
    const w = track(mount(UiPagination, { props: { page: 1, totalPages: 20 } }));
    expect(w.findAll(".pagination__ellipsis")).toHaveLength(1);
    expect(numbers(w)).toEqual(["1", "2", "3", "4", "5", "20"]);
  });

  it("20 页停在第 20 页：左侧一个省略号，共 7 个位置", () => {
    const w = track(mount(UiPagination, { props: { page: 20, totalPages: 20 } }));
    expect(w.findAll(".pagination__ellipsis")).toHaveLength(1);
    expect(numbers(w)).toEqual(["1", "16", "17", "18", "19", "20"]);
  });

  it("20 页停在第 10 页：两侧各一个省略号", () => {
    const w = track(mount(UiPagination, { props: { page: 10, totalPages: 20 } }));
    expect(w.findAll(".pagination__ellipsis")).toHaveLength(2);
    expect(numbers(w)).toEqual(["1", "9", "10", "11", "20"]);
  });

  /* ⚠️ 这一条是缺陷的回归守卫。
     最初的实现是「当前页前后各留一个」，于是位置数在 4–7 之间变化：
       第 1 页 → [1,2,…,24]（4 位）
       第 3 页 → [1,2,3,4,…,24]（6 位）
       第 4 页 → 7 位
     翻页时整行宽度跳 3 个按钮，读者看到的是「分页结构变了」。
     实测报出这个问题时，用户的原话是「换过之后再也回不去」——
     其实是每一页的长度都不一样。 */
  it("7 页以上时，任何一页都是 7 个位置（不随当前页变化）", () => {
    const total = 24;
    for (let page = 1; page <= total; page += 1) {
      const w = track(mount(UiPagination, { props: { page, totalPages: total } }));
      const nums = numbers(w);
      const ell = w.findAll(".pagination__ellipsis").length;
      /* 位置数 = 页码按钮 + 省略号 = 7 */
      expect(nums.length + ell, `第 ${page} 页的位置数`).toBe(7);
      /* 当前页必须在列出的数字里（否则 aria-current 命中不了） */
      expect(nums).toContain(String(page));
      /* 数字不能重复（贴边时容易同时列出 1 和 1） */
      expect(new Set(nums).size, `第 ${page} 页有重复数字`).toBe(nums.length);
    }
  });

  it("7 页及以内：全部列出，没有省略号", () => {
    for (const total of [2, 3, 5, 7]) {
      const w = track(mount(UiPagination, { props: { page: 1, totalPages: total } }));
      expect(numbers(w)).toHaveLength(total);
      expect(w.findAll(".pagination__ellipsis")).toHaveLength(0);
    }
  });
});

/* ---------- 每页条数 ---------- */

describe("每页条数", () => {
  it("不传 pageSizes 时一个选择器都没有", () => {
    const w = track(mount(UiPagination, { props: { page: 1, totalPages: 10 } }));
    expect(w.find(".pagination__size").exists()).toBe(false);
    expect(w.find("select").exists()).toBe(false);
  });

  it("传了 pageSizes 才渲染选择器，默认选中第一项", () => {
    const w = track(
      mount(UiPagination, {
        props: { page: 3, totalPages: 10, pageSizes: [10, 20, 50] },
      }),
    );
    const select = w.find("select");
    expect(select.exists()).toBe(true);
    expect((select.element as HTMLSelectElement).value).toBe("10");
  });

  it("受控 pageSize 生效", () => {
    const w = track(
      mount(UiPagination, {
        props: { page: 3, totalPages: 10, pageSizes: [10, 20], pageSize: 20 },
      }),
    );
    expect((w.find("select").element as HTMLSelectElement).value).toBe("20");
  });

  it("换页大小发 update:pageSize，并同时把页码回第 1 页", async () => {
    const w = track(
      mount(UiPagination, {
        props: { page: 7, totalPages: 10, pageSizes: [10, 20, 50] },
      }),
    );
    await w.find("select").setValue("20");

    expect(w.emitted("update:pageSize")?.[0]).toEqual([20]);
    /* ⚠️ 这一条是关键：停在「第 7 页」而每页从 10 条变成 20 条，
       读者看到的是完全不同的数据，而位置没变。 */
    expect(w.emitted("update:page")?.[0]).toEqual([1]);
  });

  it("已经在第 1 页时换页大小不重复发 update:page", async () => {
    const w = track(
      mount(UiPagination, {
        props: { page: 1, totalPages: 10, pageSizes: [10, 20] },
      }),
    );
    await w.find("select").setValue("20");
    expect(w.emitted("update:pageSize")?.[0]).toEqual([20]);
    expect(w.emitted("update:page")).toBeUndefined();
  });
});

/* ---------- 跳至第 N 页 ---------- */

describe("跳至第 N 页", () => {
  it("不传 showJump 时不渲染输入框", () => {
    const w = track(mount(UiPagination, { props: { page: 1, totalPages: 40 } }));
    expect(w.find(".pagination__jump").exists()).toBe(false);
  });

  it("回车提交跳转", async () => {
    const w = track(
      mount(UiPagination, { props: { page: 1, totalPages: 40, showJump: true } }),
    );
    const input = w.find(".pagination__jump-input");
    await input.setValue("12");
    await input.trigger("keydown", { key: "Enter" });

    expect(w.emitted("update:page")?.[0]).toEqual([12]);
  });

  it("空值不动、不报错，输入框被清空", async () => {
    const w = track(
      mount(UiPagination, { props: { page: 5, totalPages: 40, showJump: true } }),
    );
    const input = w.find(".pagination__jump-input");
    await input.setValue("");
    await input.trigger("keydown", { key: "Enter" });
    await input.trigger("blur");

    expect(w.emitted("update:page")).toBeUndefined();
    expect((input.element as HTMLInputElement).value).toBe("");
  });

  it("非数字不动", async () => {
    const w = track(
      mount(UiPagination, { props: { page: 5, totalPages: 40, showJump: true } }),
    );
    const input = w.find(".pagination__jump-input");
    await input.setValue("abc");
    await input.trigger("keydown", { key: "Enter" });

    expect(w.emitted("update:page")).toBeUndefined();
  });

  it("越界钳到最后一页", async () => {
    const w = track(
      mount(UiPagination, { props: { page: 1, totalPages: 40, showJump: true } }),
    );
    const input = w.find(".pagination__jump-input");
    await input.setValue("999");
    await input.trigger("keydown", { key: "Enter" });

    expect(w.emitted("update:page")?.[0]).toEqual([40]);
  });

  it("输入 0 或负数钳到第 1 页", async () => {
    const w = track(
      mount(UiPagination, { props: { page: 9, totalPages: 40, showJump: true } }),
    );
    const input = w.find(".pagination__jump-input");
    await input.setValue("0");
    await input.trigger("keydown", { key: "Enter" });

    expect(w.emitted("update:page")?.[0]).toEqual([1]);
  });

  it("失焦也提交（键盘与鼠标行为一致）", async () => {
    const w = track(
      mount(UiPagination, { props: { page: 1, totalPages: 40, showJump: true } }),
    );
    const input = w.find(".pagination__jump-input");
    await input.setValue("8");
    await input.trigger("blur");

    expect(w.emitted("update:page")?.[0]).toEqual([8]);
  });
});
