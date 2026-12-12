import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, type PropType } from "vue";
import { registerIcons, UiButton } from "@/vue";
import IconWall from "./IconWall.vue";
/* ⚠️ 演示图片必须 import，不能写成运行时字符串。
   `src: "../demo/hero-workspace.webp"` 这类写法 Vite 看不见 —— 它只处理
   import 与模板里的静态 src。结果是 dev 下 docs/ 直接提供服务而正常，
   preview / 部署后那个路径 404，hero 只剩渐变层，白字压白底。
   实测这条 404 让 page-head 页的三行 hero 文案全部「不可读」，
   而 check:contrast 只看到 CSS 背景、判不出对错。 */
import heroWorkspace from "../../../demo/hero-workspace.webp";
import heroWorkspace960 from "../../../demo/hero-workspace-960.webp";
import {
  UiEmpty,
  UiField,
  UiInput,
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
  UiPopover,
  UiUpload,
  UiSlider,
  UiCardSelect,
  UiMultiSelect,
  UiDatePicker,
  UiSiteHeader,
  UiSiteFooter,
  UiDarkModeToggle,
  UiBrandPicker,
  UiLocaleProvider,
  UiPagination,
  THEME_PRESETS,
  uiLocales,
  registerUiLocale,
  useUiLocale,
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
  props: {
    variant: {
      type: String as PropType<"create" | "filter" | "icon" | "title" | "desc" | "actions">,
      default: "create",
    },
  },
  setup(props) {
    /* 一个岛只演示一种语义或一条插槽，代码块才对得上：
       create   还没创建过：主按钮引导创建
       filter   筛选没结果：次按钮引导退出筛选
       icon     #icon：图标外面加一层底色（换成 <img> 就是插画）
       title    #title：标题旁加状态徽章
       desc     #desc：说明里放行内代码
       actions  #action：两个动作并排，主次分明 */
    const btn = (text: string, variant = "btn--primary") =>
      h("button", { class: `btn ${variant} btn--sm`, type: "button" }, text);

    return () => {
      switch (props.variant) {
        case "filter":
          return h(
            UiEmpty,
            {
              icon: "search",
              title: "没有找到匹配的产品",
              desc: "试试更换关键词，或搜索产品编号",
            },
            { action: () => btn("清除筛选", "btn--outline") },
          );

        case "icon":
          return h(
            UiEmpty,
            { title: "还没有绑定支付方式", desc: "绑定后才能开通自动续费" },
            {
              icon: () =>
                h("span", { class: "empty-icon-badge" }, [
                  h(UiIcon, { name: "credit-card", size: 32 }),
                ]),
              action: () => btn("绑定支付方式"),
            },
          );

        case "title":
          return h(
            UiEmpty,
            { icon: "credit-card", desc: "绑定后才能开通自动续费" },
            {
              title: () =>
                h("span", { class: "empty-title-row" }, [
                  h("span", "还没有绑定支付方式"),
                  h("span", { class: "tag tag--warning" }, "必需"),
                ]),
              action: () => btn("绑定支付方式"),
            },
          );

        case "desc":
          return h(
            UiEmpty,
            { icon: "upload", title: "还没有导入任何数据" },
            {
              desc: () =>
                h("span", { class: "empty-formats" }, [
                  "支持 ",
                  h("code", ".xlsx"),
                  " 与 ",
                  h("code", ".csv"),
                  "，单文件不超过 ",
                  h("code", "10 MB"),
                  "。",
                ]),
              action: () => btn("导入文件"),
            },
          );

        case "actions":
          return h(
            UiEmpty,
            {
              icon: "package",
              title: "还没有添加产品",
              desc: "从零新建，或先用模板带入示例数据",
            },
            { action: () => [btn("新建产品"), btn("从模板导入", "btn--outline")] },
          );

        default:
          return h(
            UiEmpty,
            {
              icon: "package",
              title: "还没有添加产品",
              desc: "添加后可以在这里管理产品信息、使用要点和试验数据",
            },
            { action: () => btn("添加第一个产品") },
          );
      }
    };
  },
});

/* ---------- 骨架屏 ---------- */
export const DemoSkeleton = defineComponent({
  props: {
    variant: {
      type: String as PropType<
        "card" | "list" | "table" | "paragraph" | "block" | "in-card" | "states"
      >,
      default: "card",
    },
  },
  setup(props) {
    /* 一个岛只演示一种形状，右侧代码块才能与演示逐字对应：
       card      媒体 + 三行文字（放进 .card 里看真实效果）
       list      头像 + 两行，按 rows 重复
       table     表头 + rows 行 × columns 列
       paragraph 多行正文，末行短
       block     单块：width / height / radius
       in-card   骨架嵌进 UiCard：媒体位与正文各填骨架
       states    三态切换：加载中 / 有数据 / 空，按钮真能切 */

    /* 三态演示的状态要在 setup 里建一次，不能放在 render 里 ——
       每次渲染都 new 一个 ref，点按钮就再也改不动了。 */
    const state = ref<"loading" | "ready" | "empty">("loading");
    const invited = ref(false);
    const members = [
      { title: "陈静", desc: "产品 · 2026-09 加入", href: "#chen" },
      { title: "李明远", desc: "研发 · 2026-08 加入", href: "#li" },
      { title: "王珂", desc: "设计 · 2026-07 加入", href: "#wang" },
    ];
    const chip = (label: string, value: "loading" | "ready" | "empty") =>
      h(
        "button",
        {
          class: `btn btn--sm ${state.value === value ? "btn--primary" : "btn--outline"}`,
          type: "button",
          "aria-pressed": state.value === value,
          onClick: () => {
            state.value = value;
            if (value !== "empty") invited.value = false;
          },
        },
        label,
      );

    return () => {
      switch (props.variant) {
        case "list":
          return h("div", { class: "skdemo" }, [
            h(UiSkeleton, { preset: "list", rows: 3 }),
          ]);
        case "table":
          return h("div", { class: "skdemo" }, [
            h(UiSkeleton, { preset: "table", rows: 3, columns: 4 }),
          ]);
        case "paragraph":
          return h("div", { class: "skdemo" }, [
            h(UiSkeleton, { preset: "paragraph", rows: 4 }),
          ]);
        case "block":
          /* 单块的真正用途：预设覆盖不到的形状，自己拼。
             三块 + 外层 flex 就是「一行行往下排」，间距由外层给。 */
          return h("div", { class: "skdemo" }, [
            h("div", { class: "sk-stack" }, [
              h(UiSkeleton, { width: "100%", height: "120px", radius: "lg" }),
              h(UiSkeleton, { width: "72%", height: "15px" }),
              h(UiSkeleton, { width: "48%", height: "12px" }),
            ]),
          ]);
        case "in-card":
          /* 骨架嵌进真实组件：媒体位用 height:100% 铺满 card__media 的
             16:9 裁切带，正文三行放进默认插槽。骨架跟着卡片结构走，
             内容出现时卡片高度不跳。 */
          return h("div", { class: "skdemo" }, [
            h(UiCard, null, {
              media: () => h(UiSkeleton, { width: "100%", height: "100%" }),
              default: () =>
                h("div", { class: "sk-card-body" }, [
                  h(UiSkeleton, { width: "62%", height: "15px" }),
                  h(UiSkeleton, { width: "88%", height: "12px" }),
                  h(UiSkeleton, { width: "44%", height: "12px" }),
                ]),
            }),
          ]);
        case "states":
          return h("div", { class: "skdemo skdemo--wide" }, [
            h("div", { class: "sk-states-bar" }, [
              chip("加载中", "loading"),
              chip("有数据", "ready"),
              chip("空", "empty"),
            ]),
            state.value === "loading"
              ? h(
                  "div",
                  { "aria-busy": "true" },
                  [h(UiSkeleton, { preset: "list", rows: 3, label: "正在加载成员列表" })],
                )
              : state.value === "empty"
                ? h(
                    UiEmpty,
                    {
                      icon: "users",
                      title: "还没有成员",
                      desc: "邀请后他们会出现在这里",
                    },
                    {
                      action: () =>
                        h(
                          "button",
                          {
                            class: "btn btn--primary btn--sm",
                            type: "button",
                            onClick: () => {
                              invited.value = true;
                              state.value = "ready";
                            },
                          },
                          "邀请成员",
                        ),
                    },
                  )
                : h("div", null, [
                    h(UiList, { items: members, divided: true }),
                    invited.value
                      ? h("p", { class: "sk-demo-note" }, "已邀请 1 位成员")
                      : null,
                  ]),
          ]);
        default:
          return h("div", { class: "skdemo" }, [
            h(UiSkeleton, { preset: "card", class: "card" }),
          ]);
      }
    };
  },
});

