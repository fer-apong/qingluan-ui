import { defineComponent, h, ref } from "vue";
import IconWall from "./IconWall.vue";
import {
  UiEmpty,
  UiSkeleton,
  UiCard,
  UiBreadcrumb,
  UiList,
  UiSteps,
  UiStepTabs,
  UiBackToTop,
  UiTooltip,
  UiIcon,
  UiIconButton,
  UiProse,
  UiPageHead,
  UiVisuallyHidden,
  UiModal,
  UiDrawer,
  UiPopover,
  UiToast,
  UiUpload,
  UiSlider,
  UiCardSelect,
  UiMultiSelect,
  UiDatePicker,
  UiSiteHeader,
  UiSiteFooter,
  UiSideNav,
  UiThemeToggle,
  UiLocaleProvider,
  UiPagination,
} from "@/vue";

/* ============================================================
   其余组件的演示岛
   ------------------------------------------------------------
   这一批组件结构简单或需要触发状态（弹窗、抽屉），统一放在一个
   文件里做渲染函数 —— 每个都单独建 .vue 会让目录变得很碎。

   每个岛只演示「最常见的一种用法」，完整用法看各自的组件页。
   ============================================================ */

/* ---------- 空状态 ---------- */
export const DemoEmpty = defineComponent({
  setup() {
    return () =>
      h("div", { class: "demo__grid" }, [
        h(
          "div",
          { class: "demo__item" },
          [
            h("span", { class: "demo__lab" }, "还没有：引导创建"),
            h(UiEmpty, {
              icon: "package",
              title: "还没有添加产品",
              desc: "添加后可以在这里管理产品信息、使用要点和试验数据",
            }, {
              action: () =>
                h("button", { class: "btn btn--primary btn--sm", type: "button" }, "添加第一个产品"),
            }),
          ],
        ),
        h(
          "div",
          { class: "demo__item" },
          [
            h("span", { class: "demo__lab" }, "没找到：引导退出筛选"),
            h(UiEmpty, {
              icon: "search",
              title: "没有找到匹配的产品",
              desc: "试试更换关键词，或搜索产品编号",
            }, {
              action: () =>
                h("button", { class: "btn btn--outline btn--sm", type: "button" }, "清除筛选"),
            }),
          ],
        ),
      ]);
  },
});

/* ---------- 骨架屏 ---------- */
export const DemoSkeleton = defineComponent({
  setup() {
    return () =>
      h("div", { class: "demo__grid" }, [
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "preset=card"),
          h(UiSkeleton, { preset: "card", class: "card" }),
        ]),
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "preset=list"),
          h(UiSkeleton, { preset: "list", rows: 3 }),
        ]),
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "preset=table"),
          h(UiSkeleton, { preset: "table", rows: 3, columns: 4 }),
        ]),
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "preset=paragraph"),
          h(UiSkeleton, { preset: "paragraph", rows: 4 }),
        ]),
      ]);
  },
});

/* ---------- 卡片 ---------- */
export const DemoCard = defineComponent({
  setup() {
    return () =>
      h("div", { class: "demo__grid" }, [
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "基础"),
          h(UiCard, { title: "标准装", text: "适合团队日常使用，供应稳定，10 件/套" }),
        ]),
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "可点击"),
          h(UiCard, {
            title: "型号 A1",
            text: "入门型号，适合小团队",
            href: "#",
            interactive: true,
          }),
        ]),
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "带底栏"),
          h(UiCard, { title: "升级版", text: "更高配置" }, {
            footer: () => h("span", { class: "mono" }, "¥ 2,999"),
          }),
        ]),
      ]);
  },
});

/* ---------- 面包屑 ---------- */
export const DemoBreadcrumb = defineComponent({
  setup() {
    const items = [
      { label: "首页", href: "#" },
      { label: "产品", href: "#" },
      { label: "型号 A1" },
    ];
    return () => h(UiBreadcrumb, { items });
  },
});

/* ---------- 列表 ---------- */
export const DemoList = defineComponent({
  setup() {
    const items = [
      { title: "笔记本电脑", desc: "型号 A1 · 在售" },
      { title: "显示器", desc: "27 寸 · 在售" },
      { title: "键鼠外设", desc: "缺货" },
    ];
    return () => h(UiList, { items, divided: true, interactive: true });
  },
});

/* ---------- 步骤条 ---------- */
export const DemoSteps = defineComponent({
  setup() {
    const items = [{ title: "填写资料" }, { title: "确认信息" }, { title: "提交审核" }];
    return () => h(UiSteps, { items, active: 1, label: "发布流程" });
  },
});

