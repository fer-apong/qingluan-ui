import { describe, expect, it, vi, afterEach } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import UiPagination from "../components/UiPagination.vue";
import UiSteps from "../components/UiSteps.vue";
import UiStepTabs from "../components/UiStepTabs.vue";
import UiBackToTop from "../components/UiBackToTop.vue";
import UiBreadcrumb from "../components/UiBreadcrumb.vue";
import UiList from "../components/UiList.vue";
import UiEmpty from "../components/UiEmpty.vue";
import UiSkeleton from "../components/UiSkeleton.vue";
import UiSiteFooter from "../components/UiSiteFooter.vue";
import UiTabs from "../components/UiTabs.vue";
import UiIcon from "../components/UiIcon.vue";
import { registerIcons, hasIcon } from "../composables/useIconRegistry";

/* 统一卸载，避免 Teleport 锚点残留导致后续用例报错 */
const mounted: VueWrapper[] = [];
function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("UiPagination", () => {
  it("页数少时全部显示", () => {
    const w = track(mount(UiPagination, { props: { page: 2, totalPages: 5 } }));
    const labels = w.findAll(".pagination__item").map((b) => b.text());
    expect(labels).toEqual(["", "1", "2", "3", "4", "5", ""]);
  });

  it("页数多时折叠中间页", () => {
    const w = track(mount(UiPagination, { props: { page: 10, totalPages: 20 } }));
    const texts = w.findAll(".pagination__item").map((b) => b.text());
    expect(texts).toContain("1");
    expect(texts).toContain("20");
    expect(texts).toContain("10");
    expect(w.findAll(".pagination__ellipsis").length).toBe(2);
  });

  it("当前页带 aria-current", () => {
    const w = track(mount(UiPagination, { props: { page: 3, totalPages: 5 } }));
    const current = w.find('[aria-current="page"]');
    expect(current.text()).toBe("3");
  });

  it("首尾按钮在边界禁用", () => {
    const w = track(mount(UiPagination, { props: { page: 1, totalPages: 5 } }));
    const buttons = w.findAll(".pagination__item");
    expect(buttons[0]?.attributes("disabled")).toBeDefined();
    expect(buttons[buttons.length - 1]?.attributes("disabled")).toBeUndefined();
  });

  it("点击页码触发 update:page", async () => {
    const w = track(mount(UiPagination, { props: { page: 1, totalPages: 5 } }));
    const page3 = w.findAll(".pagination__item").find((b) => b.text() === "3");
    await page3!.trigger("click");
    expect(w.emitted("update:page")?.[0]).toEqual([3]);
  });

  it("点击当前页不触发事件", async () => {
    const w = track(mount(UiPagination, { props: { page: 2, totalPages: 5 } }));
    const current = w.find('[aria-current="page"]');
    await current.trigger("click");
    expect(w.emitted("update:page")).toBeUndefined();
  });
});