/* ---------- 卡片 ----------
   变体名与组件页的演示标记一一对应，**一个变体只演示一件事**：
     basic        ① 基础：标题 + 正文
     interactive  ① 可点击：整块是 <a>
     media        ④ #media：顶部媒体区
     title        ④ #title：标题行加徽章
     footer       ④ #footer：价格 + 两个动作
     rich         ② 默认插槽：正文放列表
     flush        ④ padded=false：内容贴边
   ⚠️ 演示类名用单横线前缀（card-media-fill 等），避开 .card__*。 */
export const DemoCard = defineComponent({
  props: {
    variant: {
      type: String as PropType<
        | "basic"
        | "interactive"
        | "media"
        | "title"
        | "footer"
        | "footer-note"
        | "rich"
        | "flush"
        | "head"
      >,
      default: "basic",
    },
  },
  setup(props) {
    const media = () =>
      h("div", { class: "card-media-fill" }, [h(UiIcon, { name: "photo", size: 40 })]);

    return () => {
      if (props.variant === "media") {
        return h(
          "div",
          { class: "cdemo__card-stage" },
          [
            h(UiCard, { title: "型号 A1", text: "入门型号，适合小团队" }, {
              media,
              footer: () => h("span", { class: "text-mono" }, "¥ 1,299"),
            }),
          ],
        );
      }

      if (props.variant === "title") {
        return h(
          "div",
          { class: "cdemo__card-stage" },
          [
            h(UiCard, { text: "面向小团队的入门型号，标配 16 GB 内存。" }, {
              title: () =>
                h("span", { class: "card-title-row" }, [
                  h("span", {}, "型号 A1"),
                  h("span", { class: "tag tag--success" }, "现货"),
                ]),
            }),
          ],
        );
      }

      if (props.variant === "footer") {
        return h(
          "div",
          { class: "cdemo__card-stage" },
          [
            h(UiCard, { title: "型号 A1", text: "入门型号，适合小团队" }, {
              footer: () => [
                h("span", { class: "text-mono" }, "¥ 1,299"),
                h("span", { class: "card-foot-actions" }, [
                  h("button", { class: "btn btn--outline btn--sm", type: "button" }, "对比"),
                  h("button", { class: "btn btn--primary btn--sm", type: "button" }, "加入购物车"),
                ]),
              ],
            }),
          ],
        );
      }

      /* 底栏只放一行说明 —— 与 ① 段的「价格 + 动作」不重复 */
      if (props.variant === "footer-note") {
        return h("div", { class: "cdemo__card-stage" }, [
          h(UiCard, { title: "型号 A1", text: "入门型号，适合小团队" }, {
            footer: () => h("span", { class: "card-foot-note" }, "预计 3 个工作日内发货"),
          }),
        ]);
      }

      /* 正文用默认插槽放列表 —— 演示「插槽能放结构」，
         也验证 <div class="card__text"> 这个标签选择是对的。 */
      if (props.variant === "rich") {
        return h("div", { class: "cdemo__card-stage" }, [
          h(UiCard, { title: "标准装包含" }, {
            default: () =>
              h("ul", { class: "card-list" }, [
                h("li", null, "主机 ×1"),
                h("li", null, "电源适配器 ×1"),
                h("li", null, "说明书与保修卡"),
              ]),
            footer: () => h("span", { class: "text-mono" }, "¥ 1,299"),
          }),
        ]);
      }

      /* padded=false：内容自定义排版、自己控制留白时用。
         媒体已经不内边距了，这里给底栏也看一眼对齐。 */
      if (props.variant === "flush") {
        return h("div", { class: "cdemo__card-stage" }, [
          h(UiCard, { title: "型号 A1", text: "正文贴边，内边距交给你自己控制。", padded: false }, {
            footer: () => h("span", { class: "text-mono" }, "¥ 1,299"),
          }),
        ]);
      }

      if (props.variant === "interactive") {
        return h("div", { class: "cdemo__card-stage" }, [
          h(UiCard, {
            title: "型号 A1",
            text: "入门型号，适合小团队",
            href: "#",
            interactive: true,
          }),
        ]);
      }

      /* 结构化头部：description 副题 + actions 动作区（admin 列表卡形态）。
         传了头部三件之一才出现包裹层 —— 老用法的 DOM 不变。
         动作区放轻语气控件：btn--text 无边框无底，不与标题抢视觉；
         带文字的动作配图标（icon 属性）—— 一排纯文字按钮看着乱。 */
      if (props.variant === "head") {
        return h("div", { class: "cdemo__card-stage" }, [
          h(UiCard, { title: "标准装", description: "适合团队日常使用，供应稳定" }, {
            actions: () => h(UiButton, { tone: "text", size: "sm", icon: "columns" }, () => "对比"),
            default: () => h("p", null, "正文跟在头部之后，间距由组件拉好。"),
          }),
        ]);
      }

      return h("div", { class: "cdemo__card-stage" }, [
        h(UiCard, { title: "标准装", text: "适合团队日常使用，供应稳定，10 件/套" }),
      ]);
    };
  },
});