/* ---------- 步骤导航（可点击 + 面板） ---------- */
export const DemoStepTabs = defineComponent({
  setup() {
    /* 用组件自己的非受控状态：演示要能点，不能让文档站替它管 modelValue */
    const steps = [
      { id: "fill", label: "填写资料" },
      { id: "confirm", label: "确认信息" },
      { id: "submit", label: "提交审核" },
    ];
    const panels: Record<string, string> = {
      fill: "第一步：填写标题、描述与负责人。",
      confirm: "第二步：核对信息。这里可以放只读摘要。",
      submit: "第三步：提交后进入审核队列。",
    };

    return () =>
      h(
        UiStepTabs,
  UiBackToTop,
        { steps, label: "发布流程" },
        Object.fromEntries(
          steps.map((s) => [s.id, () => h("p", { class: "sub" }, panels[s.id]!)]),
        ),
      );
  },
});

/* ---------- 回到顶部 ---------- */
export const DemoBackToTop = defineComponent({
  setup() {
    /* 演示里不能真让它 Teleport 到 body 去抢真实页面的滚动 ——
       那样截图里会多一个气泡，且和学生真实使用时的位置不一致。
       这里画一个静态的正圆按钮，尺寸与样式完全一致，
       行为由右侧那段可复制代码负责。 */
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h("button", { class: "back-to-top back-to-top--visible", type: "button", "aria-label": "回到顶部", style: "position:static" },
          [h(UiIcon, { name: "arrow-up", size: 20 })]),
        h("span", { class: "sub" }, "滚过 400px 后出现，悬浮在视口右下角"),
      ]);
  },
});

/* ---------- 文字提示 ---------- */
export const DemoTooltip = defineComponent({
  setup() {
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h(UiTooltip, { content: "复制到剪贴板" }, {
          default: () =>
            h("button", { class: "icon-btn", type: "button", "aria-label": "复制" }, [
              h(UiIcon, { name: "copy", size: 20 }),
            ]),
        }),
      ]);
  },
});

/* ---------- 图标 ---------- */
export const DemoIcon = defineComponent({
  setup() {
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline", style: "gap: var(--space-4)" }, [
        h(UiIcon, { name: "search", size: 16 }),
        h(UiIcon, { name: "search", size: 20 }),
        h(UiIcon, { name: "search", size: 24 }),
        h(UiIcon, { name: "search", size: 32 }),
        h(UiIcon, { name: "search", size: 48 }),
      ]);
  },
});

/* ---------- 图标按钮 ----------
   两档尺寸 + 危险态 + 禁用一起摆，比只摆一个更能看出差别。
   点击要真能响应 —— 演示里看起来可点的东西必须真能点。 */
export const DemoIconButton = defineComponent({
  setup() {
    const count = ref(0);
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h(UiIconButton, {
          icon: "search",
          label: "搜索",
          onClick: () => (count.value += 1),
        }),
        h(UiIconButton, {
          icon: "settings",
          label: "设置",
          size: "sm",
          onClick: () => (count.value += 1),
        }),
        h(UiIconButton, {
          icon: "trash",
          label: "删除这条记录",
          tone: "danger",
          onClick: () => (count.value += 1),
        }),
        h(UiIconButton, { icon: "copy", label: "复制", disabled: true }),
        h("span", { class: "sub" }, `点了 ${count.value} 次`),
      ]);
  },
});

/* ---------- 组件接口（图标页 04 节） ----------
   这一节原本只有一段代码没有任何渲染结果 —— 讲的就是「这五个属性
   各长什么样」，却看不到样子。每个格子上面是效果、下面是产生它的属性，
   与旁边那段可复制代码一一对应。 */
export const DemoIconInterface = defineComponent({
  setup() {
    const item = (caption: string, ...nodes: unknown[]) =>
      h("div", { class: "demo__item" }, [
        h("span", { class: "demo__lab" }, caption),
        h("div", { style: "display:flex; align-items:center; gap:var(--space-4); min-height:32px" }, nodes),
      ]);

    return () =>
      h("div", { class: "cdemo__row" }, [
        h("div", { class: "demo__grid" }, [
          item("name=\"search\"　默认 20px", h(UiIcon, { name: "search" })),
          item(":size=\"24\"", h(UiIcon, { name: "search", size: 24 })),
          item("name=\"github\" brand", h(UiIcon, { name: "github", brand: true, size: 24 })),
          item("name=\"star-filled\" filled", h(UiIcon, { name: "star-filled", filled: true, size: 24 })),
          item("label=\"关闭\"", h(UiIcon, { name: "x", label: "关闭", size: 24 })),
          item(":stroke-width=\"1.25\"", h(UiIcon, { name: "alert-triangle", strokeWidth: 1.25, size: 24 })),
        ]),
      ]);
  },
});

