# UiStepTabs 步骤导航

把一段长流程拆成几步，点哪一步就看哪一步的内容。

## ① 外观

横向的序号圆点 + 步骤名，当前项高亮；下方是这一步的内容面板。
点哪一步就看哪一步，可以直接跳步。

演示有三步：填写资料 / 确认信息 / 提交审核，面板内容各不相同。

<!-- demo: step-tabs -->

```vue
<UiStepTabs v-model="active" :steps="steps" label="发布流程">
  <template #fill>
    <p>第一步：填写标题、描述与负责人。</p>
  </template>
  <template #confirm>
    <p>第二步：核对信息。</p>
  </template>
  <template #submit>
    <p>第三步：提交后进入审核队列。</p>
  </template>
</UiStepTabs>
```

```ts
const steps = [
  { id: "fill", label: "填写资料" },
  { id: "confirm", label: "确认信息" },
  { id: "submit", label: "提交审核" },
];
```

面板走具名插槽，插槽名 = `step.id`。没有默认插槽兜底 —— 一个公用插槽
只会得到「切了标签但内容不变」。


## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiStepTabs } from "ui-standards";

const steps = [
  { id: "install", label: "装包" },
  { id: "style", label: "引样式" },
  { id: "use", label: "用组件" },
];
const active = ref("install");
</script>

<template>
  <UiStepTabs v-model="active" :steps="steps" label="接入步骤">
    <template #install>
      <p>第一步的内容。</p>
    </template>
    <template #style>
      <p>第二步的内容。</p>
    </template>
    <template #use>
      <p>第三步的内容。</p>
    </template>
  </UiStepTabs>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `steps` | `StepTabItem[]` | — | **必需**。每项 `{ id, label }`，`id` 同时是插槽名 |
| `modelValue` | `string` | 第一项的 `id` | 当前步骤。传了就是受控，不传组件自己管 |
| `label` | `string` | 取语言包 | tablist 的可访问名称 |
| `start` | `number` | `1` | 起始序号。传 `0` 则从 0 开始编号 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 / 用途 |
|---|---|---|
| `update:modelValue` | `(id: string) => void` | 点击或键盘切换步骤时 |
| 同名具名插槽 | `{ id }` | 每个 `steps[i].id` 对应一个插槽，放这一步的内容 |

**没有默认插槽。** 四个步骤共用一段内容只会得到「切了但内容不变」，
那正是这个组件要避免的情况。

## ⑤ 边界

- **它是导航，不是向导。** 不校验、不推进、不阻止跳步 —— 想限制「必须按顺序」
  得自己在 `update:modelValue` 里判断要不要接受这次切换。
- **不显示完成状态。** 序号永远是数字，不会变成对勾；`UiSteps` 才有
  已完成 / 当前 / 未开始三态。
- **不支持纵向布局。** 一直是横向，步骤多时换行（窄屏隐藏连接线）。
- **面板内容同时只挂一个。** 非当前面板是 `v-show` 隐藏而非销毁，
  所以面板内组件的状态会被保留 —— 想每次进入都重置，自己在面板里处理。
- **步骤项的视觉只有序号 + 文字。** 不支持图标或自定义标记。

## ⑥ 交互与键盘

- **点击**：点任一步骤即切换，不需要先聚焦再回车。
- **Tab**：整组只占一个 Tab 位（roving tabindex），进入的是当前项。
- **← →**：在步骤间切换，焦点跟着走。
- **Home / End**：跳到第一步 / 最后一步。
- **读屏**：语义是标签页（`tablist` / `tab` / `tabpanel`），
  每项朗读「步骤名，第 N 项，共 M 项」；面板带 `tabindex="0"`，
  键盘用户可以直接进去读内容。