/* ---------- 面包屑 ---------- */
export const DemoBreadcrumb = defineComponent({
  props: {
    variant: {
      type: String as PropType<"basic" | "group" | "folded">,
      default: "basic",
    },
  },
  setup(props) {
    /* basic   三级路径，中间层是链接
       group   中间层是分组、没有地址（渲染成中性文字，不是当前页）
       folded  折叠后的结果：首项 + … + 末两项。
               组件不做折叠，「裁 items」就是折叠的全部实现 ——
               演示要把这一步的结果演出来，否则读者看不到折叠长什么样。 */
    const sets = {
      basic: [
        { label: "首页", href: "#home" },
        { label: "产品", href: "#products" },
        { label: "型号 A1" },
      ],
      group: [
        { label: "首页", href: "#home" },
        { label: "设置" },
        { label: "成员", href: "#team" },
        { label: "角色权限" },
      ],
      folded: [
        { label: "首页", href: "#home" },
        /* 折叠标记：不带 href，所以渲染成不可点的中性文字 */
        { label: "…" },
        { label: "华东区", href: "#east" },
        { label: "合同明细" },
      ],
    };
    return () => h(UiBreadcrumb, { items: sets[props.variant] });
  },
});

/* ---------- 列表 ---------- */
export const DemoList = defineComponent({
  props: {
    variant: {
      type: String as PropType<"links" | "buttons" | "rich" | "plain">,
      default: "links",
    },
  },
  setup(props) {
    /* 每个岛只演示一种「能不能点、点了做什么」，不混用 ——
       链接项与按钮项外观相同（都是可点的整行），混在一个演示里
       读者会以为「长得一样、行为却不一样」是组件的毛病。
       混用的写法在组件页正文里说明。

       links    整列都是链接（有 href）
       buttons  整列都是按钮（interactive、没有 href），点了在下方回显
       rich     五个字段齐全：图标 + 标题 + 说明 + 元信息 + 链接
       plain    无分隔线、不可点 */
    const sets = {
      links: [
        { title: "笔记本电脑", desc: "型号 A1 · 在售", href: "#a1" },
        { title: "显示器", desc: "27 寸 · 在售", href: "#m27" },
        { title: "键鼠外设", desc: "三件套 · 在售", href: "#kit" },
      ],
      buttons: [
        { title: "导出本月报表", desc: "生成 xlsx，约 2 秒" },
        { title: "归档已完成的订单", desc: "归档后不在列表内显示" },
        { title: "清理失效的优惠券", desc: "不可撤销" },
      ],
      rich: [
        { title: "本周新增订单", desc: "较上周增长 12%", icon: "list", meta: "128", href: "#orders" },
        { title: "待处理退款", desc: "超时 24 小时的需优先处理", icon: "receipt", meta: "6", href: "#refunds" },
        { title: "成员", desc: "3 人待接受邀请", icon: "users", meta: "24", href: "#members" },
      ],
      plain: [
        { title: "笔记本电脑", desc: "型号 A1" },
        { title: "显示器", desc: "27 寸" },
      ],
    };
    const opts = {
      links: { divided: true, interactive: false },
      buttons: { divided: true, interactive: true },
      rich: { divided: true, interactive: false },
      plain: { divided: false, interactive: false },
    };

    const picked = ref("");

    return () => {
      const list = h(UiList, {
        items: sets[props.variant],
        ...opts[props.variant],
        /* 只有按钮岛需要接事件：开了 interactive 就必须接，
           否则可聚焦、有悬停态却点不动 */
        onSelect: (item: { title: string }) => {
          picked.value = item.title;
        },
      });
      if (props.variant !== "buttons") return list;
      return h("div", null, [
        list,
        picked.value ? h("p", { class: "picked" }, `已执行：${picked.value}`) : null,
      ]);
    };
  },
});

/* ---------- 步骤条 ---------- */
export const DemoSteps = defineComponent({
  props: {
    variant: {
      type: String as PropType<"basic" | "start" | "end" | "many">,
      default: "basic",
    },
  },
  setup(props) {
    /* basic  当前在第 2 步（三态同时出现：已完成 / 当前 / 未开始）
       start  停在第 1 步：没有已完成项
       end    停在最后一步：全部完成，没有未开始项
       many   九步：看步数多时的横向滚动（不再把每项压成一字一行） */
    const three = [
      { label: "填写资料" },
      { label: "确认信息" },
      { label: "提交审核" },
    ];
    const sets = {
      basic: { items: three, active: 1 },
      start: { items: three, active: 0 },
      end: { items: three, active: 2 },
      many: {
        items: [
          { label: "填写资料" },
          { label: "确认信息" },
          { label: "提交审核" },
          { label: "等待审批" },
          { label: "支付" },
          { label: "发货" },
          { label: "收货" },
          { label: "评价" },
          { label: "完成" },
        ],
        active: 4,
      },
    };
    const cfg = sets[props.variant];
    return () => h(UiSteps, { items: cfg.items, active: cfg.active, label: "发布流程" });
  },
});

/* ---------- 步骤导航（可点击 + 面板） ---------- */
export const DemoStepTabs = defineComponent({
  props: {
    variant: {
      type: String as PropType<"three" | "five" | "zero">,
      default: "three",
    },
  },
  setup(props) {
    /* 用组件自己的非受控状态：演示要能点，不能让文档站替它管 modelValue */

    /* three  三步：标准的「填写 → 确认 → 提交」
       five   五步：看列表折行后连接线整体关掉
       zero   start=0：序号从 0 开始（后端步骤数组常用 0 起） */
    const sets = {
      three: {
        steps: [
          { id: "fill", label: "填写资料" },
          { id: "confirm", label: "确认信息" },
          { id: "submit", label: "提交审核" },
        ],
        panels: {
          fill: "第一步：填写标题、描述与负责人。",
          confirm: "第二步：核对信息。这里可以放只读摘要。",
          submit: "第三步：提交后进入审核队列。",
        },
      },
      five: {
        steps: [
          { id: "cart", label: "购物车" },
          { id: "address", label: "收货地址" },
          { id: "pay", label: "支付" },
          { id: "ship", label: "发货" },
          { id: "done", label: "完成" },
        ],
        panels: {
          cart: "第 1 步：核对商品与数量。",
          address: "第 2 步：选择或新增收货地址。",
          pay: "第 3 步：选择支付方式并确认金额。",
          ship: "第 4 步：仓库出库后填写运单号。",
          done: "第 5 步：订单完成，可发起售后。",
        },
      },
      zero: {
        steps: [
          { id: "draft", label: "草稿" },
          { id: "review", label: "评审" },
          { id: "publish", label: "发布" },
        ],
        panels: {
          draft: "数组下标 0：草稿状态。",
          review: "数组下标 1：等待评审。",
          publish: "数组下标 2：已发布。",
        },
      },
    };

    const cfg = sets[props.variant];
    const extra = props.variant === "zero" ? { start: 0 } : {};

    const tabs = () =>
      h(
        UiStepTabs,
        { steps: cfg.steps, label: "流程", ...extra },
        Object.fromEntries(
          cfg.steps.map((s) => [
            s.id,
            () => h("p", { class: "sub" }, (cfg.panels as Record<string, string>)[s.id]!),
          ]),
        ),
      );

    /* 折行那一个套一层窄舞台：文档站演示列在宽屏下能到 559px，
       五步在那里正好排成一行 —— 演示就白做了。舞台把可用宽压到
       放不下五步，读者在任何视口下都能看到折行与「连接线整组关掉」。 */
    return () =>
      props.variant === "five"
        ? h("div", { class: "stdemo__narrow" }, [tabs()])
        : tabs();
  },
});