/* ---------- 尺寸（图标页 05 节） ----------
   每个尺寸放在虚线框里，框宽比图标大一号 —— 一眼能看出相对大小。
   之前这段是手写 <svg><use href="…sprite.svg#id">，与「演示由组件
   产出」的规矩冲突，且图标改名时不会有人发现它空了。 */
const ICON_SIZE_NOTES: Array<[16 | 20 | 24 | 32 | 48, string, string]> = [
  [16, "16px", "表格内、紧凑标签"],
  [20, "20px 默认", "正文内、说明文字"],
  [24, "24px", "按钮内、列表项"],
  [32, "32px", "空状态"],
  [48, "48px", "大空状态、功能入口"],
];

export const DemoIconSizes = defineComponent({
  setup() {
    return () =>
      h("div", { class: "cdemo__row" }, [
        h(
          "div",
          { class: "size-row" },
          ICON_SIZE_NOTES.map(([size, label, note]) =>
            h("div", { class: "it" }, [
              h(
                "div",
                { class: "box", style: `width:${size + 40}px;height:${size + 40}px` },
                [h(UiIcon, { name: "search", size })],
              ),
              h("span", { class: "lb" }, label),
              h("span", { class: "lb lb--note" }, note),
            ]),
          ),
        ),
      ]);
  },
});

/* ---------- 图标墙（图标页 06 / 07 节） ----------
   演示岛只能按名字挂载、不能传 props，所以两个库各包一层。 */
export const DemoIconWall = defineComponent({
  setup: () => () => h(IconWall, { set: "ui" }),
});

export const DemoBrandWall = defineComponent({
  setup: () => () => h(IconWall, { set: "brand" }),
});

/* ---------- 长文本排版 ---------- */
export const DemoProse = defineComponent({
  setup() {
    return () =>
      h(UiProse, null, {
        default: () => [
          h("h2", null, "长文排版"),
          h("p", null, "正文段落。prose 给标题、段落、列表、引用套上统一的排版规则。"),
          h("ul", null, [h("li", null, "列表项一"), h("li", null, "列表项二")]),
        ],
      });
  },
});

/* ---------- 页面标题区 ---------- */
export const DemoPageHead = defineComponent({
  setup() {
    return () =>
      h(UiPageHead, { title: "页面标题", lead: "一句话说明这个页面解决什么问题。" }, {
        meta: () => [h("span", null, "版本 v2.0.0"), h("span", null, "更新于 2026-10-26")],
      });
  },
});

/* ---------- 仅读屏可见 ---------- */
export const DemoVisuallyHidden = defineComponent({
  setup() {
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h("button", { class: "btn btn--outline", type: "button" }, [
          "按钮",
          h(UiVisuallyHidden, null, { default: () => "，打开筛选面板" }),
        ]),
        h("span", { class: "sub" }, "（页面上看不到那段补充说明，读屏会念出来）"),
      ]);
  },
});

/* ---------- 对话框 ---------- */
export const DemoModal = defineComponent({
  setup() {
    const open = ref(false);
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h("button", { class: "btn btn--primary", type: "button", onClick: () => (open.value = true) }, "打开对话框"),
        h(UiModal, {
          open: open.value,
          title: "确认删除",
          "onUpdate:open": (v: boolean) => (open.value = v),
        }, {
          default: () => "删除后无法恢复，确定继续吗？",
          footer: () => [
            h("button", { class: "btn btn--outline", type: "button", onClick: () => (open.value = false) }, "取消"),
            h("button", { class: "btn btn--danger", type: "button", onClick: () => (open.value = false) }, "删除"),
          ],
        }),
      ]);
  },
});

/* ---------- 抽屉 ---------- */
export const DemoDrawer = defineComponent({
  setup() {
    const open = ref(false);
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h("button", { class: "btn btn--outline", type: "button", onClick: () => (open.value = true) }, "打开抽屉"),
        h(UiDrawer, {
          open: open.value,
          title: "筛选",
          side: "right",
          "onUpdate:open": (v: boolean) => (open.value = v),
        }, {
          default: () => "筛选项放在这里。抽屉内容区独立滚动，头部与底部固定。",
          footer: () => [
            h("button", { class: "btn btn--outline", type: "button", onClick: () => (open.value = false) }, "重置"),
            h("button", { class: "btn btn--primary", type: "button", onClick: () => (open.value = false) }, "应用"),
          ],
        }),
      ]);
  },
});

