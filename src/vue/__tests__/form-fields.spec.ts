import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import UiField from "../components/UiField.vue";
import UiInput from "../components/UiInput.vue";
import UiTextarea from "../components/UiTextarea.vue";
import UiSelect from "../components/UiSelect.vue";
import UiSwitch from "../components/UiSwitch.vue";
import UiCheckboxGroup from "../components/UiCheckboxGroup.vue";
import UiRadioGroup from "../components/UiRadioGroup.vue";
import UiSegmented from "../components/UiSegmented.vue";
import UiFilterChips from "../components/UiFilterChips.vue";
import UiStepper from "../components/UiStepper.vue";
import UiTabs from "../components/UiTabs.vue";

/* ============================================================
   表单字段组件的契约测试
   ------------------------------------------------------------
   这批组件的存在意义就是「让手写标记必然漏掉的那几件事不会漏」，
   所以测试重点不是渲染得对不对，而是：
     · label 与控件是否真的关联（for ↔ id）
     · 错误 / 帮助文字是否真的挂在 aria-describedby 上
     · 错误态是否真的设置了 aria-invalid
     · 受控值是否真的能双向同步
   ============================================================ */

describe("UiField", () => {
  it("label 的 for 指向传下去的 id", () => {
    const wrapper = mount(UiField, {
      props: { label: "联系人" },
      slots: {
        default: `<template #default="{ id }"><input class="input" :id="id"></template>`,
      },
    });
    const label = wrapper.get("label");
    const input = wrapper.get("input");
    expect(label.attributes("for")).toBe(input.attributes("id"));
    expect(input.attributes("id")).toBeTruthy();
  });

  it("有 error 时把 id 挂到 aria-describedby 并标记 invalid", () => {
    const wrapper = mount(UiField, {
      props: { label: "优惠码", error: "格式不正确" },
      slots: {
        default: `<template #default="{ id, describedBy, invalid }">
          <input class="input" :id="id" :aria-describedby="describedBy" :aria-invalid="invalid">
        </template>`,
      },
    });
    const input = wrapper.get("input");
    const describedBy = input.attributes("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(wrapper.find(`#${describedBy}`).text()).toBe("格式不正确");
    expect(input.attributes("aria-invalid")).toBe("true");

    const err = wrapper.get(`#${describedBy}`);
    expect(err.classes()).toContain("field__error");
  });

  it("hint 也进 aria-describedby，与 error 可同时存在", () => {
    const wrapper = mount(UiField, {
      props: { label: "手机号", hint: "不会公开", error: "已有人使用" },
      slots: {
        default: `<template #default="{ id, describedBy }">
          <input class="input" :id="id" :aria-describedby="describedBy">
        </template>`,
      },
    });
    const ids = wrapper.get("input").attributes("aria-describedby").split(" ");
    expect(ids).toHaveLength(2);
    for (const id of ids) expect(wrapper.find(`#${id}`).exists()).toBe(true);
  });

  it("没有错误时不设 aria-invalid", () => {
    const wrapper = mount(UiField, {
      props: { label: "姓名" },
      slots: {
        default: `<template #default="{ invalid }"><input class="input" :aria-invalid="invalid"></template>`,
      },
    });
    expect(wrapper.get("input").attributes("aria-invalid")).toBeUndefined();
  });

  it("required / optional 修饰标签", () => {
    const req = mount(UiField, { props: { label: "手机号", required: true } });
    expect(req.get("label").classes()).toContain("field__label--required");

    const opt = mount(UiField, { props: { label: "公司", optional: true } });
    expect(opt.get("label").classes()).toContain("field__label--optional");
  });
});

describe("UiInput", () => {
  it("label 与 input 关联，且控件带 .input", () => {
    const wrapper = mount(UiInput, { props: { label: "联系人", modelValue: "" } });
    const input = wrapper.get("input");
    expect(input.classes()).toContain("input");
    expect(wrapper.get("label").attributes("for")).toBe(input.attributes("id"));
  });

  it("输入时实时发出 update:modelValue", async () => {
    const wrapper = mount(UiInput, { props: { label: "姓名", modelValue: "" } });
    await wrapper.get("input").setValue("张三");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["张三"]);
  });

  it("错误态同时设置 input--error 与 aria-invalid", () => {
    const wrapper = mount(UiInput, {
      props: { label: "邮箱", error: "格式不正确" },
    });
    const input = wrapper.get("input");
    expect(input.classes()).toContain("input--error");
    expect(input.attributes("aria-invalid")).toBe("true");
    const describedBy = input.attributes("aria-describedby");
    expect(wrapper.find(`#${describedBy}`).text()).toBe("格式不正确");
  });

  it("clearable 只在有内容且未禁用时出现清除按钮", async () => {
    const empty = mount(UiInput, { props: { label: "x", clearable: true, modelValue: "" } });
    expect(empty.find(".input-wrap__clear").exists()).toBe(false);

    const filled = mount(UiInput, { props: { label: "x", clearable: true, modelValue: "a" } });
    expect(filled.find(".input-wrap__clear").exists()).toBe(true);

    const disabled = mount(UiInput, {
      props: { label: "x", clearable: true, modelValue: "a", disabled: true },
    });
    expect(disabled.find(".input-wrap__clear").exists()).toBe(false);
  });

  it("点击清除发出空值", async () => {
    const wrapper = mount(UiInput, {
      props: { label: "x", clearable: true, modelValue: "abc" },
    });
    await wrapper.get(".input-wrap__clear").trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([""]);
    expect(wrapper.emitted("clear")).toHaveLength(1);
  });

  it("suffix 渲染为单位文字并加右侧内边距类", () => {
    const wrapper = mount(UiInput, { props: { label: "数量", suffix: "件" } });
    expect(wrapper.get(".input-wrap__suffix").text()).toBe("件");
    expect(wrapper.get(".input-wrap").classes()).toContain("input-wrap--suffix");
  });

  it("passwordToggle 只对密码框显示眼睛按钮", () => {
    const pwd = mount(UiInput, { props: { label: "x", type: "password", passwordToggle: true } });
    expect(pwd.find(".input-wrap__toggle").exists()).toBe(true);

    const plain = mount(UiInput, { props: { label: "x", type: "text", passwordToggle: true } });
    expect(plain.find(".input-wrap__toggle").exists()).toBe(false);

    const off = mount(UiInput, { props: { label: "x", type: "password" } });
    expect(off.find(".input-wrap__toggle").exists()).toBe(false);
  });

  it("点击眼睛在明文与密文间切换，aria 状态同步", async () => {
    const wrapper = mount(UiInput, {
      props: { label: "x", type: "password", passwordToggle: true, modelValue: "s3cret" },
    });
    const input = wrapper.get("input");
    const eye = wrapper.get(".input-wrap__toggle");
    expect(input.attributes("type")).toBe("password");
    expect(eye.attributes("aria-label")).toBe("显示密码");
    expect(eye.attributes("aria-pressed")).toBe("false");

    await eye.trigger("click");
    expect(input.attributes("type")).toBe("text");
    expect(eye.attributes("aria-label")).toBe("隐藏密码");
    expect(eye.attributes("aria-pressed")).toBe("true");
  });

  it("眼睛按钮在禁用与只读时不出现", () => {
    const disabled = mount(UiInput, {
      props: { label: "x", type: "password", passwordToggle: true, disabled: true },
    });
    expect(disabled.find(".input-wrap__toggle").exists()).toBe(false);

    const readonly = mount(UiInput, {
      props: { label: "x", type: "password", passwordToggle: true, readonly: true },
    });
    expect(readonly.find(".input-wrap__toggle").exists()).toBe(false);
  });

  it("passwordToggle 与 suffix 同传时只保留眼睛", () => {
    const wrapper = mount(UiInput, {
      props: { label: "x", type: "password", passwordToggle: true, suffix: "件" },
    });
    expect(wrapper.find(".input-wrap__toggle").exists()).toBe(true);
    expect(wrapper.find(".input-wrap__suffix").exists()).toBe(false);
  });

  it("尺寸映射到对应类", () => {
    const sm = mount(UiInput, { props: { label: "x", size: "sm" } });
    expect(sm.get("input").classes()).toContain("input--sm");
    const lg = mount(UiInput, { props: { label: "x", size: "lg" } });
    expect(lg.get("input").classes()).toContain("input--lg");
  });
});