/* ---------- 步骤导航：数据驱动（异步加载） ----------
   日常最常见的场景：步骤与每步内容都来自接口，不是手写死的。
   这里演示三件事：
     ① 动态具名插槽：<template v-for="s in steps" #[s.id]>
        —— 插槽名来自数据，不必为每个步骤手写一个 template
     ② 加载中的占位：steps 为空时组件不渲染任何 tab
     ③ 数据晚到 + 受控值先到：activeId 已从 URL 读到、steps 还没回来，
        组件回退到第一项而不是整组空白（fallback 修复的直接受益者） */
export const DemoStepTabsDynamic = defineComponent({
  setup() {
    /* 模拟接口：700ms 后返回步骤与每步内容 */
    const all = [
      {
        id: "apply",
        label: "提交申请",
        body: "填写申请人、用途与预算，附件最多 5 个。",
        tips: ["预算超过 5 万需附报价单", "申请提交后不可修改附件"],
      },
      {
        id: "approve",
        label: "审批",
        body: "部门负责人 → 财务 → 总经理，三级会签。",
        tips: ["任一级驳回即退回申请人"],
      },
      {
        id: "archive",
        label: "归档",
        body: "审批通过后自动归档，可在「我的申请」中下载。",
        tips: [],
      },
    ];

    const steps = ref<typeof all>([]);
    /* 当前步骤先于数据到达（真实场景：从 URL 或 localStorage 恢复） */
    const active = ref("approve");
    const loading = ref(true);

    onMounted(() => {
      const timer = setTimeout(() => {
        steps.value = all;
        loading.value = false;
      }, 700);
      onBeforeUnmount(() => clearTimeout(timer));
    });

    return () => {
      if (loading.value) {
        return h("p", { class: "stdemo__loading" }, "正在加载步骤…");
      }
      return h(
        UiStepTabs,
        {
          steps: steps.value.map((s) => ({ id: s.id, label: s.label })),
          modelValue: active.value,
          label: "报销流程",
          "onUpdate:modelValue": (v: string) => {
            active.value = v;
          },
        },
        /* 插槽名来自数据：一个 v-for 覆盖全部步骤，
           内容也从数据里取（正文 + 要点），不需要为每步手写 template */
        Object.fromEntries(
          steps.value.map((s) => [
            s.id,
            () =>
              h("div", null, [
                h("p", { class: "sub" }, s.body),
                s.tips.length > 0
                  ? h(
                      "ul",
                      { class: "stdemo__tips" },
                      s.tips.map((tip) => h("li", null, tip)),
                    )
                  : null,
              ]),
          ]),
        ),
      );
    };
  },
});

/* ---------- 回到顶部 ---------- */
export const DemoBackToTop = defineComponent({
  props: {
    variant: {
      type: String as PropType<"visible" | "live">,
      default: "visible",
    },
  },
  setup(props) {
    /* 演示挂的是真实组件，不是手画的 replica。

       两个变体：
         visible  固定可见：offset=0 让它在舞台里立刻出现。
                  演示框本身在首屏，读者多半还没滚过阈值 ——
                  用默认 offset 的话看到的永远是空白舞台。
         live     真实阈值（400）：跟着页面滚动显隐。
                  需要读者自己往下滚一段，用来验证「滚过阈值才出现」。

       位置怎么限定在舞台里：给 Teleport 一个目标（舞台），并让舞台
       带 transform —— 此时 position: fixed 相对舞台定位，
       按钮落在舞台右下角而不是整个视口。 */
    const stage = ref<HTMLElement | null>(null);
    const ready = ref(false);
    onMounted(() => {
      ready.value = true;
    });

    const offset = props.variant === "visible" ? 0 : 400;

    return () =>
      h("div", { class: "stdemo__btt", ref: stage }, [
        stage.value && ready.value
          ? h(UiBackToTop, { to: stage.value, offset })
          : null,
        h(
          "p",
          { class: "stdemo__btt-note" },
          props.variant === "visible"
            ? "按钮固定在右下角（演示用 offset=0 让它立刻可见）"
            : "滚过 400px 后出现；往下滚一段再回来它会消失",
        ),
      ]);
  },
});

/* ---------- 文字提示 ----------
   三个变体：
     basic      ① 外观：content 属性
     placement  ① 外观：四个首选方向
     content    ④ 插槽：#content 里放格式化文字（快捷键）
   ⚠️ 提示块跟指针，不能放可点内容 —— 这里只放 <kbd> 这种纯展示元素。 */
export const DemoTooltip = defineComponent({
  props: {
    variant: {
      type: String as PropType<"basic" | "placement" | "content">,
      default: "basic",
    },
  },
  setup(props) {
    const PLACEMENTS = [
      { value: "top", label: "上方" },
      { value: "right", label: "右侧" },
      { value: "bottom", label: "下方" },
      { value: "left", label: "左侧" },
    ] as const;

    return () => {
      if (props.variant === "placement") {
        return h(
          "div",
          { class: "cdemo__row cdemo__row--inline" },
          PLACEMENTS.map((p) =>
            h(
              UiTooltip,
              {
                key: p.value,
                content: `提示从${p.label}展开`,
                placement: p.value,
              },
              {
                default: () =>
                  h("button", { class: "btn btn--outline btn--sm", type: "button" }, p.label),
              },
            ),
          ),
        );
      }

      if (props.variant === "content") {
        return h("div", { class: "cdemo__row cdemo__row--inline" }, [
          h(UiTooltip, {}, {
            default: () =>
              h("button", { class: "btn btn--outline", type: "button" }, "保存草稿"),
            content: () =>
              h("span", {}, [
                "保存并关闭 ",
                h("kbd", { class: "tdemo__kbd" }, "Ctrl"),
                " + ",
                h("kbd", { class: "tdemo__kbd" }, "S"),
              ]),
          }),
        ]);
      }

      return h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h(UiTooltip, { content: "复制到剪贴板" }, {
          default: () =>
            h("button", { class: "icon-btn", type: "button", "aria-label": "复制" }, [
              h(UiIcon, { name: "copy", size: 20 }),
            ]),
        }),
      ]);
    };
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
   四种基本形态并排：默认 / 小号 / 危险 / 禁用。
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

/* 切换型：靠 aria-pressed 表达「已开启」，再点一次关闭。
   这两个是真的能切，文案也跟着变（title 用动态值）。 */
export const DemoIconButtonToggle = defineComponent({
  setup() {
    const starred = ref(false);
    const muted = ref(true);
    const starCount = ref(128);
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h(UiIconButton, {
          icon: "star-filled",
          label: starred.value ? "取消收藏" : "收藏",
          "aria-pressed": starred.value,
          onClick: () => {
            starred.value = !starred.value;
            starCount.value += starred.value ? 1 : -1;
          },
        }),
        h(UiIconButton, {
          icon: muted.value ? "volume-3" : "volume-off",
          label: muted.value ? "取消静音" : "静音",
          "aria-pressed": muted.value,
          onClick: () => {
            muted.value = !muted.value;
          },
        }),
        h("span", { class: "sub" }, `收藏 ${starCount.value} · ${muted.value ? "已静音" : "有声"}`),
      ]);
  },
});

