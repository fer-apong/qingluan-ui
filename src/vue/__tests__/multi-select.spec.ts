import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import UiMultiSelect from "../components/UiMultiSelect.vue";

/* ============================================================
   UiMultiSelect 尺寸档
   ------------------------------------------------------------
   守契约的最小部分：size 往触发器类名上的投影（档位高度本身
   由 check:geometry 的机器断言看真实像素，这里不重复量）。
   ============================================================ */

function mountMs(props: Record<string, unknown> = {}) {
  return mount(UiMultiSelect, {
    props: {
      options: [{ label: "管理员", value: "admin" }],
      label: "角色",
      modelValue: [],
      ...props,
    },
  });
}

describe("UiMultiSelect 尺寸档", () => {
  it("默认 md：触发器不带尺寸类（基准档不挂类，DOM 保持干净）", () => {
    const wrapper = mountMs();
    const cls = wrapper.find(".select-trigger").classes();
    expect(cls).not.toContain("select-trigger--sm");
    expect(cls).not.toContain("select-trigger--lg");
  });

  it("size sm / lg：触发器挂对应档位类", () => {
    expect(mountMs({ size: "sm" }).find(".select-trigger").classes()).toContain(
      "select-trigger--sm",
    );
    expect(mountMs({ size: "lg" }).find(".select-trigger").classes()).toContain(
      "select-trigger--lg",
    );
  });
});