describe("UiTextarea", () => {
  it("设了 maxlength 默认显示计数", () => {
    const wrapper = mount(UiTextarea, {
      props: { label: "备注", modelValue: "abc", maxlength: 200 },
    });
    expect(wrapper.get(".textarea-foot").text()).toContain("3 / 200");
  });

  it("未设 maxlength 时默认不显示计数", () => {
    const wrapper = mount(UiTextarea, { props: { label: "备注", modelValue: "abc" } });
    expect(wrapper.find(".textarea-foot").exists()).toBe(false);
  });

  it("错误态走 .textarea.input--error 双类", () => {
    const wrapper = mount(UiTextarea, {
      props: { label: "留言", error: "不能为空" },
    });
    const ta = wrapper.get("textarea");
    expect(ta.classes()).toContain("textarea");
    expect(ta.classes()).toContain("input--error");
    expect(ta.attributes("aria-invalid")).toBe("true");
  });

  it("输入时发出 update:modelValue", async () => {
    const wrapper = mount(UiTextarea, { props: { label: "备注", modelValue: "" } });
    await wrapper.get("textarea").setValue("希望了解交付周期");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["希望了解交付周期"]);
  });
});

describe("UiSelect", () => {
  const options = [
    { value: "laptop", label: "笔记本电脑" },
    { value: "monitor", label: "显示器" },
    { value: "mouse", label: "键鼠外设", disabled: true },
  ];

  it("渲染全部选项，禁用的选项带 disabled", () => {
    const wrapper = mount(UiSelect, { props: { label: "品类", options } });
    const rendered = wrapper.findAll("option");
    expect(rendered).toHaveLength(3);
    expect(rendered[2]!.attributes("disabled")).toBeDefined();
  });

  it("有 placeholder 且未选中时加 select--placeholder", () => {
    const wrapper = mount(UiSelect, {
      props: { label: "品类", options, placeholder: "请选择", modelValue: "" },
    });
    expect(wrapper.get("select").classes()).toContain("select--placeholder");
    expect(wrapper.findAll("option")[0]!.text()).toBe("请选择");
  });

  it("选中值后移除 placeholder 样式", () => {
    const wrapper = mount(UiSelect, {
      props: { label: "品类", options, placeholder: "请选择", modelValue: "laptop" },
    });
    expect(wrapper.get("select").classes()).not.toContain("select--placeholder");
  });

  it("切换时发出 update:modelValue 与 change", async () => {
    const wrapper = mount(UiSelect, {
      props: { label: "品类", options, modelValue: "laptop" },
    });
    await wrapper.get("select").setValue("monitor");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["monitor"]);
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["monitor"]);
  });
});