describe("UiSteps", () => {
  const items = [{ label: "填写信息" }, { label: "确认订单" }, { label: "完成" }];

  it("已完成步骤显示对勾，未完成显示序号", () => {
    const w = track(mount(UiSteps, { props: { items, active: 1 } }));
    const markers = w.findAll(".steps__marker");
    expect(markers[0]?.find("svg").exists()).toBe(true); // done
    expect(markers[1]?.text()).toBe("2"); // active
    expect(markers[2]?.text()).toBe("3"); // pending
  });

  it("当前步骤带 aria-current=step", () => {
    const w = track(mount(UiSteps, { props: { items, active: 1 } }));
    const current = w.find('[aria-current="step"]');
    expect(current.exists()).toBe(true);
    expect(current.text()).toContain("确认订单");
  });

  it("active 越界时钳制到最后一项", () => {
    const w = track(mount(UiSteps, { props: { items, active: 99 } }));
    const current = w.find('[aria-current="step"]');
    expect(current.text()).toContain("完成");
  });

  /* 组件页与演示长期写 title，而模板读 item.label ——
     三个步骤的标题全是空字符串，marker 序号还在，所以看起来「只是没写标题」。
     label 与 UiStepTabs / UiSideNav / UiTabs 一致，定为正式字段。 */
  it("用 label 字段渲染标题", () => {
    const w = track(
      mount(UiSteps, { props: { items: [{ label: "甲" }, { label: "乙" }] } }),
    );
    expect(w.findAll(".steps__label").map((n) => n.text())).toEqual(["甲", "乙"]);
  });

  it("title 作为兼容字段仍然可用，label 优先", () => {
    const legacy = track(
      mount(UiSteps, { props: { items: [{ title: "旧字段" }] } }),
    );
    expect(legacy.get(".steps__label").text()).toBe("旧字段");

    const both = track(
      mount(UiSteps, { props: { items: [{ label: "优先", title: "忽略" }] } }),
    );
    expect(both.get(".steps__label").text()).toBe("优先");
  });

  /* 对勾、高亮、序号这些差别读屏拿不到；只靠 aria-current 的话
     「已完成」和「未开始」听起来一模一样。 */
  it("每项都带仅读屏可见的状态文字", () => {
    const w = track(
      mount(UiSteps, {
        props: { items: [{ label: "甲" }, { label: "乙" }, { label: "丙" }], active: 1 },
      }),
    );
    const texts = w.findAll(".steps__item").map((n) => n.find(".u-sr-only").text());
    expect(texts).toEqual(["、已完成", "、当前步骤", "、未开始"]);
    /* 状态文案不能进视觉层 */
    expect(w.findAll(".steps__marker")[0]!.text()).toBe("");
  });

  it("空数组时不渲染列表", () => {
    const w = track(mount(UiSteps, { props: { items: [] } }));
    expect(w.find("ol").exists()).toBe(false);
  });
});

describe("UiStepTabs", () => {
  const steps = [
    { id: "a", label: "第一步" },
    { id: "b", label: "第二步" },
    { id: "c", label: "第三步" },
  ];

  /* 面板一律走具名插槽 —— 组件不提供默认插槽，避免「切了但内容不变」 */
  const slots = {
    a: () => "面板A",
    b: () => "面板B",
    c: () => "面板C",
  };

  it("默认选中第一项，只显示它的面板", () => {
    const w = track(mount(UiStepTabs, { props: { steps }, slots }));
    const tabs = w.findAll(".step-tabs__tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[0]?.attributes("aria-selected")).toBe("true");
    expect(tabs[1]?.attributes("aria-selected")).toBe("false");

    /* 面板用 v-show：非当前面板仍在 DOM 里、只是 display:none。
       所以既不能断言 wrapper.text() 不含它的文字，也不能依赖
       isVisible() —— 它在 happy-dom 下对 v-show 的判定不可靠（实测
       display:none 的元素仍返回 true）。直接断言 style 属性最准。 */
    const panels = w.findAll(".step-tabs__panel");
    expect(panels).toHaveLength(3);
    expect(panels[0]?.attributes("style")).toBeUndefined();
    expect(panels[1]?.attributes("style")).toContain("display: none");
    expect(panels[2]?.attributes("style")).toContain("display: none");
  });

  it("点击切换并发出 update:modelValue", async () => {
    const w = track(mount(UiStepTabs, { props: { steps }, slots }));
    await w.findAll(".step-tabs__tab")[2]?.trigger("click");
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["c"]);
    expect(w.find('[aria-selected="true"]').text()).toContain("第三步");
  });

  it("roving tabindex：只有当前项可 Tab 聚焦", () => {
    const w = track(mount(UiStepTabs, { props: { steps }, slots }));
    const tabs = w.findAll(".step-tabs__tab");
    expect(tabs[0]?.attributes("tabindex")).toBe("0");
    expect(tabs[1]?.attributes("tabindex")).toBe("-1");
    expect(tabs[2]?.attributes("tabindex")).toBe("-1");
  });

  it("方向键循环切换，Home/End 跳首尾", async () => {
    const w = track(mount(UiStepTabs, { props: { steps }, slots, attachTo: document.body }));
    const tabs = w.findAll(".step-tabs__tab");
    await tabs[0]?.trigger("keydown", { key: "ArrowLeft" });
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["c"]);
    await tabs[0]?.trigger("keydown", { key: "End" });
    expect(w.emitted("update:modelValue")?.[1]).toEqual(["c"]);
    await tabs[2]?.trigger("keydown", { key: "Home" });
    expect(w.emitted("update:modelValue")?.[2]).toEqual(["a"]);
  });

  it("受控时以 modelValue 为准", () => {
    const w = track(mount(UiStepTabs, { props: { steps, modelValue: "b" }, slots }));
    expect(w.find('[aria-selected="true"]').text()).toContain("第二步");
    expect(w.text()).toContain("面板B");
  });

  it("start 控制起始序号", () => {
    const w = track(mount(UiStepTabs, { props: { steps, start: 0 }, slots }));
    expect(w.find(".step-tabs__marker").text()).toBe("0");
  });

  /* 受控值不在 steps 里时（数据晚到、步骤被裁、id 写错），
     原实现会得到一个「谁都不匹配」的值：所有面板 display:none、
     所有 tab 的 tabindex 都是 -1 —— 既没有内容也进不了 Tab 顺序，
     控制台一句提示都没有。现在统一回退到第一项。 */
  it("受控值不在 steps 里时回退到第一项，面板与键盘都可进入", () => {
    const w = track(mount(UiStepTabs, { props: { steps, modelValue: "gone" }, slots }));
    const panels = w.findAll(".step-tabs__panel");
    expect(panels[0]?.attributes("style")).toBeUndefined();
    expect(panels[1]?.attributes("style")).toContain("display: none");
    expect(w.findAll('[aria-selected="true"]')).toHaveLength(1);
    expect(w.findAll('[role="tab"][tabindex="0"]')).toHaveLength(1);
  });

  it("受控值为空字符串时同样回退", () => {
    const w = track(mount(UiStepTabs, { props: { steps, modelValue: "" }, slots }));
    expect(w.findAll('[role="tab"][tabindex="0"]')).toHaveLength(1);
    expect(w.find('[aria-selected="true"]').text()).toContain("第一步");
  });

  it("合法的受控值不受影响", () => {
    const w = track(mount(UiStepTabs, { props: { steps, modelValue: "b" }, slots }));
    expect(w.find('[aria-selected="true"]').text()).toContain("第二步");
  });
});