/* ---------- 浮层 ---------- */
export const DemoPopover = defineComponent({
  setup() {
    return () =>
      h("div", { class: "cdemo__row" }, [
        h(UiPopover, { role: "menu" }, {
          trigger: () => "打开菜单",
          default: () => [
            h("button", { class: "dropdown__item", type: "button", role: "menuitem" }, "编辑"),
            h("button", { class: "dropdown__item", type: "button", role: "menuitem" }, "复制链接"),
          ],
        }),
      ]);
  },
});

/* ---------- 轻提示（静态展示三种语气） ---------- */
export const DemoToast = defineComponent({
  setup() {
    return () =>
      h("div", { class: "demo__grid" }, [
        h("div", { class: "toast toast--success" }, [
          h("div", null, [
            h("div", { class: "toast__title" }, "提交成功"),
            h("div", { class: "toast__desc" }, "我们会在 3 个工作日内与您联系"),
          ]),
        ]),
        h("div", { class: "toast toast--warning" }, [
          h("div", null, [
            h("div", { class: "toast__title" }, "库存不足"),
            h("div", { class: "toast__desc" }, "当前仅剩 120 件"),
          ]),
        ]),
        h("div", { class: "toast toast--error" }, [
          h("div", null, [
            h("div", { class: "toast__title" }, "提交失败"),
            h("div", { class: "toast__desc" }, "网络异常，请稍后重试"),
          ]),
        ]),
      ]);
  },
});

/* ---------- 上传 ---------- */
export const DemoUpload = defineComponent({
  setup() {
    return () =>
      h("div", { class: "demo__grid" }, [
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "默认拖拽区"),
          h(UiUpload, {
            label: "资质证明",
            hint: "支持 PDF、JPG、PNG，单个不超过 10 MB",
            accept: ".pdf,.jpg,.png",
          }),
        ]),
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "紧凑型 · 嵌在表单里"),
          h(UiUpload, { label: "上传资质", hint: "PDF，不超过 5 MB", size: "sm", accept: ".pdf" }),
        ]),
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "禁用"),
          h(UiUpload, { label: "已锁定", hint: "当前不可上传", disabled: true }),
        ]),
      ]);
  },
});

/* ---------- 滑块 ---------- */
export const DemoSlider = defineComponent({
  setup() {
    const single = ref(500);
    const span = ref<[number, number]>([200, 680]);
    return () =>
      h("div", { class: "demo__grid" }, [
        h("div", { class: "demo__item", style: "grid-column: 1 / -1" }, [
          h("span", { class: "demo__lab" }, "单值"),
          h(UiSlider, {
            modelValue: single.value,
            "onUpdate:modelValue": (v: number) => (single.value = v),
            label: "采购数量",
            suffix: "件",
            min: 0,
            max: 1000,
            ticks: [0, 250, 500, 750, 1000],
          }),
        ]),
        h("div", { class: "demo__item", style: "grid-column: 1 / -1" }, [
          h("span", { class: "demo__lab" }, "区间 · 两端不会交叉"),
          h(UiSlider, {
            range: span.value,
            "onUpdate:range": (v: [number, number]) => (span.value = v),
            label: "价格区间",
            suffix: "元",
            min: 0,
            max: 1000,
          }),
        ]),
        h("div", { class: "demo__item" }, [
          h("span", { class: "demo__lab" }, "禁用"),
          h(UiSlider, { modelValue: 40, label: "已锁定", disabled: true }),
        ]),
      ]);
  },
});

/* ---------- 卡片式单选 ---------- */
export const DemoCardSelect = defineComponent({
  setup() {
    const plan = ref("std");
    const options = [
      { value: "std", label: "标准装", desc: "适合团队日常使用，10 件/套" },
      { value: "trial", label: "试用装", desc: "适合小团队试用，2 件/套" },
      { value: "big", label: "大包装", desc: "50 件/套，价格更优" },
    ];
    return () =>
      h(UiCardSelect, {
        modelValue: plan.value,
        "onUpdate:modelValue": (v: string | number) => (plan.value = v as string),
        label: "选择方案",
        options,
      });
  },
});