/* 图标来源：线性 / 实心 / 品牌。三者的渲染方式必须不同 ——
   实心与品牌是填充路径，按描边画会多出一圈边。 */
export const DemoIconButtonIcons = defineComponent({
  setup() {
    return () =>
      h("div", { class: "cdemo__row cdemo__row--inline" }, [
        h(UiIconButton, { icon: "search", label: "搜索（线性）" }),
        h(UiIconButton, { icon: "star-filled", label: "收藏（实心）" }),
        h(UiIconButton, { icon: "github", label: "GitHub（品牌）", brand: true }),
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

/* ---------- 自注册图标的取用方式（图标页第 10 节「使用」） ----------
   这里现场注册一个精选集里没有的图标（Tabler 的 rocket），再用真实组件
   渲染出来 —— 演示与旁边的可复制代码同源。

   ⚠️ 用 rocket 而不是 shield-check：后者在精选集里，拿它当示例等于在教
      人覆盖内置图标，与上一节「内置的不必自己加」自相矛盾。

   ⚠️ 注册发生在 setup 里，等价于使用方「在应用入口同步注册」。
      不要在组件挂载之后再注册 —— 那条路虽然现在能响应式更新，
      但不是推荐用法，演示不该示范它。 */
const ROCKET_BODY =
  '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3-5a9 9 0 0 0 6-8a3 3 0 0 0-3-3a9 9 0 0 0-8 6a6 6 0 0 0-5 3"/>' +
  '<path d="M7 14a6 6 0 0 0-3 6a6 6 0 0 0 6-3m4-8a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/>' +
  "</g>";

/* 与右侧可复制代码一一对应：rocket（普通）、wide（非 24 视框）、my-brand（品牌）。
   wide 用一个 32×24 的方块，能一眼看出没有被裁切。 */
const WIDE_BODY =
  '<path fill="none" stroke="currentColor" stroke-linecap="round" d="M4 8h24M4 16h16"/>';
const BRAND_BODY = '<path fill="currentColor" d="M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20m0 4a6 6 0 1 1 0 12a6 6 0 0 1 0-12"/>';

registerIcons({ rocket: ROCKET_BODY });
registerIcons({ wide: { body: WIDE_BODY, viewBox: "0 0 32 24" } });
registerIcons({ "my-brand": BRAND_BODY }, { brand: true });

export const DemoRegisteredIcon = defineComponent({
  setup() {
    const item = (label: string, node: unknown) =>
      h("div", { class: "demo__item" }, [
        h("div", { class: "reg-icon__stage" }, [node as never]),
        h("span", { class: "demo__lab" }, label),
      ]);

    return () =>
      h("div", { class: "cdemo__row" }, [
        h("div", { class: "demo__grid" }, [
          item('name="rocket"', h(UiIcon, { name: "rocket" })),
          item(':size="24"', h(UiIcon, { name: "rocket", size: 24 })),
          item('name="wide" :size="32"', h(UiIcon, { name: "wide", size: 32 })),
          item('name="my-brand" brand', h(UiIcon, { name: "my-brand", brand: true, size: 24 })),
          item("UiIconButton", h(UiIconButton, { icon: "rocket", label: "启动" })),
          /* 这一格要真的混着一个内置图标：download 来自精选集，rocket 是自注册的，
             并排放只为了证明「写法完全一样、视觉粗细也一样」。
             只放 rocket 就名不副实 —— 那格标签写的是「混用」。 */
          item(
            "与内置图标并排",
            h("div", { class: "reg-icon__pair" }, [
              h("button", { class: "btn btn--outline btn--sm", type: "button" }, [
                h(UiIcon, { name: "download", size: 16 }),
                "内置",
              ]),
              h("button", { class: "btn btn--outline btn--sm", type: "button" }, [
                h(UiIcon, { name: "rocket", size: 16 }),
                "自注册",
              ]),
            ]),
          ),
        ]),
      ]);
  },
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

/* ---------- 长文本排版：代码高亮 ----------
   两个变体，对应 ③ 段的两段代码块：

     on    默认行为：类名写了 language-ts 就自动上色
     off   :highlight="false"：同样的代码块保持纯文本

   语言由每块代码自己的 language-xxx 决定，不是容器属性 —— 一篇文章
   里可能同时有 shell、json、ts，容器级属性只能表达其中一种。 */
const PROSE_CODE = `interface ToastOptions {
  duration?: number;   // 0 = 不自动关闭
  description?: string;
}

const toast = useToast();
toast.success("已保存", { duration: 3000 });`;

export const DemoProseCode = defineComponent({
  props: {
    variant: {
      type: String as PropType<"on" | "off">,
      default: "on",
    },
  },
  setup(props) {
    return () =>
      h(
        UiProse,
        { highlight: props.variant !== "off" },
        {
          default: () => [
            h("pre", null, [
              h("code", { class: "language-ts" }, PROSE_CODE),
            ]),
          ],
        },
      );
  },
});

/* ---------- 页面标题区 ----------
   五个变体，对应组件页的代码块：

     default     默认形态：大标题 + 导语 + 元信息行
     compact     内页：上方留白减半
     fluid       已在容器里：不渲染内层 .container（虚线框标出容器边界）
     title-slot  默认插槽：标题里放图标与徽章
     lead-slot   #lead 插槽：导语里放链接与强调

   ⚠️ fluid 的演示要在外面套一个「假容器」才能看出差别 ——
      直接放在演示舞台里时，有没有 .container 都是满宽，看不出缩进。 */
export const DemoPageHead = defineComponent({
  props: {
    variant: {
      type: String as PropType<
        "default" | "compact" | "fluid" | "title-slot" | "lead-slot" | "hero"
      >,
      default: "default",
    },
  },
  setup(props) {
    const meta = {
      meta: () => [
        h("span", null, "版本 v2.0.0"),
        h("span", null, "更新于 2026-10-26"),
      ],
    };

    return () => {
      if (props.variant === "title-slot") {
        return h(UiPageHead, { lead: "标题里带图标与状态徽章。" }, {
          default: () =>
            h("span", { class: "phdemo__title" }, [
              h(UiIcon, { name: "package", size: 28 }),
              h("span", null, "订单详情"),
              h("span", { class: "tag tag--success" }, "已完成"),
            ]),
          meta: meta.meta,
        });
      }

      if (props.variant === "hero") {
        return h("section", { class: "hero" }, [
          h("div", { class: "img-frame img-frame--none img-frame--scrim phdemo__hero-media" }, [
            h("img", {
              src: heroWorkspace,
              srcset: `${heroWorkspace960} 960w, ${heroWorkspace} 1280w`,
              sizes: "100vw",
              alt: "",
              width: "1280",
              height: "822",
              loading: "lazy",
            }),
          ]),
          h("div", { class: "container phdemo__hero-content" }, [
            h(UiPageHead, {
              fluid: true,
              title: "专注产品研发",
              lead: "适合多场景使用的高性能工作站。",
            }, meta),
          ]),
        ]);
      }

      if (props.variant === "lead-slot") {
        return h(UiPageHead, { title: "发布新版本" }, {
          lead: () =>
            h("span", null, [
              "发布前请先读完",
              h("a", { class: "link-brand", href: "#" }, "发布检查清单"),
              "，其中列出的 6 项必须全部通过。",
            ]),
        });
      }

      if (props.variant === "compact") {
        return h(UiPageHead, {
          compact: true,
          title: "订单详情",
          lead: "查看与修改单条订单。",
        });
      }

      if (props.variant === "fluid") {
        return h("div", { class: "phdemo__shell" }, [
          h(UiPageHead, {
            fluid: true,
            title: "页面标题",
            lead: "外层已经是容器，这里不再套一层。",
          }, meta),
        ]);
      }

      return h(UiPageHead, {
        title: "页面标题",
        lead: "一句话说明这个页面解决什么问题。",
      }, meta);
    };
  },
});

/* ---------- 仅读屏可见 ---------- */
export const DemoVisuallyHidden = defineComponent({
  props: {
    variant: {
      type: String as PropType<"append" | "repeat">,
      default: "append",
    },
  },
  setup(props) {
    /* append  给已有文字的控件追加半句：读屏念「按钮，打开筛选面板」
       repeat  重复的相同链接各自补区分信息：读屏念「查看详情：订单 A123」
               —— 这是 aria-label 做不到的（它会覆盖可见文字） */

    if (props.variant === "repeat") {
      const orders = [
        { no: "A123", buyer: "陈静" },
        { no: "A124", buyer: "李明远" },
        { no: "A125", buyer: "王珂" },
      ];
      return () =>
        h(
          "ul",
          { class: "order-list" },
          orders.map((o) =>
            h("li", { class: "order-row" }, [
              h("span", { class: "order-buyer" }, `${o.buyer} · 订单 ${o.no}`),
              h("a", { class: "order-link", href: `#${o.no}` }, [
                "查看详情",
                /* 括号与逗号放在可见文字之外，读屏才念得顺 */
                h(UiVisuallyHidden, null, { default: () => `：订单 ${o.no}` }),
              ]),
            ]),
          ),
        );
    }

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

/* ---------- 对话框 ----------
   移出到 DemoModal.vue：它现在按形式拆成 11 个演示岛
   （确认 / 表单 / 异步 / 长内容 / 四个尺寸 / 嵌套 / 自定义底部 / 键盘），
   一个文件里塞渲染函数版本会看不清哪段对应哪个形式。 */

/* ---------- 抽屉 ----------
   移出到 DemoDrawer.vue：按形式拆成三个演示岛（多区块表单 /
   标题插槽 / 自定义底部）。 */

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

/* ---------- 页头 ----------
   四种变体：
     single    单行式
     two       两行式（品牌行 + 导航行）
     three     三层式（工具条 + 品牌行 + 导航行）
     logo-slot 用 #logo 插槽放整张 logo 图片

   ⚠️ 演示外层不用 .cdemo__row：页头自己带 border-bottom 与背景，
      再套一层边框会像「页头装在一个框里」。放一个宽度受限的舞台即可。 */
export const DemoSiteHeader = defineComponent({
  props: {
    variant: {
      type: String as PropType<"single" | "two" | "three" | "logo-slot">,
      default: "single",
    },
  },
  setup(props) {
    /* ⚠️ href 不能全写 "#"：高亮是按 href 精确匹配的，
       四项同址会让四项同时高亮。演示里给不同地址，只高亮「产品」那项。 */
    const links = [
      { href: "#products", label: "产品" },
      { href: "#solutions", label: "方案" },
      { href: "#docs", label: "文档" },
      { href: "#pricing", label: "定价" },
    ];

    /* 整张 logo 图片：品牌图形与名称已经做进一张里。
       用内联 SVG 是因为演示页没有图片资源；真实项目里写
       <img src="/logo.svg" alt="产品名"> 即可，尺寸由 height 控制。 */
    const logoSvg = () =>
      h(
        "svg",
        {
          class: "shdemo__logo",
          viewBox: "0 0 132 28",
          height: "26",
          role: "img",
          "aria-label": "产品名",
        },
        [
          h("rect", { x: "0", y: "4", width: "20", height: "20", rx: "6", fill: "currentColor" }),
          h("circle", { cx: "10", cy: "14", r: "4", fill: "var(--surface-card)" }),
          h(
            "text",
            {
              x: "28",
              y: "19",
              fill: "currentColor",
              "font-size": "15",
              "font-weight": "600",
            },
            "产品名",
          ),
        ],
      );

    return () => {
      if (props.variant === "logo-slot") {
        return h("div", { class: "shdemo__stage" }, [
          h(UiSiteHeader, { links, layout: "single", activeHref: "#products" }, {
            logo: logoSvg,
            actions: () =>
              h("a", { class: "btn btn--primary btn--sm", href: "#" }, "免费试用"),
          }),
        ]);
      }

      if (props.variant === "three") {
        return h("div", { class: "shdemo__stage" }, [
          h(UiSiteHeader, { links, brand: "产品名", layout: "three", activeHref: "#products" }, {
            utility: () => h("span", {}, "服务热线 400-000-0000"),
            actions: () =>
              h("a", { class: "btn btn--outline btn--sm", href: "#" }, "登录"),
          }),
        ]);
      }

      if (props.variant === "two") {
        return h("div", { class: "shdemo__stage" }, [
          h(UiSiteHeader, { links, brand: "产品名", layout: "two", activeHref: "#products" }, {
            actions: () =>
              h("a", { class: "btn btn--primary btn--sm", href: "#" }, "免费试用"),
          }),
        ]);
      }

      return h("div", { class: "shdemo__stage" }, [
        h(UiSiteHeader, { links, brand: "产品名", layout: "single", activeHref: "#products" }, {
          actions: () =>
            h("a", { class: "btn btn--primary btn--sm", href: "#" }, "免费试用"),
        }),
      ]);
    };
  },
});

/* ---------- 页脚 ----------
   三个变体：
     full     内容型：品牌区 + 四栏链接 + 底栏
     compact  后台式：只有一行（品牌 · 版权 · 版本）
     logo     用 #logo 插槽放整张 logo 图片（内容型）

   ⚠️ 演示外层不用 .cdemo__row：页脚自己带背景与上下留白，
      再套一层边框会像「页脚装在一个框里」。 */
export const DemoSiteFooter = defineComponent({
  props: {
    variant: {
      type: String as PropType<"full" | "compact" | "logo" | "brand-slot" | "custom-cols">,
      default: "full",
    },
  },
  setup(props) {
    const groups = [
      {
        title: "产品",
        links: [
          { href: "#products", label: "全部产品" },
          { href: "#pricing", label: "定价" },
          { href: "#changelog", label: "更新日志" },
        ],
      },
      {
        title: "资源",
        links: [
          { href: "#docs", label: "文档" },
          { href: "#api", label: "API" },
          { href: "#status", label: "服务状态" },
        ],
      },
      {
        title: "支持",
        links: [
          { href: "#help", label: "帮助中心" },
          { href: "#contact", label: "联系我们" },
        ],
      },
      {
        title: "公司",
        links: [
          { href: "#about", label: "关于我们" },
          { href: "#jobs", label: "招聘" },
        ],
      },
    ];

    const logoSvg = () =>
      h(
        "svg",
        {
          class: "shdemo__logo",
          viewBox: "0 0 132 28",
          height: "26",
          role: "img",
          "aria-label": "产品名",
        },
        [
          h("rect", { x: "0", y: "4", width: "20", height: "20", rx: "6", fill: "currentColor" }),
          h("circle", { cx: "10", cy: "14", r: "4", fill: "var(--color-ink-800)" }),
          h(
            "text",
            { x: "28", y: "19", fill: "currentColor", "font-size": "15", "font-weight": "600" },
            "产品名",
          ),
        ],
      );

    return () => {
      if (props.variant === "compact") {
        /* 后台式**不传 brand**：左侧产品名在这里没有意义，
           不传就不渲染，版权落到左侧、版本在右。 */
        return h("div", { class: "shdemo__stage" }, [
          h(UiSiteFooter, {
            compact: true,
            copyright: "© 2026 某某公司",
          }, {
            meta: () => h("span", {}, "v2.4.11"),
          }),
        ]);
      }

      if (props.variant === "logo") {
        return h("div", { class: "shdemo__stage shdemo__stage--dark" }, [
          h(UiSiteFooter, {
            groups,
            tagline: "跨项目复用的视觉与交互基准",
            copyright: "© 2026 某某公司",
          }, {
            logo: logoSvg,
            meta: () => h("a", { class: "site-footer__link site-footer__link--inline", href: "#privacy" }, "隐私政策"),
          }),
        ]);
      }

      /* #brand 插槽：品牌区在 logo + tagline 之下再挂一块自定义内容。
         用途是地址电话这类「不属于链接栏、也不属于版权」的信息 ——
         它们比链接低一级，但比版权高一级。 */
      if (props.variant === "brand-slot") {
        return h("div", { class: "shdemo__stage shdemo__stage--dark" }, [
          h(UiSiteFooter, {
            groups,
            brand: "产品名",
            tagline: "跨项目复用的视觉与交互基准",
            copyright: "© 2026 某某公司",
          }, {
            brand: () =>
              h("address", { class: "shdemo__address" }, [
                h("span", {}, "深圳市南山区科技园南区 8 栋"),
                h("a", { class: "site-footer__link site-footer__link--inline", href: "tel:4008001234" }, "400-800-1234"),
              ]),
            meta: () => h("a", { class: "site-footer__link site-footer__link--inline", href: "#privacy" }, "隐私政策"),
          }),
        ]);
      }

      /* 默认插槽整段替换链接栏：需要「关注我们」这类非链接列时用。
         列宽仍由 .site-footer__cols 的 grid 决定，所以插槽里
         也要按同样的 .site-footer__col 结构写。 */
      if (props.variant === "custom-cols") {
        return h("div", { class: "shdemo__stage shdemo__stage--dark" }, [
          h(UiSiteFooter, {
            tagline: "跨项目复用的视觉与交互基准",
            copyright: "© 2026 某某公司",
          }, {
            default: () =>
              h("div", { class: "row", style: "gap:var(--space-8)" }, [
                h("div", { class: "site-footer__col" }, [
                  h("p", { class: "site-footer__heading", role: "heading", "aria-level": "2" }, "关注我们"),
                  h("div", { class: "shdemo__social" }, [
                    h("a", { href: "#weibo", class: "site-footer__link site-footer__link--inline" }, "微博"),
                    h("a", { href: "#wechat", class: "site-footer__link site-footer__link--inline" }, "微信"),
                    h("a", { href: "#rss", class: "site-footer__link site-footer__link--inline" }, "RSS"),
                  ]),
                ]),
                h("div", { class: "site-footer__col" }, [
                  h("p", { class: "site-footer__heading", role: "heading", "aria-level": "2" }, "联系"),
                  h("p", { class: "shdemo__address" }, [
                    h("span", {}, "周一至周五 9:00–18:00"),
                    h("a", { class: "site-footer__link site-footer__link--inline", href: "mailto:hi@example.com" }, "hi@example.com"),
                  ]),
                ]),
              ]),
            meta: () => h("a", { class: "site-footer__link site-footer__link--inline", href: "#privacy" }, "隐私政策"),
          }),
        ]);
      }

      return h("div", { class: "shdemo__stage shdemo__stage--dark" }, [
        h(UiSiteFooter, {
          groups,
          brand: "产品名",
          tagline: "跨项目复用的视觉与交互基准",
          copyright: "© 2026 某某公司",
        }, {
          meta: () => h("a", { class: "site-footer__link site-footer__link--inline", href: "#privacy" }, "隐私政策"),
        }),
      ]);
    };
  },
});

/* ---------- 明暗模式切换 ---------- */
export const DemoThemeToggle = defineComponent({
  setup() {
    /* 只读当前状态用于回显：真实的切换由组件自己写 data-theme，
       这里不接管状态。跟随系统时同时显示「实际生效的明暗」——
       这两者不同正是「跟随系统」这一态的全部内容。 */
    let observer: MutationObserver | null = null;
    let mq: MediaQueryList | null = null;
    const mode = ref<"light" | "dark" | "system">("system");
    const systemDark = ref(false);

    const read = (): void => {
      if (typeof document === "undefined") return;
      const attr = document.documentElement.getAttribute("data-theme");
      mode.value = attr === "light" || attr === "dark" ? attr : "system";
      systemDark.value = window.matchMedia("(prefers-color-scheme: dark)").matches;
    };
    const onSystem = (): void => read();

    onMounted(() => {
      read();
      /* data-theme 是组件直接写的属性，没有事件可听 —— 用 MutationObserver。
         attributeFilter 只盯这一条，开销可忽略。 */
      observer = new MutationObserver(read);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
      mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", onSystem);
    });
    onBeforeUnmount(() => {
      observer?.disconnect();
      mq?.removeEventListener("change", onSystem);
    });

    const label = computed(() => {
      if (mode.value === "dark") return "深色";
      if (mode.value === "light") return "浅色";
      return `跟随系统（当前系统：${systemDark.value ? "深色" : "浅色"}）`;
    });

    return () =>
      h("div", { class: "tpdemo" }, [
        h("div", { class: "tpdemo__bar" }, [h(UiDarkModeToggle)]),
        h("div", { class: "tpdemo__readout" }, [
          h("span", { class: "tpdemo__lab" }, "当前模式"),
          h("code", { class: "tpdemo__value" }, label.value),
        ]),
      ]);
  },
});

/* ---------- 主色选择 ---------- */
export const DemoThemePicker = defineComponent({
  setup() {
    /* 只读当前生效项用于文字回显：真实的切换由组件自己写 data-brand，
       这里不接管状态，只在自己被 brandchange / brandsync 通知时更新。 */
    const current = ref(
      typeof document === "undefined"
        ? ""
        : document.documentElement.getAttribute("data-brand") ?? "",
    );
    const label = computed(() => {
      const found = THEME_PRESETS.find((p) => p.id === current.value);
      return found ? `${found.name} · ${found.primary}` : "默认（项目自己的主色）";
    });

    function sync(): void {
      current.value = document.documentElement.getAttribute("data-brand") ?? "";
    }
    onMounted(() => {
      sync();
      document.addEventListener("brandchange", sync);
      document.addEventListener("brandsync", sync);
    });
    onBeforeUnmount(() => {
      document.removeEventListener("brandchange", sync);
      document.removeEventListener("brandsync", sync);
    });

    return () =>
      h("div", { class: "tpdemo" }, [
        /* 只放按钮本身 —— 页面正文已经说明它是什么，演示区不再重复一句。 */
        h("div", { class: "tpdemo__bar" }, [h(UiBrandPicker)]),
        h("div", { class: "tpdemo__readout" }, [
          h("span", { class: "tpdemo__lab" }, "当前生效"),
          h("code", { class: "tpdemo__value" }, label.value),
        ]),
      ]);
  },
});

/* ---------- 语言上下文 ---------- */
export const DemoLocaleProvider = defineComponent({
  props: {
    variant: {
      type: String as PropType<"switch" | "custom" | "t-fn">,
      default: "switch",
    },
  },
  setup(props) {
    /* switch  中文 / English 切换：看得到「选填」「把文件拖到这里」跟着变
       custom  registerUiLocale 注册第三门语言（日语），缺的键回退中文
       t-fn    自己的组件用 t() 读内置文案 —— 证明 t() 是响应式的 */

    /* 一个「自己的组件」：只用 t()，不含任何内置组件。
       它的文字应该跟着 Provider 换语言。 */
    const CustomPager = defineComponent({
      setup() {
        const { t } = useUiLocale();
        return () =>
          h("div", { class: "lpdemo__pager" }, [
            h(
              "button",
              { type: "button", class: "btn btn--outline btn--sm" },
              t("pagination.prev"),
            ),
            h("span", { class: "lpdemo__page" }, t("pagination.page", { page: 3 })),
            h(
              "button",
              { type: "button", class: "btn btn--outline btn--sm" },
              t("pagination.next"),
            ),
          ]);
      },
    });

    const locale = ref<string>("zh-CN");

    /* 自定义语言包只写两条，其余键靠回退 —— 演示「缺键回退中文」 */
    registerUiLocale("ja-demo", {
      ...uiLocales["zh-CN"]!,
      "field.optional": "任意",
      "upload.drop": "ここにファイルをドロップ、または",
      "upload.pick": "クリックして選択",
    });

    const pick = (name: string) =>
      h(
        "button",
        {
          class:
            locale.value === name ? "btn btn--primary btn--sm" : "btn btn--outline btn--sm",
          type: "button",
          "aria-pressed": locale.value === name,
          onClick: () => {
            locale.value = name;
          },
        },
        name === "ja-demo" ? "日本語" : name === "en" ? "English" : "中文",
      );

    /* 用「看得见」的文案做演示：分页的「上一页」只在 aria-label 里，
       视觉上什么都没变 —— 读者点了会以为组件没生效。 */
    const stage = () =>
      h(
        UiLocaleProvider,
        { locale: locale.value },
        {
          default: () => [
            h(
              "div",
              { class: "lpdemo__row" },
              [
                h(UiField, { label: "联系人", optional: true }, {
                  default: () => h(UiInput, { modelValue: "", placeholder: "输入姓名" }),
                }),
              ],
            ),
            h("div", { class: "lpdemo__row" }, [
              h(UiUpload, { label: "附件", hint: "" }),
            ]),
          ],
        },
      );

    if (props.variant === "t-fn") {
      /* 只有 t()、没有内置组件：证明 t() 也在 Provider 的上下文里，
         并且是响应式的 —— 切语言时自己的组件跟着变。 */
      return () =>
        h("div", { class: "lpdemo" }, [
          h("div", { class: "lpdemo__bar" }, [pick("zh-CN"), pick("en")]),
          h(UiLocaleProvider, { locale: locale.value }, {
            default: () => h(CustomPager),
          }),
          h(
            "p",
            { class: "lpdemo__note" },
            "上面这三个字全部来自 t()，没有用任何内置组件 —— 你的组件也能这样读同一套文案。",
          ),
        ]);
    }

    if (props.variant === "custom") {
      return () =>
        h("div", { class: "lpdemo" }, [
          h("div", { class: "lpdemo__bar" }, [pick("zh-CN"), pick("ja-demo")]),
          stage(),
          h(
            "p",
            { class: "lpdemo__note" },
            "日语包只注册了三条，其余键回退中文 —— 这正是「缺键不回退成 undefined」的保证。",
          ),
        ]);
    }

    return () =>
      h("div", { class: "lpdemo" }, [
        h("div", { class: "lpdemo__bar" }, [pick("zh-CN"), pick("en")]),
        stage(),
        h(
          "p",
          { class: "lpdemo__note" },
          "「选填」「把文件拖到这里」这类内置文案跟着语言包变；你传的 label、placeholder 不变。",
        ),
      ]);
  },
});