describe("UiSwitch", () => {
  it("带 role=switch，label 包住 input", () => {
    const wrapper = mount(UiSwitch, { props: { label: "接收通知", modelValue: true } });
    const input = wrapper.get("input");
    expect(input.attributes("role")).toBe("switch");
    expect(input.attributes("type")).toBe("checkbox");
    expect(wrapper.get("label").text()).toContain("接收通知");
  });

  it("切换时发出布尔值", async () => {
    const wrapper = mount(UiSwitch, { props: { label: "接收通知", modelValue: false } });
    await wrapper.get("input").setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([true]);
  });

  it("禁用时同步到 input", () => {
    const wrapper = mount(UiSwitch, { props: { label: "x", disabled: true } });
    expect(wrapper.get("input").attributes("disabled")).toBeDefined();
    expect(wrapper.get(".switch").classes()).toContain("switch--disabled");
  });

  it("错误文字挂到 aria-describedby", () => {
    const wrapper = mount(UiSwitch, { props: { label: "x", error: "必须开启" } });
    const id = wrapper.get("input").attributes("aria-describedby");
    expect(wrapper.find(`#${id}`).text()).toBe("必须开启");
  });
});

describe("UiCheckboxGroup", () => {
  const options = [
    { value: "a", label: "选项 A" },
    { value: "b", label: "选项 B" },
    { value: "c", label: "选项 C", disabled: true },
  ];

  it("选中态跟随 modelValue", () => {
    const wrapper = mount(UiCheckboxGroup, {
      props: { label: "多选", options, modelValue: ["a", "c"] },
    });
    const boxes = wrapper.findAll("input");
    expect((boxes[0]!.element as HTMLInputElement).checked).toBe(true);
    expect((boxes[1]!.element as HTMLInputElement).checked).toBe(false);
    expect((boxes[2]!.element as HTMLInputElement).checked).toBe(true);
  });

  it("勾选后发出新数组（不改原数组）", async () => {
    const current = ["a"];
    const wrapper = mount(UiCheckboxGroup, {
      props: { label: "多选", options, modelValue: current },
    });
    await wrapper.findAll("input")[1]!.setValue(true);
    const emitted = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as string[];
    expect(emitted).toEqual(["a", "b"]);
    expect(current).toEqual(["a"]);
  });

  it("取消勾选从数组中移除", async () => {
    const wrapper = mount(UiCheckboxGroup, {
      props: { label: "多选", options, modelValue: ["a", "b"] },
    });
    await wrapper.findAll("input")[0]!.setValue(false);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["b"]]);
  });

  it("用 role=group + aria-labelledby 关联组标题", () => {
    const wrapper = mount(UiCheckboxGroup, {
      props: { label: "标签维度", options },
    });
    const group = wrapper.get('[role="group"]');
    const id = group.attributes("aria-labelledby");
    expect(wrapper.find(`#${id}`).text()).toBe("标签维度");
  });

  it("整组禁用时所有选项都 disabled", () => {
    const wrapper = mount(UiCheckboxGroup, {
      props: { label: "x", options, disabled: true },
    });
    for (const box of wrapper.findAll("input")) {
      expect(box.attributes("disabled")).toBeDefined();
    }
  });

  it("direction=row 加横向类", () => {
    const wrapper = mount(UiCheckboxGroup, {
      props: { label: "x", options, direction: "row" },
    });
    expect(wrapper.get(".choice-group").classes()).toContain("choice-group--row");
  });
});