/* ---------- 多选下拉 ---------- */
export const DemoMultiSelect = defineComponent({
  setup() {
    const picked = ref<(string | number)[]>(["laptop", "monitor"]);
    const options = [
      { value: "laptop", label: "笔记本电脑" },
      { value: "monitor", label: "显示器" },
      { value: "mouse", label: "键鼠外设" },
      { value: "disk", label: "存储设备" },
    ];
    return () =>
      h(UiMultiSelect, {
        modelValue: picked.value,
        "onUpdate:modelValue": (v: (string | number)[]) => (picked.value = v),
        label: "品类",
        options,
      });
  },
});

/* ---------- 日期选择 ---------- */
export const DemoDatePicker = defineComponent({
  setup() {
    const date = ref("2026-10-01");
    return () =>
      h(UiDatePicker, {
        modelValue: date.value,
        "onUpdate:modelValue": (v: string) => (date.value = v),
        label: "交付日期",
        min: "2026-10-01",
        max: "2026-12-31",
      });
  },
});

/* ---------- 页头 ---------- */
export const DemoSiteHeader = defineComponent({
  setup() {
    const links = [
      { href: "#", label: "产品" },
      { href: "#", label: "方案" },
      { href: "#", label: "文档" },
    ];
    return () =>
      h("div", { class: "cdemo__row" }, [
        h(UiSiteHeader, { links, brand: "产品名", layout: "single" }),
      ]);
  },
});

/* ---------- 页脚 ---------- */
export const DemoSiteFooter = defineComponent({
  setup() {
    const groups = [
      { title: "产品", links: [{ href: "#", label: "全部产品" }, { href: "#", label: "定价" }] },
      { title: "支持", links: [{ href: "#", label: "帮助中心" }, { href: "#", label: "联系" }] },
    ];
    return () =>
      h(UiSiteFooter, {
        groups,
        tagline: "跨项目复用的视觉与交互基准",
        copyright: "© 2026 某某公司",
      });
  },
});

/* ---------- 侧边导航 ---------- */
export const DemoSideNav = defineComponent({
  setup() {
    const mode = ref<"full" | "mini" | "hidden">("full");
    const active = ref("orders");
    const groups = [
      {
        id: "trade",
        title: "交易",
        items: [
          { id: "orders", label: "订单", icon: "list", badge: 12 },
          {
            id: "products",
            label: "商品",
            icon: "package",
            children: [
              { id: "product-list", label: "商品列表" },
              { id: "product-cats", label: "分类管理" },
            ],
          },
        ],
      },
      {
        id: "settings",
        title: "设置",
        items: [{ id: "team", label: "成员", icon: "users" }],
      },
    ];
    return () =>
      h("div", {
        style: "height: 320px; display: flex; border: var(--border-width) solid var(--border-subtle); border-radius: var(--radius-media); overflow: hidden",
      }, [
        h(UiSideNav, {
          groups,
          activeId: active.value,
          mode: mode.value,
          brand: "后台管理",
          showModeToggle: true,
          "onUpdate:mode": (v: "full" | "mini" | "hidden") => (mode.value = v),
          onNavigate: (item: { id: string }) => (active.value = item.id),
        }),
      ]);
  },
});

/* ---------- 主题切换 ---------- */
export const DemoThemeToggle = defineComponent({
  setup() {
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline", style: "gap: var(--space-4)" }, [
        h(UiThemeToggle),
        h("span", { class: "sub" }, "点一下循环：浅色 → 深色 → 跟随系统。偏好存在 localStorage。"),
      ]);
  },
});

/* ---------- 语言上下文 ---------- */
export const DemoLocaleProvider = defineComponent({
  setup() {
    const locale = ref<"zh-CN" | "en">("zh-CN");
    return () =>
      h("div", { class: "cdemo__row cdemo__row--stack" }, [
        h("div", { style: "display: flex; gap: var(--space-2)" }, [
          h("button", {
            class: locale.value === "zh-CN" ? "btn btn--primary btn--sm" : "btn btn--outline btn--sm",
            type: "button",
            onClick: () => (locale.value = "zh-CN"),
          }, "中文"),
          h("button", {
            class: locale.value === "en" ? "btn btn--primary btn--sm" : "btn btn--outline btn--sm",
            type: "button",
            onClick: () => (locale.value = "en"),
          }, "English"),
        ]),
        /* 只包一个分页：切换语言后它的 aria-label 与翻页按钮名称会跟着变 */
        h(UiLocaleProvider, { locale: locale.value }, {
          default: () => h(UiPagination, { page: 3, totalPages: 12 }),
        }),
        h("span", { class: "sub" }, "组件的内置文案（上一页 / 第 N 页）跟着语言包切换；业务文案不受影响。"),
      ]);
  },
});