describe("UiBackToTop", () => {
  /* ⚠️ 按钮被 Teleport 到 body，wrapper.find 只在组件根内找 ——
     必须用 document.querySelector 拿真实 DOM。 */
  const btn = () => document.querySelector<HTMLElement>(".back-to-top");

  afterEach(() => {
    /* 滚动位置是全局状态，用例之间会串 */
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });

  /* 显隐靠 .back-to-top--visible（opacity + visibility），
     不靠 display。用 v-show 会加 display:none，元素退出渲染树，
     CSS 里那组过渡一次都不会跑 —— 实测 opacity 一帧内从 0 跳到 1。 */
  it("初始隐藏，滚动超过阈值后出现，且不靠 display 切换", async () => {
    track(mount(UiBackToTop, { props: { offset: 400 }, attachTo: document.body }));
    await nextTick();
    expect(btn()?.classList.contains("back-to-top--visible")).toBe(false);
    expect(btn()?.style.display ?? "").not.toBe("none");

    Object.defineProperty(window, "scrollY", { value: 500, configurable: true });
    window.dispatchEvent(new Event("scroll"));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    await nextTick();
    expect(btn()?.classList.contains("back-to-top--visible")).toBe(true);
  });

  it("to 可以把按钮挂到指定容器", async () => {
    const host = document.createElement("div");
    host.id = "btt-host";
    document.body.appendChild(host);
    track(
      mount(UiBackToTop, {
        props: { to: "#btt-host" },
        attachTo: document.body,
      }),
    );
    await nextTick();
    await nextTick();
    expect(host.querySelector(".back-to-top")).toBeTruthy();
    host.remove();
  });

  it("有可访问名称", async () => {
    track(mount(UiBackToTop, { attachTo: document.body }));
    await nextTick();
    expect(btn()?.getAttribute("aria-label")).toBeTruthy();
  });

  it("是 type=button 的正圆按钮", async () => {
    track(mount(UiBackToTop, { attachTo: document.body }));
    await nextTick();
    expect(btn()?.getAttribute("type")).toBe("button");
    expect(btn()?.classList.contains("back-to-top")).toBe(true);
  });

  it("点击后回到顶部", async () => {
    track(mount(UiBackToTop, { attachTo: document.body }));
    await nextTick();
    const spy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    btn()?.click();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("UiBreadcrumb", () => {
  it("除最后一项外都是链接", () => {
    const w = track(
      mount(UiBreadcrumb, {
        props: {
          items: [
            { label: "首页", href: "/" },
            { label: "产品", href: "/products" },
            { label: "详情" },
          ],
        },
      }),
    );
    expect(w.findAll("a").length).toBe(2);
    expect(w.find('[aria-current="page"]').text()).toBe("详情");
  });

  it("最后一项即使有 href 也不渲染成链接", () => {
    const w = track(
      mount(UiBreadcrumb, {
        props: { items: [{ label: "首页", href: "/" }, { label: "当前", href: "/now" }] },
      }),
    );
    expect(w.findAll("a").length).toBe(1);
    expect(w.find(".breadcrumb__current").text()).toBe("当前");
  });

  /* 文档与演示一直写的是 label，而模板读的是 text —— 整条路径渲染成空白
     <li>，没有任何报错。label 与库内 UiSideNav / UiTabs / UiSegmented
     的字段名一致，定为正式字段。 */
  it("用 label 字段渲染文字", () => {
    const w = track(
      mount(UiBreadcrumb, {
        props: {
          items: [{ label: "首页", href: "/" }, { label: "产品" }],
        },
      }),
    );
    expect(w.findAll(".breadcrumb__item").map((n) => n.text())).toEqual(["首页", "产品"]);
  });

  it("text 作为兼容字段仍然可用，label 优先", () => {
    const legacy = track(
      mount(UiBreadcrumb, {
        props: { items: [{ text: "首页", href: "/" }, { text: "详情" }] },
      }),
    );
    expect(legacy.find('[aria-current="page"]').text()).toBe("详情");

    const both = track(
      mount(UiBreadcrumb, {
        props: { items: [{ label: "优先", text: "忽略" }] },
      }),
    );
    expect(both.find(".breadcrumb__current").text()).toBe("优先");
  });

  /* 中间层没有地址时曾经复用 .breadcrumb__current —— 于是「分组节点」
     和「当前页」长得一样，还多出一个没有 aria-current 的 current。 */
  it("中间层没有 href 时渲染成中性文字，不冒充当前页", () => {
    const w = track(
      mount(UiBreadcrumb, {
        props: {
          items: [{ label: "首页", href: "/" }, { label: "设置" }, { label: "角色权限" }],
        },
      }),
    );
    const middle = w.findAll(".breadcrumb__item")[1]!;
    expect(middle.find(".breadcrumb__text").text()).toBe("设置");
    expect(middle.find(".breadcrumb__current").exists()).toBe(false);
    expect(middle.find("a").exists()).toBe(false);
    expect(w.findAll('[aria-current="page"]').length).toBe(1);
  });

  it("空数组时不渲染 nav", () => {
    const w = track(mount(UiBreadcrumb, { props: { items: [] } }));
    expect(w.find("nav").exists()).toBe(false);
  });
});

describe("UiList", () => {
  /* <li> 必须保持 listitem 角色。
     原实现把 role="button" + tabindex 直接放在 <li> 上，
     <ul> 里一个列表项都没有 —— 读屏会把整块读成空列表。 */
  it("<li> 保持列表项角色，可点的是内部一行", () => {
    const w = track(
      mount(UiList, {
        props: { items: [{ title: "A" }, { title: "B" }], interactive: true },
      }),
    );
    for (const li of w.findAll("li")) {
      expect(li.attributes("role")).toBeUndefined();
      expect(li.attributes("tabindex")).toBeUndefined();
    }
    const rows = w.findAll(".list__row");
    expect(rows.map((r) => r.element.tagName)).toEqual(["BUTTON", "BUTTON"]);
    expect(rows.map((r) => r.element.tabIndex)).toEqual([0, 0]);
  });

  it("有 href 的项是链接，不需要 interactive", () => {
    const w = track(
      mount(UiList, {
        props: { items: [{ title: "A", href: "/a" }, { title: "B" }] },
      }),
    );
    const rows = w.findAll(".list__row");
    expect(rows[0]!.element.tagName).toBe("A");
    expect(rows[0]!.attributes("href")).toBe("/a");
    /* 没有 interactive 时其余项是纯展示，不可聚焦 */
    expect(rows[1]!.element.tagName).toBe("DIV");
    expect(rows[1]!.element.tabIndex).toBe(-1);
  });

  it("href 与 interactive 混用：链接与按钮并存", () => {
    const w = track(
      mount(UiList, {
        props: { items: [{ title: "A", href: "/a" }, { title: "B" }], interactive: true },
      }),
    );
    const rows = w.findAll(".list__row");
    expect(rows[0]!.element.tagName).toBe("A");
    expect(rows[1]!.element.tagName).toBe("BUTTON");
    /* 链接项也要有可点样式（悬停 / 光标） */
    expect(rows.every((r) => r.classes().includes("list__row--interactive"))).toBe(true);
  });

  it("纯展示列表没有可点样式", () => {
    const w = track(
      mount(UiList, {
        props: { items: [{ title: "A" }], interactive: false, divided: false },
      }),
    );
    expect(w.get(".list__row").classes()).not.toContain("list__row--interactive");
    expect(w.get(".list").classes()).not.toContain("list--divided");
  });

  it("点按钮项发 select，带 item 与下标", async () => {
    const w = track(
      mount(UiList, { props: { items: [{ title: "A" }, { title: "B" }], interactive: true } }),
    );
    await w.findAll(".list__row")[1]!.trigger("click");
    const [item, index] = w.emitted("select")?.[0] ?? [];
    expect((item as { title: string }).title).toBe("B");
    expect(index).toBe(1);
  });

  it("渲染 icon 与 meta", () => {
    const w = track(
      mount(UiList, {
        props: { items: [{ title: "A", icon: "list", meta: "128" }] },
      }),
    );
    expect(w.find(".list__icon").exists()).toBe(true);
    expect(w.get(".list__meta").text()).toBe("128");
  });
});

describe("UiEmpty", () => {
  it("渲染标题、说明与默认图标", () => {
    const w = track(
      mount(UiEmpty, { props: { title: "暂无数据", desc: "换个筛选条件试试" } }),
    );
    expect(w.find(".empty__title").text()).toBe("暂无数据");
    expect(w.find(".empty__desc").text()).toBe("换个筛选条件试试");
  });

  it("操作插槽在提供时渲染", () => {
    const w = track(
      mount(UiEmpty, {
        props: { title: "空" },
        slots: { action: "<button>新建</button>" },
      }),
    );
    expect(w.find(".empty__action button").text()).toBe("新建");
  });

  it("不传操作插槽时不渲染操作区", () => {
    const w = track(mount(UiEmpty, { props: { title: "空" } }));
    expect(w.find(".empty__action").exists()).toBe(false);
  });

  /* 属性用 <p>，插槽用 <div>：<p> 的内容模型只允许行内元素，插槽里放
     列表或块级内容时浏览器会把 <p> 拆开，内容落到样式外面。
     标题的元素标签由 titleTag 决定，默认仍是 <p>。 */
  it("属性渲染成 <p>，插槽渲染成 <div> —— 插槽可以放块级内容", () => {
    const fromProps = track(mount(UiEmpty, { props: { title: "标题", desc: "说明" } }));
    expect(fromProps.get(".empty__title").element.tagName).toBe("P");
    expect(fromProps.get(".empty__desc").element.tagName).toBe("P");

    const fromSlots = track(
      mount(UiEmpty, {
        slots: {
          title: "<span>标题</span>",
          desc: "<ul><li>一</li><li>二</li></ul>",
        },
      }),
    );
    /* 标题的元素标签由 titleTag 决定，默认 p —— 插槽只换内容不换标签 */
    expect(fromSlots.get(".empty__title").element.tagName).toBe("P");
    expect(fromSlots.get(".empty__desc").element.tagName).toBe("DIV");
    expect(fromSlots.findAll(".empty__desc li").length).toBe(2);
  });

  it("图标插槽替换默认图标", () => {
    const w = track(
      mount(UiEmpty, { slots: { icon: '<img class="empty-art" src="/art.svg" alt="">' } }),
    );
    expect(w.find(".empty .icon").exists()).toBe(false);
    expect(w.find(".empty .empty-art").exists()).toBe(true);
  });

  it("titleTag 改变标题元素，不改视觉类", () => {
    const w = track(
      mount(UiEmpty, { props: { title: "收件箱是空的", titleTag: "h3" } }),
    );
    const title = w.get(".empty__title");
    expect(title.element.tagName).toBe("H3");
    expect(title.text()).toBe("收件箱是空的");

    const fromSlot = track(
      mount(UiEmpty, {
        props: { titleTag: "h2" },
        slots: { title: "<span>标题</span>" },
      }),
    );
    expect(fromSlot.get(".empty__title").element.tagName).toBe("H2");
  });
});

describe("UiSkeleton", () => {
  /* 单块模式的根节点就是 .skeleton。v2.1 加了 preset 后模板有分支，
     直接读 wrapper.attributes() 会落到 Fragment 上，改用 find 定位。 */
  it("默认视为装饰，带 aria-hidden", () => {
    const w = track(mount(UiSkeleton));
    expect(w.get(".skeleton").attributes("aria-hidden")).toBe("true");
  });

  it("传 label 时变成 role=status 并朗读", () => {
    const w = track(mount(UiSkeleton, { props: { label: "正在加载" } }));
    const el = w.get(".skeleton");
    expect(el.attributes("role")).toBe("status");
    expect(el.attributes("aria-label")).toBe("正在加载");
    expect(el.attributes("aria-hidden")).toBeUndefined();
  });

  it("尺寸样式透传", () => {
    const w = track(mount(UiSkeleton, { props: { width: "200px", height: "40px" } }));
    const style = w.get(".skeleton").attributes("style");
    expect(style).toContain("200px");
    expect(style).toContain("40px");
  });

  it("preset=card 渲染媒体块与三行文字", () => {
    const w = track(mount(UiSkeleton, { props: { preset: "card" } }));
    const set = w.get(".skeleton-set--card");
    expect(set.attributes("aria-hidden")).toBe("true");
    expect(set.findAll(".skeleton").length).toBe(4);
  });

  it("preset=list 按 rows 生成行数", () => {
    const w = track(mount(UiSkeleton, { props: { preset: "list", rows: 5 } }));
    expect(w.findAll(".skeleton-set__row").length).toBe(5);
  });

  it("preset=table 生成表头 + rows 行，每行 columns 列", () => {
    const w = track(mount(UiSkeleton, { props: { preset: "table", rows: 3, columns: 4 } }));
    const rows = w.findAll(".skeleton-set__row");
    expect(rows.length).toBe(4); // 1 表头 + 3 数据行
    expect(rows[0]!.findAll(".skeleton").length).toBe(4);
  });

  it("preset 形态也接受 label：整组变成一个 status", () => {
    const w = track(mount(UiSkeleton, { props: { preset: "paragraph", label: "正在加载" } }));
    const set = w.get(".skeleton-set");
    expect(set.attributes("role")).toBe("status");
    expect(set.attributes("aria-label")).toBe("正在加载");
    expect(set.attributes("aria-hidden")).toBeUndefined();
  });

  it("preset=card 的媒体位按 16:9 与卡片圆角，放进 .card 不会露方角", () => {
    const w = track(mount(UiSkeleton, { props: { preset: "card", class: "card" } }));
    const media = w.get(".skeleton-set__media");
    expect(media.classes()).toContain("skeleton");
    /* 圆角与比例由 CSS 类给，模板里不该再写死高度 */
    expect(media.attributes("style")).toBeUndefined();
  });
});

describe("UiSiteFooter", () => {
  it("渲染品牌区、链接区与底栏", () => {
    const w = track(
      mount(UiSiteFooter, {
        props: { tagline: "一句话说明", copyright: "© 2026 示例" },
        slots: {
          logo: "<span>品牌名</span>",
          default: '<a class="site-footer__link" href="a.html">链接一</a>',
          meta: "<span>v1.0</span>",
        },
      }),
    );
    expect(w.find(".site-footer__tagline").text()).toBe("一句话说明");
    expect(w.find(".site-footer__copy").text()).toBe("© 2026 示例");
    expect(w.findAll(".site-footer__link").length).toBe(1);
    expect(w.find(".site-footer__legal").text()).toBe("v1.0");
  });

  it("链接区带可访问名称，未传 tagline 时不渲染空段落", () => {
    const w = track(mount(UiSiteFooter, { props: { navLabel: "页脚导航" } }));
    expect(w.find("nav").attributes("aria-label")).toBe("页脚导航");
    expect(w.find(".site-footer__tagline").exists()).toBe(false);
    expect(w.find(".site-footer__copy").exists()).toBe(false);
  });
});

describe("registerIcons", () => {
  it("注册后 UiIcon 能渲染出自定义图形", async () => {
    registerIcons({ "test-shape": '<circle cx="12" cy="12" r="9" fill="currentColor"/>' });
    const w = track(mount(UiIcon, { props: { name: "test-shape" } }));
    expect(w.find("svg circle").exists()).toBe(true);
  });

  it("品牌表与界面表互不干扰", () => {
    registerIcons({ "test-brand": '<path d="M0 0h24v24H0z"/>' }, { brand: true });
    expect(hasIcon("test-brand")).toBe(false);
    expect(hasIcon("test-brand", { brand: true })).toBe(true);
  });

  it("未知图标渲染为空，不报错", () => {
    const w = track(mount(UiIcon, { props: { name: "definitely-not-exist" } }));
    expect(w.find("svg").element.children.length).toBe(0);
  });

  it("未知图标在控制台警告一次 —— 拼错和「本来就这样」在页面上一样", () => {
    const warns: string[] = [];
    const orig = console.warn;
    console.warn = (m: unknown) => warns.push(String(m));
    track(mount(UiIcon, { props: { name: "typo-icon-name" } }));
    console.warn = orig;
    expect(warns.filter((m) => m.includes("typo-icon-name"))).toHaveLength(1);
  });

  it("对象形态可以带非 24 视框", async () => {
    registerIcons({ "test-wide": { body: '<path d="M0 0h32v24H0z"/>', viewBox: "0 0 32 24" } });
    const w = track(mount(UiIcon, { props: { name: "test-wide", size: 32 } }));
    await nextTick();
    expect(w.get("svg").attributes("viewBox")).toBe("0 0 32 24");
  });

  it("填充路径自动按填充渲染，线性图标不误判", async () => {
    registerIcons({ "test-solid": '<path fill="currentColor" d="M4 4h16v16H4z"/>' });
    const solid = track(mount(UiIcon, { props: { name: "test-solid" } }));
    const line = track(mount(UiIcon, { props: { name: "search" } }));
    await nextTick();
    expect(solid.get("svg").classes()).toContain("icon--filled");
    expect(line.get("svg").classes()).not.toContain("icon--filled");
  });

  it("filled 显式传 false 时压过自动识别", async () => {
    registerIcons({ "test-solid-2": '<path fill="currentColor" d="M4 4h16v16H4z"/>' });
    const w = track(mount(UiIcon, { props: { name: "test-solid-2", filled: false } }));
    await nextTick();
    expect(w.get("svg").classes()).not.toContain("icon--filled");
  });

  it("挂载之后再注册也会更新 —— 异步注册不能静默失效", async () => {
    const w = track(mount(UiIcon, { props: { name: "test-late" } }));
    await nextTick();
    expect(w.get("svg").element.innerHTML).toBe("");

    registerIcons({ "test-late": '<path d="M1 1h22v22H1z"/>' });
    await nextTick();
    expect(w.get("svg").element.innerHTML).toContain("M1 1h22v22H1z");
  });

  it("填充图标不应用 strokeWidth —— 没有描边可调", async () => {
    registerIcons({ "test-solid-3": '<path fill="currentColor" d="M4 4h16v16H4z"/>' });
    const w = track(mount(UiIcon, { props: { name: "test-solid-3", strokeWidth: 2 } }));
    await nextTick();
    expect(w.get("svg").attributes("style")).toBeUndefined();
  });
});

/* ---------- UiTabs：禁用与标签锚点 ---------- */

describe("UiTabs 禁用单个标签", () => {
  const tabs = [
    { id: "a", label: "甲" },
    { id: "b", label: "乙（禁用）", disabled: true },
    { id: "c", label: "丙" },
  ];

  it("禁用项仍渲染，但带 disabled 与 aria-disabled", () => {
    const w = track(mount(UiTabs, { props: { tabs } }));
    const btns = w.findAll('[role="tab"]');
    expect(btns.length).toBe(3);
    expect(btns[1]!.attributes("disabled")).toBeDefined();
    expect(btns[1]!.attributes("aria-disabled")).toBe("true");
    expect(btns[1]!.classes()).toContain("tabs__tab--disabled");
  });

  it("点禁用项不切换、不发事件", async () => {
    const w = track(mount(UiTabs, { props: { tabs } }));
    await w.findAll('[role="tab"]')[1]!.trigger("click");
    expect(w.emitted("update:modelValue")).toBeUndefined();
  });

  it("初始选中跳过禁用项（第一项禁用时选下一个可用项）", () => {
    const w = track(
      mount(UiTabs, {
        props: { tabs: [{ id: "x", label: "禁", disabled: true }, { id: "y", label: "可" }] },
      }),
    );
    const selected = w.findAll('[role="tab"]').filter((b) => b.attributes("aria-selected") === "true");
    expect(selected.length).toBe(1);
    expect(selected[0]!.text()).toBe("可");
  });

  it("受控值指向禁用项时退到第一个可用项，并发事件通知父级", async () => {
    const w = track(
      mount(UiTabs, { props: { tabs, modelValue: "b" } }),
    );
    const selected = w.findAll('[role="tab"]').filter((b) => b.attributes("aria-selected") === "true");
    expect(selected.length).toBe(1);
    expect(selected[0]!.text()).toBe("甲");
    /* 受控模式下要通知出去，否则父级的 modelValue 还停在禁用项上 */
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["a"]);
  });

  it("全部禁用时不退（不退成空串，否则所有面板都隐藏）", () => {
    const allDisabled = [
      { id: "a", label: "甲", disabled: true },
      { id: "b", label: "乙", disabled: true },
    ];
    const w = track(mount(UiTabs, { props: { tabs: allDisabled } }));
    /* 不崩、有 tab 渲染出来 */
    expect(w.findAll('[role="tab"]').length).toBe(2);
    expect(w.emitted("update:modelValue")).toBeUndefined();
  });

  it("方向键跳过禁用项", async () => {
    const w = track(mount(UiTabs, { props: { tabs, attachTo: document.body } }));
    const btns = w.findAll('[role="tab"]');
    await btns[0]!.trigger("keydown", { key: "ArrowRight" });
    /* 从「甲」按 → 应到「丙」，而不是停在禁用的「乙」 */
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["c"]);
  });
});

describe("UiTabs 标签内容插槽", () => {
  it("#tab-<id> 替换标签内容，label 可省略", () => {
    const w = track(
      mount(UiTabs, {
        props: { tabs: [{ id: "inbox" }, { id: "alert" }] },
        slots: {
          "tab-inbox": `<span class="probe">收件箱 12</span>`,
          inbox: `<div>面板一</div>`,
          alert: `<div>面板二</div>`,
        },
      }),
    );
    const first = w.findAll('[role="tab"]')[0]!;
    expect(first.find(".probe").exists()).toBe(true);
    expect(first.text()).toContain("收件箱 12");
  });

  it("没有 #tab-<id> 时退回 label", () => {
    const w = track(
      mount(UiTabs, { props: { tabs: [{ id: "a", label: "甲" }] } }),
    );
    expect(w.find(".tabs__label").text()).toBe("甲");
  });
});