describe("UiRadioGroup", () => {
  const options = [
    { value: "basic", label: "基础方案" },
    { value: "pro", label: "标准方案" },
    { value: "custom", label: "定制方案" },
  ];

  it("用 radiogroup 语义并带组标题", () => {
    const wrapper = mount(UiRadioGroup, { props: { label: "方案", options } });
    const group = wrapper.get('[role="radiogroup"]');
    const id = group.attributes("aria-labelledby");
    expect(wrapper.find(`#${id}`).text()).toBe("方案");
  });

  it("同组选项共享同一个 name，否则浏览器会允许多选", () => {
    const wrapper = mount(UiRadioGroup, { props: { label: "方案", options } });
    const names = wrapper.findAll("input").map((i) => i.attributes("name"));
    expect(new Set(names).size).toBe(1);
    expect(names[0]).toBeTruthy();
  });

  it("选中态只对匹配的值成立", () => {
    const wrapper = mount(UiRadioGroup, {
      props: { label: "方案", options, modelValue: "pro" },
    });
    const boxes = wrapper.findAll("input");
    expect((boxes[0]!.element as HTMLInputElement).checked).toBe(false);
    expect((boxes[1]!.element as HTMLInputElement).checked).toBe(true);
  });

  it("选择后发出单个值", async () => {
    const wrapper = mount(UiRadioGroup, {
      props: { label: "方案", options, modelValue: "basic" },
    });
    await wrapper.findAll("input")[2]!.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["custom"]);
  });
});

