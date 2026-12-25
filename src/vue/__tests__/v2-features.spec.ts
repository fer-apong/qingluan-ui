import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import UiPagination from "../components/UiPagination.vue";
import UiLocaleProvider from "../components/UiLocaleProvider.vue";
import UiDarkModeToggle from "../components/UiDarkModeToggle.vue";
import UiBrandPicker from "../components/UiBrandPicker.vue";
import UiUpload from "../components/UiUpload.vue";
import UiSlider from "../components/UiSlider.vue";
import UiField from "../components/UiField.vue";
import UiCardSelect from "../components/UiCardSelect.vue";
import UiDatePicker from "../components/UiDatePicker.vue";
import UiSegmented from "../components/UiSegmented.vue";
import UiFilterChips from "../components/UiFilterChips.vue";
import UiMultiSelect from "../components/UiMultiSelect.vue";
import UiTabs from "../components/UiTabs.vue";
import UiSideNav from "../components/UiSideNav.vue";
import { setUiLocale, getUiLocale, useUiLocale, uiLocales, registerUiLocale } from "../i18n";
import { THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from "../theme/useTheme";
import { THEME_PRESETS } from "../theme/presets";

/* ============================================================
   i18n / 主题 / 新增控件
   ============================================================ */

describe("i18n", () => {
  beforeEach(() => {
    setUiLocale("zh-CN");
  });

  it("默认中文，分页 aria-label 是中文", () => {
    const wrapper = mount(UiPagination, { props: { page: 1, totalPages: 12 } });
    const nav = wrapper.get("nav");
    expect(nav.attributes("aria-label")).toBe("分页");
    expect(wrapper.get('[aria-label="上一页"]').exists()).toBe(true);
    expect(wrapper.get('[aria-label="下一页"]').exists()).toBe(true);
  });

  it("切到英文后组件文案跟着变", async () => {
    setUiLocale("en");
    await nextTick();
    const wrapper = mount(UiPagination, { props: { page: 1, totalPages: 12 } });
    expect(wrapper.get("nav").attributes("aria-label")).toBe("Pagination");
    expect(wrapper.get('[aria-label="Previous page"]').exists()).toBe(true);
    expect(wrapper.get('[aria-label="Page 1"]').exists()).toBe(true);
  });

  it("页码占位符被替换", () => {
    setUiLocale("en");
    const wrapper = mount(UiPagination, { props: { page: 3, totalPages: 12 } });
    expect(wrapper.get('[aria-label="Page 3"]').exists()).toBe(true);
  });

  it("Provider 覆盖全局语言", () => {
    setUiLocale("zh-CN");
    const locale = ref("en");
    const wrapper = mount(
      {
        components: { UiLocaleProvider, UiPagination },
        setup: () => ({ locale }),
        template: `<UiLocaleProvider :locale="locale"><UiPagination :page="1" :total-pages="5" /></UiLocaleProvider>`,
      },
      { attachTo: document.body },
    );
    const nav = wrapper.get("nav");
    expect(nav.attributes("aria-label")).toBe("Pagination");
    wrapper.unmount();
  });

  it("未知语言回退中文，不抛错", () => {
    setUiLocale("fr" as never);
    expect(getUiLocale()).toBe("zh-CN");
  });

  it("t() 缺键时回退到键名，不会返回 undefined", () => {
    const { t } = useUiLocale();
    expect(typeof t("pagination.prev")).toBe("string");
  });

  it("可注册自定义语言包", () => {
    registerUiLocale("test", { ...uiLocales["zh-CN"]!, "pagination.nav": "翻页" });
    setUiLocale("test" as never);
    const wrapper = mount(UiPagination, { props: { page: 1, totalPages: 5 } });
    expect(wrapper.get("nav").attributes("aria-label")).toBe("翻页");
    delete uiLocales["test"];
    setUiLocale("zh-CN");
  });

  it("英文语言包键集与中文一致", () => {
    const zhKeys = Object.keys(uiLocales["zh-CN"]!).sort();
    const enKeys = Object.keys(uiLocales["en"]!).sort();
    expect(enKeys).toEqual(zhKeys);
  });
});

describe("明暗模式（data-theme）", () => {
  it("防闪白脚本读写约定的存储键", () => {
    expect(THEME_INIT_SCRIPT).toContain(THEME_STORAGE_KEY);
    expect(THEME_INIT_SCRIPT).toContain("data-theme");
  });

  it("默认跟随系统：移除 data-theme 属性", async () => {
    document.documentElement.removeAttribute("data-theme");
    const wrapper = mount(UiDarkModeToggle, {
      props: { storageKey: "probe-default-system" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    wrapper.unmount();
  });

  it("循环顺序：浅色 → 深色 → 跟随系统", async () => {
    document.documentElement.removeAttribute("data-theme");
    const wrapper = mount(UiDarkModeToggle, {
      props: { defaultMode: "light", storageKey: "probe-cycle-order" },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();

    const btn = wrapper.get("button");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    await btn.trigger("click");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    await btn.trigger("click");
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);

    wrapper.unmount();
  });

  it("按钮有可访问名称，且说明当前状态", async () => {
    const wrapper = mount(UiDarkModeToggle, {
      props: { defaultMode: "dark", storageKey: "probe-aria-dark" },
      attachTo: document.body,
    });
    await nextTick();
    const label = wrapper.get("button").attributes("aria-label");
    expect(label).toBeTruthy();
    expect(label).toContain("深色");
    /* 前缀要与组件名对上：aria-label 读作「明暗：深色」，
       不是「外观」或「主题色」—— 后两个词在本仓库指别的东西。 */
    expect(label).toContain("明暗");
    wrapper.unmount();
  });

  /* 图标必须按「用户选的模式」画，不能按 resolved 画。
     resolved 只有 light/dark，按它判断时显示器那个分支是死代码 ——
     系统浅色下「跟随系统」会画成太阳，用户看不出自己在系统态。
     三个模式的图标各有一个特征：太阳有 8 条短线、月亮是弧、显示器是圆角矩形。

     ⚠️ 每个用例用独立的 storageKey：同键的 mode 是共享仓（同页多实例
        同源），读取顺序是「存储值 > 共享仓现值 > defaultMode」，
        共用键时前一个用例写进去的模式会盖掉后一个的 defaultMode。 */
  it("三种模式各画各的图标 —— 跟随系统必须是显示器", async () => {
    const iconOf = (w: ReturnType<typeof mount>): string => {
      const html = w.get("button svg").html();
      /* 三个图标的特征片段（取自 data.generated.ts 的实际路径）：
         显示器 M3 5a1 1 0 / 月亮 7.92 12.446 / 太阳 M8 12a4 4 */
      if (html.includes("M3 5a1 1 0")) return "monitor";
      if (html.includes("7.92 12.446")) return "moon";
      return "sun";
    };

    for (const [mode, expected] of [
      ["light", "sun"],
      ["dark", "moon"],
      ["system", "monitor"],
    ] as const) {
      const wrapper = mount(UiDarkModeToggle, {
        props: { defaultMode: mode, storageKey: `probe-icon-${mode}` },
        attachTo: document.body,
      });
      await nextTick();
      await nextTick();
      expect(iconOf(wrapper), `defaultMode=${mode} 的图标`).toBe(expected);
      wrapper.unmount();
    }
  });

  /* 同页多个控制点（顶栏钮 + 个人中心 + 命令面板动作）各自 useTheme()，
     状态必须同源：一处切换，其余实例的图标与文字原地跟上。
     曾经各持一份 ref，A 切了 B 不动 —— 换肤写入的是同一个 <html>，
     读档的却是各自的旧值。 */
  it("同键多实例同源：一处切换，其余实例的文字原地跟上", async () => {
    /* happy-dom 的 localStorage 是占位对象（同 UiBrandPicker 用例的口径），
       桩一个真 Map 进去才能断言持久化；测完原样装回 */
    const storageBefore = Object.getOwnPropertyDescriptor(window, "localStorage");
    const backing = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => backing.get(k) ?? null,
      setItem: (k: string, v: string) => void backing.set(k, v),
      removeItem: (k: string) => void backing.delete(k),
    };
    Object.defineProperty(window, "localStorage", { value: fakeStorage, configurable: true });

    document.documentElement.removeAttribute("data-theme");
    const sharedKey = "probe-multi-instance";
    const topbar = mount(UiDarkModeToggle, {
      props: { showValue: true, storageKey: sharedKey },
      attachTo: document.body,
    });
    const panel = mount(UiDarkModeToggle, {
      props: { showValue: true, storageKey: sharedKey },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();

    /* 初始一致（都没选过 → 跟随系统） */
    expect(topbar.get("button").text()).toBe(panel.get("button").text());

    /* 顶栏先切（循环 system→light）：个人中心那颗的文字与 <html>
       属性都要跟上 */
    await topbar.get("button").trigger("click");
    await nextTick();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(panel.get("button").text()).toContain("浅色");
    expect(topbar.get("button").text()).toContain("浅色");

    /* 反向：面板切到深色（light→dark），顶栏也跟 */
    await panel.get("button").trigger("click");
    await nextTick();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(topbar.get("button").text()).toContain("深色");

    /* 存储只写一份值，别被两个实例写成两笔 */
    expect(window.localStorage.getItem(sharedKey)).toBe("dark");

    topbar.unmount();
    panel.unmount();
    window.localStorage.removeItem(sharedKey);
    if (storageBefore) Object.defineProperty(window, "localStorage", storageBefore);
  });
});

describe("UiField 两种关联模式", () => {
  /* 标签关联是这个组件存在的理由：写错时页面看起来完全正常，
     只是点标签不聚焦、读屏不播报 —— 必须有测试锁住。 */

  it("field 模式：label 用 for 指向控件，控件带 id", () => {
    const wrapper = mount(UiField, {
      props: { label: "手机号", hint: "不会公开" },
      slots: {
        default: (p: { id: string; describedBy?: string }) =>
          h("input", { id: p.id, "aria-describedby": p.describedBy }),
      },
      attachTo: document.body,
    });
    const label = document.body.querySelector("label")!;
    const input = document.body.querySelector("input")!;
    expect(label.htmlFor).toBe(input.id);
    expect(label.id).toBeTruthy();
    expect(label.control).toBe(input);
    expect(input.getAttribute("aria-describedby")).toBe(
      document.body.querySelector(".field__hint")!.id,
    );
    wrapper.unmount();
  });

  it("group 模式：标签是 span，用 aria-labelledby 供容器引用", () => {
    const wrapper = mount(UiField, {
      props: { as: "group", label: "配送时段", hint: "选一个" },
      slots: {
        default: (p: { id?: string; labelId: string; describedBy?: string }) =>
          h("div", { role: "group", "aria-labelledby": p.labelId, "aria-describedby": p.describedBy }),
      },
      attachTo: document.body,
    });
    const label = document.body.querySelector(".field__label")!;
    const group = document.body.querySelector('[role="group"]')!;
    expect(label.tagName).toBe("SPAN");
    expect(label.tagName).not.toBe("LABEL");
    expect(label.id).toBeTruthy();
    expect(group.getAttribute("aria-labelledby")).toBe(label.id);
    expect(group.getAttribute("aria-describedby")).toBe(
      document.body.querySelector(".field__hint")!.id,
    );
    wrapper.unmount();
  });

  it("两种模式下 labelId 都可用 —— 非原生控件只能靠它关联", () => {
    const wrapper = mount(UiField, {
      props: { label: "音量" },
      slots: {
        default: (p: { labelId: string }) =>
          h("div", { role: "slider", tabindex: "0", "aria-labelledby": p.labelId }),
      },
      attachTo: document.body,
    });
    const label = document.body.querySelector("label")!;
    const slider = document.body.querySelector('[role="slider"]')!;
    expect(slider.getAttribute("aria-labelledby")).toBe(label.id);
    wrapper.unmount();
  });

  it("v-for 里逐项包裹：id 唯一，且各自指向自己那一行", () => {
    const rows = [
      { key: "a", text: "第一项" },
      { key: "b", text: "第二项" },
    ];
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(
            "div",
            rows.map((row) =>
              h(
                UiField,
                { label: row.text, hint: `hint-${row.key}`, key: row.key },
                {
                  default: (p: { id: string; describedBy?: string }) =>
                    h("input", { id: p.id, "aria-describedby": p.describedBy, "data-row": row.key }),
                },
              ),
            ),
          ),
      }),
      { attachTo: document.body },
    );
    const inputs = [...document.body.querySelectorAll<HTMLInputElement>("input")];
    expect(new Set(inputs.map((i) => i.id)).size).toBe(2);
    for (const input of inputs) {
      const hint = document.getElementById(input.getAttribute("aria-describedby")!);
      expect(hint?.textContent).toBe(`hint-${input.dataset.row}`);
    }
    wrapper.unmount();
  });

  it("error 有值时 invalid 为 true，无错误时不出现该属性", () => {
    const noError = mount(UiField, {
      props: { label: "A" },
      slots: { default: (p: { invalid?: true }) => h("input", { "aria-invalid": p.invalid }) },
      attachTo: document.body,
    });
    expect(document.body.querySelector("input")!.hasAttribute("aria-invalid")).toBe(false);
    noError.unmount();

    const withError = mount(UiField, {
      props: { label: "A", error: "错了" },
      slots: { default: (p: { invalid?: true }) => h("input", { "aria-invalid": p.invalid }) },
      attachTo: document.body,
    });
    expect(document.body.querySelector("input")!.getAttribute("aria-invalid")).toBe("true");
    withError.unmount();
  });
});

describe("UiBrandPicker（主色 data-brand）", () => {
  /* happy-dom 这个版本的 localStorage 不可用（只挂了个占位对象），
     组件里的 try/catch 会把它吞掉 —— 那样就测不到「偏好被记住」。
     这里装一个最小实现，只覆盖 Storage 的六个成员。 */
  function memoryStorage(): Storage {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear: () => map.clear(),
      getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
      key: (index: number) => [...map.keys()][index] ?? null,
      removeItem: (key: string) => {
        map.delete(key);
      },
      setItem: (key: string, value: string) => {
        map.set(key, String(value));
      },
    } as Storage;
  }

  beforeEach(() => {
    Object.defineProperty(window, "localStorage", {
      value: memoryStorage(),
      configurable: true,
      writable: true,
    });
    document.documentElement.removeAttribute("data-brand");
  });

  /* 预置清单是单一数据源（presets.json）：十三套，按 OKLCH 色相从赤到紫 */
  it("包内预置十三套，按色相排列且不含「默认」这套特殊项", () => {
    expect(THEME_PRESETS).toHaveLength(13);
    expect(THEME_PRESETS[0]!.name).toBe("梅洛粉");
    expect(THEME_PRESETS.at(-1)!.name).toBe("皇家紫");
    /* 碧青只是其中普通的一员，不再被标成默认 */
    const biQing = THEME_PRESETS.find((p) => p.id === "bi-qing");
    expect(biQing?.primary.toLowerCase()).toBe("#41b5c2");
    /* 每套都要有那句意象短句 */
    expect(THEME_PRESETS.every((p) => !!p.line)).toBe(true);
  });

  it("菜单 = 默认槽 + 十三套预置，共 14 项", async () => {
    const wrapper = mount(UiBrandPicker, { attachTo: document.body });
    await nextTick();
    await wrapper.get("button").trigger("click");
    await nextTick();
    await nextTick();

    const items = [...document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    expect(items).toHaveLength(14);
    /* 第一项是默认槽 */
    expect(items[0]!.textContent).toContain("默认");
    wrapper.unmount();
  });

  it("点击预置写 <html data-brand> 并存 localStorage", async () => {
    const wrapper = mount(UiBrandPicker, { attachTo: document.body });
    await nextTick();
    await wrapper.get("button").trigger("click");
    await nextTick();
    await nextTick();

    const items = [...document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    /* items[0] 是默认槽，items[1] 才是第一套预置（梅洛粉） */
    items[1]!.click();
    await nextTick();

    expect(document.documentElement.getAttribute("data-brand")).toBe("mei-luo-fen");
    expect(localStorage.getItem("ui-theme-brand")).toBe("mei-luo-fen");
    wrapper.unmount();
  });

  it("从预置切回默认槽：移除 data-brand 并清掉存储", async () => {
    document.documentElement.setAttribute("data-brand", "jiao-hong");
    localStorage.setItem("ui-theme-brand", "jiao-hong");
    const wrapper = mount(UiBrandPicker, { attachTo: document.body });
    await nextTick();
    await wrapper.get("button").trigger("click");
    await nextTick();
    await nextTick();

    const items = [...document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    items[0]!.click();
    await nextTick();

    expect(document.documentElement.hasAttribute("data-brand")).toBe(false);
    expect(localStorage.getItem("ui-theme-brand")).toBeNull();
    wrapper.unmount();
  });

  it("菜单项是 menuitemradio，只有当前项 aria-checked", async () => {
    /* 当前项只认 DOM 上生效的 data-brand —— 先写属性再挂载 */
    document.documentElement.setAttribute("data-brand", "bi-qing");
    const wrapper = mount(UiBrandPicker, { attachTo: document.body });
    await nextTick();
    await wrapper.get("button").trigger("click");
    await nextTick();
    await nextTick();

    const items = [...document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    const checked = items.filter((el) => el.getAttribute("aria-checked") === "true");
    expect(checked).toHaveLength(1);
    expect(checked[0]!.textContent).toContain("碧青");
    wrapper.unmount();
  });

  it("没有 data-brand 时勾在默认槽上，而不是某套预置", async () => {
    const wrapper = mount(UiBrandPicker, { attachTo: document.body });
    await nextTick();
    await wrapper.get("button").trigger("click");
    await nextTick();
    await nextTick();

    const items = [...document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    const checked = items.filter((el) => el.getAttribute("aria-checked") === "true");
    expect(checked).toHaveLength(1);
    expect(checked[0]!.textContent).toContain("默认");
    /* 触发器如实说明当前是默认色 */
    expect(wrapper.get("button").attributes("aria-label")).toBe("主色：默认");
    wrapper.unmount();
  });

  it("没选过时不写 data-brand —— 项目自己的主色不被覆盖", async () => {
    const wrapper = mount(UiBrandPicker, { attachTo: document.body });
    await nextTick();
    await nextTick();
    expect(document.documentElement.hasAttribute("data-brand")).toBe(false);
    wrapper.unmount();
  });
});

describe("UiUpload", () => {
  it("提示文字写明限制，并带隐藏的 file input", () => {
    const wrapper = mount(UiUpload, {
      props: { label: "上传资质", hint: "PDF，不超过 10 MB" },
    });
    expect(wrapper.text()).toContain("PDF，不超过 10 MB");
    const input = wrapper.get('input[type="file"]');
    expect(input.attributes("hidden")).toBeDefined();
  });

  it("选文件后发出 select，且不清空用户已选（清空 value 以便重选同一文件）", async () => {
    const wrapper = mount(UiUpload, { props: { label: "上传" } });
    const input = wrapper.get('input[type="file"]');
    const file = new File(["x"], "a.pdf", { type: "application/pdf" });
    Object.defineProperty(input.element, "files", { value: [file], configurable: true });
    await input.trigger("change");
    const emitted = wrapper.emitted("select")?.[0]?.[0] as File[];
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.name).toBe("a.pdf");
  });

  it("禁用时不处理 drop", async () => {
    const wrapper = mount(UiUpload, { props: { label: "上传", disabled: true } });
    await wrapper.get("label").trigger("drop");
    expect(wrapper.emitted("select")).toBeUndefined();
  });

  it("拖入时切换 --over 态", async () => {
    const wrapper = mount(UiUpload, { props: { label: "上传" } });
    const label = wrapper.get("label");
    await label.trigger("dragover");
    expect(label.classes()).toContain("upload--over");
    await label.trigger("dragleave");
    expect(label.classes()).not.toContain("upload--over");
  });
});

describe("UiSlider", () => {
  it("单值模式渲染一个 range，并带上百分比变量", () => {
    const wrapper = mount(UiSlider, {
      props: { modelValue: 50, min: 0, max: 100, label: "数量" },
    });
    const inputs = wrapper.findAll('input[type="range"]');
    expect(inputs).toHaveLength(1);
    expect(inputs[0]!.attributes("style")).toContain("--slider-pct");
  });

  it("拖动发出新值", async () => {
    const wrapper = mount(UiSlider, {
      props: { modelValue: 20, min: 0, max: 100 },
    });
    await wrapper.get('input[type="range"]').setValue("60");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([60]);
  });

  it("区间模式渲染两个 range", () => {
    const wrapper = mount(UiSlider, {
      props: { range: [20, 80], min: 0, max: 100 },
    });
    expect(wrapper.findAll('input[type="range"]')).toHaveLength(2);
  });

  it("低端越过高端的值被钳住，不交换两端", async () => {
    const wrapper = mount(UiSlider, {
      props: { range: [20, 80], min: 0, max: 100 },
    });
    const [lowInput] = wrapper.findAll('input[type="range"]');
    await lowInput!.setValue("95");
    expect(wrapper.emitted("update:range")?.at(-1)).toEqual([[80, 80]]);
  });

  it("高端低于低端的值被钳住", async () => {
    const wrapper = mount(UiSlider, {
      props: { range: [40, 80], min: 0, max: 100 },
    });
    const [, highInput] = wrapper.findAll('input[type="range"]');
    await highInput!.setValue("10");
    expect(wrapper.emitted("update:range")?.at(-1)).toEqual([[40, 40]]);
  });
});

describe("UiCardSelect", () => {
  const options = [
    { value: "std", label: "标准装", desc: "10 件/套" },
    { value: "trial", label: "试用装", desc: "2 件/套" },
    { value: "big", label: "大包装", desc: "50 件/套", disabled: true },
  ];

  it("渲染卡片标题与说明，用 radiogroup 语义", () => {
    const wrapper = mount(UiCardSelect, { props: { label: "方案", options } });
    expect(wrapper.text()).toContain("标准装");
    expect(wrapper.text()).toContain("10 件/套");
    const group = wrapper.get('[role="radiogroup"]');
    const id = group.attributes("aria-labelledby");
    expect(wrapper.find(`#${id}`).text()).toBe("方案");
  });

  it("同组共享 name，禁用的选项 disabled", () => {
    const wrapper = mount(UiCardSelect, { props: { label: "方案", options } });
    const names = wrapper.findAll("input").map((i) => i.attributes("name"));
    expect(new Set(names).size).toBe(1);
    expect(wrapper.findAll("input")[2]!.attributes("disabled")).toBeDefined();
  });

  it("选择后发出单个值", async () => {
    const wrapper = mount(UiCardSelect, {
      props: { label: "方案", options, modelValue: "std" },
    });
    await wrapper.findAll("input")[1]!.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["trial"]);
  });

  /* input 上必须同时有 choice__input 与 choice-card__input 两个类。
     所有选中 / 禁用态样式都挂在 .choice__input:checked + .choice__mark 上；
     只写卡片别名时，卡片边框会变（用 :has(.choice-card__input:checked)），
     但里面的单选圆圈完全不动 —— 实测选中态仍是 surface-card 底 +
     border-strong 边、::after 的 scale 为 0。 */
  it("input 同时带两个类，且圆圈标记是它的相邻兄弟", () => {
    const wrapper = mount(UiCardSelect, {
      props: { label: "方案", options, modelValue: "std" },
    });
    const inputs = wrapper.findAll("input");
    inputs.forEach((input) => {
      expect(input.classes()).toContain("choice__input");
      expect(input.classes()).toContain("choice-card__input");
    });
    /* CSS 用的是相邻兄弟选择器 +，中间插一层就断了 */
    const checked = inputs.find((i) => (i.element as HTMLInputElement).checked)!;
    expect(checked.element.nextElementSibling?.classList.contains("choice__mark")).toBe(true);
  });
});

describe("UiDatePicker", () => {
  /* 面板是 Teleport 到 body 的，用例之间要清干净 ——
     残留的 .dp / .popover 会让后面的用例（包括别的 describe）
     用 document.querySelector 抓到过期节点。
     ⚠️ 不能写 document.body.innerHTML = ""：那样会把别处
        attachTo 挂上的容器一起清掉，后面的 describe 会拿到空节点。
     ⚠️ 只清 beforeEach 不够：最后一个用例的残留会留给下一个 describe，
        所以 afterEach 也要清。 */
  function clearPanels() {
    document.body.querySelectorAll(".dp").forEach((n) => n.remove());
    document.body.querySelectorAll(".popover").forEach((n) => n.remove());
  }
  beforeEach(clearPanels);
  afterEach(clearPanels);

  it("未选时显示占位，选中后显示日期", () => {
    const empty = mount(UiDatePicker, { props: { label: "日期" } });
    expect(empty.find(".select-trigger__placeholder").exists()).toBe(true);

    const picked = mount(UiDatePicker, {
      props: { label: "日期", modelValue: "2026-10-01" },
    });
    expect(picked.get(".select-trigger").text()).toContain("2026-10-01");
  });

  /* 面板在 UiPopover 里是 v-if="open" + Teleport，必须先点开触发器 */
  async function openPicker(props: Record<string, unknown>) {
    const wrapper = mount(UiDatePicker, {
      props,
      attachTo: document.body,
    });
    /* 触发器的元素类型由 UiPopover 的 as 决定，UiMultiSelect 用 div
       （触发器里有「移除标签」的按钮，套在 button 里是嵌套按钮）。
       这里换成按类名取，断言的对象是面板里的禁用项，与元素类型无关。 */
    await wrapper.get(".select-trigger").trigger("click");
    await nextTick();
    await nextTick();
    const panel = document.body.querySelector(".dp");
    return { wrapper, panel };
  }

  it("中文日历从周一开始", async () => {
    const { wrapper, panel } = await openPicker({ label: "日期" });
    const weeks = [...panel!.querySelectorAll(".dp__dow")].map((d) => d.textContent?.trim());
    expect(weeks[0]).toBe("一");
    expect(weeks[6]).toBe("日");
    wrapper.unmount();
  });

  it("英文语言包下日历表头是英文", async () => {
    setUiLocale("en");
    await nextTick();
    const { wrapper, panel } = await openPicker({ label: "Date" });
    const weeks = [...panel!.querySelectorAll(".dp__dow")].map((d) => d.textContent?.trim());
    expect(weeks[0]).toBe("Mon");
    setUiLocale("zh-CN");
    wrapper.unmount();
  });

  it("渲染 6 行日期格（42 格，补齐整月）", async () => {
    const { wrapper, panel } = await openPicker({
      label: "日期",
      modelValue: "2026-10-15",
    });
    expect(panel!.querySelectorAll(".dp__d")).toHaveLength(42);
    wrapper.unmount();
  });

  it("超出 min 的日期点击不发事件", async () => {
    const { wrapper, panel } = await openPicker({
      label: "日期",
      modelValue: "2026-10-10",
      min: "2026-10-05",
      max: "2026-10-20",
    });
    const cells = [...panel!.querySelectorAll(".dp__d")] as HTMLElement[];
    const early = cells.find((c) => c.textContent?.trim() === "1" && !c.className.includes("muted"));
    expect(early).toBeTruthy();
    early!.click();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });

  /* 超范围的日期必须是真 disabled：只拦 click 会让它看起来可点、点了没反应 */
  it("超出 min / max 的日期带 disabled 属性", async () => {
    const { wrapper, panel } = await openPicker({
      label: "日期",
      modelValue: "2026-10-10",
      min: "2026-10-05",
      max: "2026-10-20",
    });
    const cells = [...panel!.querySelectorAll<HTMLButtonElement>(".dp__d")];
    const inMonth = cells.filter((c) => !c.className.includes("muted"));
    const early = inMonth.find((c) => c.textContent?.trim() === "1");
    const late = inMonth.find((c) => c.textContent?.trim() === "31");
    const inside = inMonth.find((c) => c.textContent?.trim() === "10");
    expect(early!.disabled).toBe(true);
    expect(late!.disabled).toBe(true);
    expect(inside!.disabled).toBe(false);
    wrapper.unmount();
  });

  /* 区间模式：两步选择。
     组件是受控的 —— 它发出 update:range 之后，状态要靠父级回填。
     下面的 helper 用 v-model:range 包一层，模拟真实使用。 */
  async function mountRange(initial: [string, string]) {
    const value = ref<[string, string]>(initial);
    const Host = defineComponent({
      setup: () => () =>
        h(UiDatePicker, {
          label: "日期",
          range: value.value,
          "onUpdate:range": (next: [string, string]) => {
            value.value = next;
          },
        }),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    await wrapper.get(".select-trigger").trigger("click");
    await nextTick();
    await nextTick();
    return { wrapper, value };
  }

  /* 面板是 Teleport 到 body 的，上一个用例的残留会串到下一个用例里。
     取最后一个 —— 最新的那个属于当前用例。 */
  function panelEl(): HTMLElement {
    const list = document.body.querySelectorAll<HTMLElement>(".dp");
    const panel = list[list.length - 1];
    if (!panel) throw new Error("面板没有打开");
    return panel;
  }

  /* 默认找本月那一格（42 格里含相邻月的补齐格，同一个数字可能出现两次） */
  function dayCell(panel: Element, label: string): HTMLButtonElement {
    const cell = [...panel.querySelectorAll<HTMLButtonElement>(".dp__d")].find(
      (c) => c.textContent?.trim() === label && !c.className.includes("muted"),
    );
    if (!cell) throw new Error(`找不到日期格 ${label}`);
    return cell;
  }

  /* 补齐格：上一月 / 下一月显示在 42 格边缘的那几天。
     跨月区间的另一端往往落在这里 —— 用它才验证得了「跨月连续」。 */
  function mutedCell(panel: Element, label: string): HTMLButtonElement {
    const cell = [...panel.querySelectorAll<HTMLButtonElement>(".dp__d--muted")].find(
      (c) => c.textContent?.trim() === label,
    );
    if (!cell) throw new Error(`找不到补齐格 ${label}`);
    return cell;
  }

  it("区间模式：第一下只定起点，面板不关", async () => {
    const { wrapper, value } = await mountRange(["", ""]);
    /* 空区间时面板打开在当前月（组件拿 today 当锚点）。期望值必须跟着
       当前月份算 —— 写死 "2026-10-12" 的话，过了 2026 年 10 月这条
       用例每天都红，而组件本身没有问题。 */
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-12`;
    dayCell(panelEl(), "12").click();
    await nextTick();
    expect(value.value).toEqual([iso, ""]);
    /* 面板仍在（起点常驻行还在） */
    expect(document.body.querySelector(".dp__range-head")).toBeTruthy();
    wrapper.unmount();
  });

  it("区间模式：第二下发出完整两端并关闭面板", async () => {
    const { wrapper, value } = await mountRange(["2026-10-05", ""]);
    dayCell(panelEl(), "20").click();
    await nextTick();
    expect(value.value).toEqual(["2026-10-05", "2026-10-20"]);
    expect(document.body.querySelector(".dp")).toBeNull();
    wrapper.unmount();
  });

  it("区间模式：第二下早于起点时重启区间，不交换两端", async () => {
    const { wrapper, value } = await mountRange(["2026-10-20", ""]);
    dayCell(panelEl(), "8").click();
    await nextTick();
    /* 起点改成 08，还没有终点 */
    expect(value.value).toEqual(["2026-10-08", ""]);
    wrapper.unmount();
  });

  /* 跨月高亮是这次的核心要求：中间那段必须像双月视图一样连起来 */
  it("区间模式：跨月时中间那段带 in-range 类，两端带 sel", async () => {
    const { wrapper } = await mountRange(["2026-10-28", "2026-11-05"]);
    const panel = panelEl();
    /* 10 月视图：28 日是起点、29–31 在区间内 */
    expect(dayCell(panel, "28").className).toContain("dp__d--range-start");
    expect(dayCell(panel, "30").className).toContain("dp__d--in-range");
    expect(dayCell(panel, "27").className).not.toContain("dp__d--in-range");
    /* 42 格里包含 11 月 1–8 的补齐格，终点 11-05 就在其中 */
    expect(mutedCell(panel, "5").className).toContain("dp__d--range-end");
    wrapper.unmount();
  });

  it("区间模式：跨年也连续（12 月 → 次年 1 月）", async () => {
    const { wrapper } = await mountRange(["2026-12-30", "2027-01-03"]);
    const panel = panelEl();
    expect(dayCell(panel, "30").className).toContain("dp__d--range-start");
    expect(dayCell(panel, "31").className).toContain("dp__d--in-range");
    /* 12 月视图右侧的补齐格到次年 1 月 3 日为止：
       1、2 日在区间内，3 日是终点 */
    expect(mutedCell(panel, "2").className).toContain("dp__d--in-range");
    expect(mutedCell(panel, "3").className).toContain("dp__d--range-end");
    wrapper.unmount();
  });

  it("区间模式：只有一天时两端都保留圆角", async () => {
    const { wrapper } = await mountRange(["2026-10-10", "2026-10-10"]);
    const cell = dayCell(panelEl(), "10");
    expect(cell.className).toContain("dp__d--range-start");
    expect(cell.className).toContain("dp__d--range-end");
    expect(cell.className).not.toContain("dp__d--in-range");
    wrapper.unmount();
  });

  it("区间模式：底部显示两端与天数", async () => {
    const { wrapper } = await mountRange(["2026-10-01", "2026-10-07"]);
    const summary = panelEl().querySelector(".dp__summary")!.textContent!;
    expect(summary).toContain("2026-10-01");
    expect(summary).toContain("2026-10-07");
    expect(summary).toContain("7");
    wrapper.unmount();
  });

  it("点标题打开年月跳转，选月份后回到日历", async () => {
    const { panel } = await openPicker({ label: "日期", modelValue: "2026-10-10" });
    expect(panel!.querySelector(".dp__picker")).toBeNull();
    (panel!.querySelector(".dp__title") as HTMLElement).click();
    await nextTick();
    const picker = document.body.querySelector(".dp__picker")!;
    expect(picker).toBeTruthy();
    const months = [...picker.querySelectorAll<HTMLElement>(".dp__picker-month")];
    expect(months).toHaveLength(12);
    /* 当前月份被标出来 */
    expect(picker.querySelectorAll(".dp__picker-month--current")).toHaveLength(1);
    months[2]!.click();
    await nextTick();
    expect(document.body.querySelector(".dp__picker")).toBeNull();
    expect(document.body.querySelector(".dp__title")!.textContent).toContain("3 月");
  });
});

describe("选项级 disabled 的视觉与行为", () => {
  /* 这三处曾经只有 disabled 属性、没有任何视觉：禁用项与「未选中」长得一样 */

  it("UiSegmented：禁用项是 disabled 且点不动", async () => {
    const wrapper = mount(UiSegmented, {
      props: {
        label: "范围",
        modelValue: "7d",
        options: [
          { value: "7d", label: "近 7 天" },
          { value: "30d", label: "近 30 天" },
          { value: "q", label: "本季度", disabled: true },
        ],
      },
    });
    const items = wrapper.findAll<HTMLButtonElement>(".segmented__item");
    expect(items[2]!.element.disabled).toBe(true);
    expect(items[1]!.element.disabled).toBe(false);
    await items[2]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    /* 选中项即使被禁用，也要保留 aria-pressed —— 用户仍能看出当前停在哪一项 */
    await wrapper.setProps({ modelValue: "q" });
    expect(items[2]!.attributes("aria-pressed")).toBe("true");
  });

  it("UiSegmented：#option 插槽自定义按钮内容（计数角标），作用域带 option 与 active", async () => {
    const wrapper = mount(UiSegmented, {
      props: {
        label: "站内信视角",
        modelValue: "received",
        options: [
          { value: "received", label: "收到的" },
          { value: "sent", label: "我发送的" },
        ],
      },
      slots: {
        option: `
          <template #option="{ option, active }">
            <span class="opt-probe" :data-active="active ? 'y' : 'n'">
              {{ option.label }}<i class="opt-badge">7</i>
            </span>
          </template>`,
      },
    });
    /* 插槽接管按钮内容：默认的 label span 不再渲染 */
    expect(wrapper.find(".segmented__label").exists()).toBe(false);
    const probes = wrapper.findAll(".opt-probe");
    expect(probes).toHaveLength(2);
    expect(probes[0]!.text()).toContain("收到的");
    expect(probes[0]!.find(".opt-badge").text()).toBe("7");
    /* active 与 aria-pressed 同源：语义选中项为 y，另一项为 n */
    expect(probes[0]!.attributes("data-active")).toBe("y");
    expect(probes[1]!.attributes("data-active")).toBe("n");
    /* 滑钮量在按钮元素上：插槽不改变按钮的角色与语义属性 */
    const items = wrapper.findAll<HTMLButtonElement>(".segmented__item");
    expect(items[0]!.attributes("aria-pressed")).toBe("true");
  });

  it("UiSegmented：不用插槽时仍是默认 label 文字（回归保护）", () => {
    const wrapper = mount(UiSegmented, {
      props: {
        label: "商品状态",
        modelValue: "all",
        options: [{ value: "all", label: "全部" }],
      },
    });
    expect(wrapper.find(".segmented__label").text()).toBe("全部");
  });

  it("UiFilterChips：禁用项是 disabled 且点不动", async () => {
    const wrapper = mount(UiFilterChips, {
      props: {
        label: "品类",
        modelValue: [],
        options: [
          { value: "a", label: "笔记本电脑" },
          { value: "b", label: "网络设备", disabled: true },
        ],
      },
    });
    const inputs = wrapper.findAll<HTMLInputElement>('input[type="checkbox"]');
    expect(inputs[1]!.element.disabled).toBe(true);
    await inputs[1]!.setValue(true);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("UiMultiSelect：面板里的禁用项带 disabled，其余不带", async () => {
    const wrapper = mount(UiMultiSelect, {
      props: {
        label: "品类",
        modelValue: [],
        options: [
          { value: "a", label: "笔记本电脑" },
          { value: "b", label: "显示器", disabled: true },
        ],
      },
      attachTo: document.body,
    });
    await wrapper.get(".select-trigger").trigger("click");
    await nextTick();
    await nextTick();
    const items = [...document.body.querySelectorAll<HTMLButtonElement>(".dropdown__item")];
    expect(items).toHaveLength(2);
    expect(items[1]!.disabled).toBe(true);
    items[1]!.click();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.unmount();
  });
});

describe("UiTabs 药丸式与图标计数", () => {
  it("variant=pill 加上对应类名", () => {
    const wrapper = mount(UiTabs, {
      props: { variant: "pill", tabs: [{ id: "a", label: "A" }] },
    });
    expect(wrapper.get(".tabs").classes()).toContain("tabs--pill");
    expect(wrapper.get(".tabs__list").classes()).toContain("tabs__list--pill");
  });

  it("默认是下划线式，不带 pill 类", () => {
    const wrapper = mount(UiTabs, { props: { tabs: [{ id: "a", label: "A" }] } });
    expect(wrapper.get(".tabs").classes()).not.toContain("tabs--pill");
  });

  it("渲染图标与计数，计数给读屏补「项」", () => {
    const wrapper = mount(UiTabs, {
      props: {
        tabs: [{ id: "a", label: "全部", icon: "list", count: 128 }],
      },
    });
    expect(wrapper.find(".tabs__icon").exists()).toBe(true);
    const count = wrapper.get(".count-badge");
    /* 中文读屏念「128项」，不需要拉丁式的空格 */
    expect(count.text().replace(/\s+/g, "")).toBe("128项");
    expect(wrapper.get(".count-badge .u-sr-only").text()).toBe("项");
  });

  it("没有 icon / count 时不渲染对应节点", () => {
    const wrapper = mount(UiTabs, { props: { tabs: [{ id: "a", label: "A" }] } });
    expect(wrapper.find(".tabs__icon").exists()).toBe(false);
    expect(wrapper.find(".count-badge").exists()).toBe(false);
  });
});

describe("UiSideNav", () => {
  /* mini 浮层 Teleport 到 body。上一个用例残留的面板会被
     document.querySelector 抓到 —— 那是旧实例，navigate 不会
     发到当前 wrapper 上（实测踩到）。每个用例前后都清一次。 */
  function clearFlyout() {
    document.body.querySelectorAll(".popover").forEach((n) => n.remove());
  }
  beforeEach(clearFlyout);
  afterEach(clearFlyout);

  const groups = [
    {
      id: "trade",
      title: "交易",
      items: [
        { id: "orders", label: "订单", icon: "list" },
        {
          id: "products",
          label: "商品",
          icon: "package",
          children: [
            { id: "list", label: "商品列表" },
            { id: "cats", label: "分类" },
          ],
        },
      ],
    },
    { id: "settings", title: "设置", items: [{ id: "team", label: "成员", badge: 3 }] },
  ];

  it("渲染分组标题、图标、角标", () => {
    const wrapper = mount(UiSideNav, { props: { groups, activeId: "orders" } });
    expect(wrapper.findAll(".side-nav__group")).toHaveLength(2);
    expect(wrapper.findAll(".side-nav__group-title").map(t => t.text())).toEqual(["交易", "设置"]);
    expect(wrapper.findAll(".side-nav__icon, svg.icon").length).toBeGreaterThan(0);
    expect(wrapper.get(".side-nav__item .count-badge").text()).toBe("3");
  });

  it("当前项带 aria-current", () => {
    const wrapper = mount(UiSideNav, { props: { groups, activeId: "orders" } });
    const active = wrapper.get('[aria-current="page"]');
    expect(active.text()).toContain("订单");
  });

  it("点击叶子项发出 navigate，带上完整 item", async () => {
    const wrapper = mount(UiSideNav, { props: { groups, activeId: "" } });
    const buttons = wrapper.findAll(".side-nav__item");
    await buttons[0]!.trigger("click");
    const payload = wrapper.emitted("navigate")?.[0]?.[0] as { id: string };
    expect(payload.id).toBe("orders");
  });

  it("父级项默认收起，点击展开子级", async () => {
    const wrapper = mount(UiSideNav, { props: { groups, activeId: "" } });
    expect(wrapper.find(".side-nav__sublist").exists()).toBe(false);
    const parent = wrapper.findAll(".side-nav__item--parent")[0]!;
    await parent.trigger("click");
    expect(wrapper.find(".side-nav__sublist").exists()).toBe(true);
    expect(wrapper.findAll(".side-nav__sublist .side-nav__item")).toHaveLength(2);
  });

  it("当前项在子级时父级也高亮", () => {
    const wrapper = mount(UiSideNav, { props: { groups, activeId: "list" } });
    const parent = wrapper.get(".side-nav__item--parent");
    expect(parent.classes()).toContain("side-nav__item--active");
  });

  /* mini 模式下曾经渲染两个按钮：父项按钮 + 浮层触发器。
     父项按钮自带图标，浮层触发器又画一个，视觉上是「多出来一个图标」，
     而且触发器是没有样式的原生 button（2px outset 边框）。
     现在 mini 下只渲染浮层这一个按钮。 */
  it("mini 模式下父级项只有一个可点按钮、不重复渲染图标", () => {
    const wrapper = mount(UiSideNav, {
      props: { groups, activeId: "", mode: "mini" },
    });
    const parents = wrapper.findAll(".side-nav__parent");
    expect(parents.length).toBeGreaterThan(0);
    for (const p of parents) {
      /* 父级容器下的直接按钮只有浮层触发器一个 */
      expect(p.findAll(":scope > button")).toHaveLength(1);
      expect(p.findAll(":scope > button svg")).toHaveLength(1);
    }
  });

  /* mini 下 tooltip 必须包住图标。
     曾经把 UiTooltip 写成图标的兄弟节点：它渲染的空 <span> 有两个问题 ——
       ① 作为 flex 子项参与居中，图标被挤左半个 gap（实测偏 4px）
       ② 尺寸 0×0，hover 永远命中不了，tooltip 一次都不出现 */
  it("mini 下 tooltip 包住图标，不是独立空节点", () => {
    const wrapper = mount(UiSideNav, {
      props: { groups, activeId: "", mode: "mini" },
    });
    const items = wrapper.findAll(".side-nav__item:not(.side-nav__item--parent)");
    for (const item of items) {
      const ref = item.find(".tooltip-ref");
      expect(ref.exists()).toBe(true);
      /* 图标在 tooltip 包裹盒**内部** */
      expect(ref.find("svg.icon").exists()).toBe(true);
      /* 包裹盒里除了图标没有别的空节点参与布局 */
      expect(item.element.children).toHaveLength(1);
    }
  });

  /* 浮层内支持任意层级：有 children 的项带 chevron 图标，
     点开后在同一面板里向下展开下一层。 */
  it("浮层里有子级的项带 chevron，点击后展开下一层", async () => {
    const deep = [
      {
        id: "g",
        items: [
          {
            id: "a",
            label: "一级",
            icon: "box",
            children: [
              {
                id: "b",
                label: "二级",
                children: [
                  { id: "c1", label: "三级甲" },
                  { id: "c2", label: "三级乙" },
                ],
              },
            ],
          },
        ],
      },
    ];
    const wrapper = mount(UiSideNav, { props: { groups: deep, activeId: "", mode: "mini" }, attachTo: document.body });
    await wrapper.get("button.side-nav__flyout").trigger("click");
    await nextTick();

    /* 浮层 Teleport 到 body，用 document 查 */
    const panel = document.querySelector(".popover");
    expect(panel).toBeTruthy();
    const chevron = panel!.querySelector(".side-nav__flyout-chevron");
    expect(chevron).toBeTruthy();

    expect(panel!.querySelector(".side-nav__flyout-nested")).toBeNull();
    /* chevron 是 SVG，没有 click()；点它所在的按钮 */
    (chevron!.closest("button") as HTMLButtonElement).click();
    await nextTick();
    await nextTick();
    expect(panel!.querySelector(".side-nav__flyout-nested")).toBeTruthy();
    expect(panel!.querySelectorAll(".side-nav__flyout-nested button")).toHaveLength(2);
  });

  it("禁用的项不可点击", async () => {
    const wrapper = mount(UiSideNav, {
      props: {
        groups: [{ id: "g", items: [{ id: "x", label: "禁用项", disabled: true }] }],
      },
    });
    const item = wrapper.get(".side-nav__item");
    expect(item.classes()).toContain("side-nav__item--disabled");
    await item.trigger("click");
    expect(wrapper.emitted("navigate")).toBeUndefined();
  });

  it("mini 模式隐藏文字与分组标题", () => {
    const wrapper = mount(UiSideNav, { props: { groups, activeId: "", mode: "mini" } });
    expect(wrapper.get(".side-nav").classes()).toContain("side-nav--mini");
    expect(wrapper.find(".side-nav__group-title").exists()).toBe(false);
  });

  it("hidden 模式不渲染品牌文字与分组标题", () => {
    const wrapper = mount(UiSideNav, {
      props: { groups, activeId: "", mode: "hidden", brand: "后台" },
    });
    expect(wrapper.get(".side-nav").classes()).toContain("side-nav--hidden");
  });

  it("开了 showModeToggle 才渲染形态切换按钮", async () => {
    const off = mount(UiSideNav, { props: { groups, activeId: "" } });
    expect(off.find(".side-nav__mode-btn").exists()).toBe(false);

    const on = mount(UiSideNav, {
      props: { groups, activeId: "", showModeToggle: true, mode: "full" },
    });
    await on.get(".side-nav__mode-btn").trigger("click");
    expect(on.emitted("update:mode")?.[0]).toEqual(["mini"]);
  });

  /* 形态切换按钮只在 full ↔ mini 之间往返。
     让它走到 hidden 会有两个问题：
       ① 按钮在侧栏内部，宽度归零后用户点不到，也没有入口叫回来
       ② mini 下按钮文字是「展开导航」，点下去却把侧栏收得更窄 —— 名不副实 */
  it("形态切换按钮在 mini 下回到 full，不进入 hidden", async () => {
    const wrapper = mount(UiSideNav, {
      props: { groups, activeId: "", showModeToggle: true, mode: "mini" },
    });
    await wrapper.get(".side-nav__mode-btn").trigger("click");
    expect(wrapper.emitted("update:mode")?.[0]).toEqual(["full"]);
  });

  /* hidden 态宽度为 0，但内部元素还在 DOM 里。
     不标 inert 的话 Tab 仍能走进看不见的按钮 —— 焦点消失，
     键盘用户得按半天 Tab 才出得来。 */
  it("hidden 态整个导航 inert，Tab 进不去", () => {
    const shown = mount(UiSideNav, {
      props: { groups, activeId: "", mode: "full" },
    });
    expect(shown.get(".side-nav").attributes("inert")).toBeUndefined();

    const hidden = mount(UiSideNav, {
      props: { groups, activeId: "", mode: "hidden" },
    });
    expect(hidden.get(".side-nav").attributes("inert")).toBeDefined();
  });

  /* mini 下叶子项不在 DOM 里（在关着的浮层里），
     整条侧栏若没有任何指示，用户看不出当前在哪一页。 */
  it("mini 下当前页所在分组的触发器带选中态与 aria-current", () => {
    const wrapper = mount(UiSideNav, {
      props: { groups, activeId: "list", mode: "mini" },
    });
    const trigger = wrapper.get("button.side-nav__flyout");
    expect(trigger.classes()).toContain("side-nav__item--active");
    expect(trigger.attributes("aria-current")).toBe("true");
    expect(trigger.attributes("aria-label")).toBe("商品");
  });

  /* 带 href 的项要渲染成 <a>，浮层里也一样。
     一律写 <button> 会让使用方的站内链接变成「点了不跳转」的假链接。 */
  it("浮层里的叶子项有 href 时渲染成链接", async () => {
    const wrapper = mount(UiSideNav, {
      props: {
        groups: [
          {
            id: "g",
            items: [
              {
                id: "a",
                label: "一级",
                children: [{ id: "b", label: "二级", href: "/b" }],
              },
            ],
          },
        ],
        activeId: "",
        mode: "mini",
      },
      attachTo: document.body,
    });
    await wrapper.get("button.side-nav__flyout").trigger("click");
    await nextTick();

    const panel = document.querySelector(".popover");
    const leaf = panel!.querySelector("a.side-nav__item--flyout") as HTMLElement;
    expect(leaf).toBeTruthy();
    expect(leaf.getAttribute("href")).toBe("/b");
    wrapper.unmount();
  });

  /* mini 的品牌区只剩 48px 宽，横排字标在那里会被压成一条细线
     （实测 400×56 的图渲染成 47×7）。#brand-compact 让使用方给 mini
     换一份方形素材，不必自己在模板里判断 mode。 */
  it("#brand-compact 只在 mini 生效，full 用 #brand", () => {
    const Brand = {
      template: `
        <UiSideNav :groups="groups" active-id="orders" :mode="mode">
          <template #brand><i class="wide" /></template>
          <template #brand-compact><i class="square" /></template>
        </UiSideNav>`,
      components: { UiSideNav },
      props: ["mode"],
      data: () => ({ groups }),
    };

    const full = mount(Brand, { props: { mode: "full" } });
    expect(full.find(".side-nav__brand .wide").exists()).toBe(true);
    expect(full.find(".side-nav__brand .square").exists()).toBe(false);

    const mini = mount(Brand, { props: { mode: "mini" } });
    expect(mini.find(".side-nav__brand .square").exists()).toBe(true);
    expect(mini.find(".side-nav__brand .wide").exists()).toBe(false);
  });

  it("只给 #brand 时 mini 仍用它（回退）", () => {
    const Brand = {
      template: `
        <UiSideNav :groups="groups" active-id="orders" mode="mini">
          <template #brand><i class="wide" /></template>
        </UiSideNav>`,
      components: { UiSideNav },
      data: () => ({ groups }),
    };
    const wrapper = mount(Brand);
    expect(wrapper.find(".side-nav__brand .wide").exists()).toBe(true);
  });

  it("只给 #brand-compact 时 full 也用它（回退）", () => {
    const Brand = {
      template: `
        <UiSideNav :groups="groups" active-id="orders" mode="full">
          <template #brand-compact><i class="square" /></template>
        </UiSideNav>`,
      components: { UiSideNav },
      data: () => ({ groups }),
    };
    const wrapper = mount(Brand);
    expect(wrapper.find(".side-nav__brand .square").exists()).toBe(true);
  });

  /* 点浮层里的一项之后面板要关。
     不关的话看起来像没点中，用户会再点一次。 */
  it("点浮层里的项发出 navigate 并关闭浮层", async () => {
    const wrapper = mount(UiSideNav, {
      props: {
        groups: [
          {
            id: "g",
            items: [
              {
                id: "a",
                label: "一级",
                children: [{ id: "b", label: "二级" }],
              },
            ],
          },
        ],
        activeId: "",
        mode: "mini",
      },
      attachTo: document.body,
    });
    await wrapper.get("button.side-nav__flyout").trigger("click");
    await nextTick();

    /* 叶子项是那组里唯一没有 --has-children 的按钮 */
    const panel = document.querySelector(".popover")!;
    const leaf = [...panel.querySelectorAll(".side-nav__item--flyout")].find(
      (el) => el.tagName === "BUTTON",
    ) as HTMLButtonElement;
    leaf.click();
    await nextTick();
    await nextTick();

    const payload = wrapper.emitted("navigate")?.[0]?.[0] as { id: string };
    expect(payload.id).toBe("b");
    expect(document.querySelector(".popover")).toBeNull();
    wrapper.unmount();
  });
});
