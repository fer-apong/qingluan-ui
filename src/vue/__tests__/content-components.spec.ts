import { describe, expect, it, vi, afterEach } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiPagination from "../components/UiPagination.vue";
import UiSteps from "../components/UiSteps.vue";
import UiBreadcrumb from "../components/UiBreadcrumb.vue";
import UiEmpty from "../components/UiEmpty.vue";
import UiSkeleton from "../components/UiSkeleton.vue";
import UiSiteFooter from "../components/UiSiteFooter.vue";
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
});

describe("UiBreadcrumb", () => {
  it("除最后一项外都是链接", () => {
    const w = track(
      mount(UiBreadcrumb, {
        props: {
          items: [
            { text: "首页", href: "/" },
            { text: "产品", href: "/products" },
            { text: "详情" },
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
        props: { items: [{ text: "首页", href: "/" }, { text: "当前", href: "/now" }] },
      }),
    );
    expect(w.findAll("a").length).toBe(1);
    expect(w.find(".breadcrumb__current").text()).toBe("当前");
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

  it("preset 形态不接受 label：整体仍是装饰", () => {
    const w = track(mount(UiSkeleton, { props: { preset: "paragraph", label: "加载中" } }));
    expect(w.get(".skeleton-set").attributes("aria-hidden")).toBe("true");
    expect(w.find('[role="status"]').exists()).toBe(false);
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
});