describe("UiSegmented", () => {
  const options = [
    { value: "all", label: "全部" },
    { value: "on", label: "在售" },
    { value: "off", label: "已下架" },
  ];

  it("aria-pressed 只对当前项为 true", () => {
    const wrapper = mount(UiSegmented, {
      props: { options, modelValue: "on" },
    });
    const pressed = wrapper.findAll("button").map((b) => b.attributes("aria-pressed"));
    expect(pressed).toEqual(["false", "true", "false"]);
  });

  it("点击切换并发出新值", async () => {
    const wrapper = mount(UiSegmented, {
      props: { options, modelValue: "all" },
    });
    await wrapper.findAll("button")[2]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["off"]);
  });

  it("点当前项不重复发事件", async () => {
    const wrapper = mount(UiSegmented, {
      props: { options, modelValue: "all" },
    });
    await wrapper.findAll("button")[0]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("按钮都是 type=button，不会误提交表单", () => {
    const wrapper = mount(UiSegmented, { props: { options } });
    for (const btn of wrapper.findAll("button")) {
      expect(btn.attributes("type")).toBe("button");
    }
  });

  it("禁用项不可点击", async () => {
    const wrapper = mount(UiSegmented, {
      props: {
        options: [...options.slice(0, 2), { value: "off", label: "已下架", disabled: true }],
        modelValue: "all",
      },
    });
    expect(wrapper.findAll("button")[2]!.attributes("disabled")).toBeDefined();
  });
});

describe("UiFilterChips", () => {
  const options = [
    { value: "laptop", label: "笔记本电脑" },
    { value: "monitor", label: "显示器" },
  ];

  it("用 checkline 结构渲染，且不带 .choice__mark", () => {
    const wrapper = mount(UiFilterChips, {
      props: { options, modelValue: ["laptop"] },
    });
    expect(wrapper.findAll(".checkline__item")).toHaveLength(2);
    expect(wrapper.find(".choice__mark").exists()).toBe(false);
  });

  it("选中态跟随 modelValue 并发出新数组", async () => {
    const wrapper = mount(UiFilterChips, {
      props: { options, modelValue: [] },
    });
    await wrapper.findAll("input")[1]!.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["monitor"]]);
  });

  it("组标题通过 aria-labelledby 关联", () => {
    const wrapper = mount(UiFilterChips, {
      props: { label: "品类", options },
    });
    const group = wrapper.get('[role="group"]');
    const id = group.attributes("aria-labelledby");
    expect(wrapper.find(`#${id}`).text()).toBe("品类");
  });

  /* 单选模式（multiple: false） */

  it("单选模式渲染 button 而非 checkbox，选中态走 aria-pressed", () => {
    const wrapper = mount(UiFilterChips, {
      props: { options, modelValue: ["laptop"], multiple: false },
    });
    expect(wrapper.findAll("input")).toHaveLength(0);
    const buttons = wrapper.findAll("button.checkline__item");
    expect(buttons).toHaveLength(2);
    expect(buttons[0]!.attributes("aria-pressed")).toBe("true");
    expect(buttons[1]!.attributes("aria-pressed")).toBe("false");
  });

  it("单选模式互斥：选另一项替换掉原值", async () => {
    const wrapper = mount(UiFilterChips, {
      props: { options, modelValue: ["laptop"], multiple: false },
    });
    await wrapper.findAll("button.checkline__item")[1]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["monitor"]]);
  });

  /* 筛选栏必须能回到「不限」—— 这是它与 UiSegmented 最本质的区别 */
  it("单选模式再点当前项 = 取消，回到空数组", async () => {
    const wrapper = mount(UiFilterChips, {
      props: { options, modelValue: ["laptop"], multiple: false },
    });
    await wrapper.findAll("button.checkline__item")[0]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
  });

  it("单选模式的禁用项不响应点击", async () => {
    const wrapper = mount(UiFilterChips, {
      props: {
        modelValue: [],
        multiple: false,
        options: [
          { value: "a", label: "笔记本电脑" },
          { value: "b", label: "显示器", disabled: true },
        ],
      },
    });
    const buttons = wrapper.findAll("button.checkline__item");
    expect(buttons[1]!.attributes("disabled")).toBeDefined();
    await buttons[1]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("默认仍是多选：不传 multiple 时渲染 checkbox", () => {
    const wrapper = mount(UiFilterChips, { props: { options } });
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(2);
    expect(wrapper.findAll("button.checkline__item")).toHaveLength(0);
  });
});

describe("UiStepper", () => {
  it("到下限时减号禁用，到上限时加号禁用", () => {
    const low = mount(UiStepper, { props: { label: "数量", modelValue: 1, min: 1, max: 10 } });
    const lowBtns = low.findAll("button");
    expect(lowBtns[0]!.attributes("disabled")).toBeDefined();
    expect(lowBtns[1]!.attributes("disabled")).toBeUndefined();

    const high = mount(UiStepper, { props: { label: "数量", modelValue: 10, min: 1, max: 10 } });
    const highBtns = high.findAll("button");
    expect(highBtns[0]!.attributes("disabled")).toBeUndefined();
    expect(highBtns[1]!.attributes("disabled")).toBeDefined();
  });

  it("点击加减按步长发出新值", async () => {
    const wrapper = mount(UiStepper, {
      props: { label: "数量", modelValue: 10, min: 1, max: 100, stepSize: 5 },
    });
    const btns = wrapper.findAll("button");
    await btns[1]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([15]);
    await btns[0]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([5]);
  });

  it("越界输入被钳到上下限", async () => {
    const wrapper = mount(UiStepper, {
      props: { label: "数量", modelValue: 10, min: 1, max: 100 },
    });
    await wrapper.get("input").setValue("500");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([100]);
  });

  it("用 UiField 包住，label 与 input 关联", () => {
    const wrapper = mount(UiStepper, { props: { label: "采购数量" } });
    const input = wrapper.get("input");
    expect(input.attributes("id")).toBeTruthy();
    expect(wrapper.get("label").attributes("for")).toBe(input.attributes("id"));
    expect(wrapper.text()).toContain("采购数量");
  });

  /* 单位必须在带边框的按钮组外面 —— 放进去会让右侧多出一段空白边框，
     也让人以为单位能点。结构一旦被改回去，这两条会失败。 */
  it("suffix 渲染在 .stepper 外面，与按钮组同级", () => {
    const wrapper = mount(UiStepper, { props: { label: "数量", suffix: "件" } });
    const suffix = wrapper.get(".stepper__suffix");
    expect(suffix.element.parentElement?.classList.contains("stepper-row")).toBe(true);
    expect(suffix.element.closest(".stepper")).toBeNull();
    expect(wrapper.get(".stepper").text()).not.toContain("件");
  });

  /* .stepper 是 inline-flex，但它在 UiField 的 flex column 里会被 blockify，
     不加 align-self: flex-start 就会被 stretch 拉满整行。CSS 靠
     .stepper-row 的 align-self 挡住；组件这边保证外层结构存在。 */
  it("有 .stepper-row 作为外层，撑开宽度的责任在它身上", () => {
    const wrapper = mount(UiStepper, { props: { label: "数量", suffix: "件" } });
    const row = wrapper.get(".stepper-row");
    expect(row.find(".stepper").exists()).toBe(true);
    /* 单位与按钮组必须是 row 的直接子元素，否则 gap 控不住间距 */
    expect(row.findAll(":scope > .stepper, :scope > .stepper__suffix")).toHaveLength(2);
  });
});

describe("UiTabs 内容数组", () => {
  it("content 字段直接渲染面板内容", () => {
    const wrapper = mount(UiTabs, {
      props: {
        tabs: [
          { id: "a", label: "产品介绍", content: "这是产品介绍的内容" },
          { id: "b", label: "使用要点", content: "这是使用要点的内容" },
        ],
      },
    });
    const panels = wrapper.findAll('[role="tabpanel"]');
    expect(panels[0]!.text()).toBe("这是产品介绍的内容");
    expect(panels[1]!.text()).toBe("这是使用要点的内容");
  });

  it("切换标签后面板内容跟着换", async () => {
    const wrapper = mount(UiTabs, {
      props: {
        tabs: [
          { id: "a", label: "一", content: "内容一" },
          { id: "b", label: "二", content: "内容二" },
        ],
      },
    });
    /* v-show 控制的是内联 display，未挂载到 document 时 isVisible() 不可靠，
       直接读 style 更准确。 */
    const visible = () =>
      wrapper
        .findAll('[role="tabpanel"]')
        .filter((p) => !String(p.attributes("style") ?? "").includes("display: none"))[0]
        ?.text();
    expect(visible()).toBe("内容一");
    await wrapper.findAll('[role="tab"]')[1]!.trigger("click");
    expect(visible()).toBe("内容二");
  });

  it("具名插槽优先于 content 字段", () => {
    const wrapper = mount(UiTabs, {
      props: { tabs: [{ id: "a", label: "一", content: "来自数组" }] },
      slots: { a: "<span>来自插槽</span>" },
    });
    expect(wrapper.get('[role="tabpanel"]').text()).toBe("来自插槽");
  });
});
