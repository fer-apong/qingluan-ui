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

### 步骤多时折行

一行放不下时列表换行，**整组连接线会关掉**——连接线只能画在「项与项之间」，
画到行尾那段就是悬空的，看起来像还有下一步。下面这条被限制在窄容器里，
放不下五步：

<!-- demo: step-tabs-five -->

```vue
<UiStepTabs v-model="active" :steps="steps" label="下单流程">
  <template #cart><p>第 1 步：核对商品与数量。</p></template>
  <template #address><p>第 2 步：选择或新增收货地址。</p></template>
  <template #pay><p>第 3 步：选择支付方式并确认金额。</p></template>
  <template #ship><p>第 4 步：仓库出库后填写运单号。</p></template>
  <template #done><p>第 5 步：订单完成，可发起售后。</p></template>
</UiStepTabs>
```

```ts
const steps = [
  { id: "cart", label: "购物车" },
  { id: "address", label: "收货地址" },
  { id: "pay", label: "支付" },
  { id: "ship", label: "发货" },
  { id: "done", label: "完成" },
];
```

### 序号从 0 开始

`start` 控制起始序号。后端步骤数组常以 0 起，此时传 `start="0"` 让序号与
数组下标对齐：

<!-- demo: step-tabs-zero -->

```vue
<UiStepTabs v-model="active" :steps="steps" :start="0" label="内容流程">
  <template #draft><p>数组下标 0：草稿状态。</p></template>
  <template #review><p>数组下标 1：等待评审。</p></template>
  <template #publish><p>数组下标 2：已发布。</p></template>
</UiStepTabs>
```

```ts
const steps = [
  { id: "draft", label: "草稿" },
  { id: "review", label: "评审" },
  { id: "publish", label: "发布" },
];
```


### 步骤与内容都来自接口

日常最常见的场景：步骤列表与每步内容都是接口返回的，不是手写死的。
这时**插槽名也是动态的** —— 用 `v-for` + 动态插槽名（`#[step.id]`），
一个循环覆盖全部步骤，不必为每一步手写一个 `<template>`：

<!-- demo-layout: stack -->
<!-- demo: step-tabs-dynamic -->

```vue
<script setup lang="ts">
import { onMounted, ref } from "vue";
import { UiStepTabs } from "ui-standards";

interface StepData {
  id: string;
  label: string;
  body: string;
  tips: string[];
}

const steps = ref<StepData[]>([]);
/* 当前步骤可能先于数据到达（从 URL / localStorage 恢复） */
const active = ref("approve");
const loading = ref(true);

onMounted(async () => {
  steps.value = await fetch("/api/expense/steps").then((r) => r.json());
  loading.value = false;
});
</script>

<template>
  <p v-if="loading">正在加载步骤…</p>
  <UiStepTabs v-else v-model="active" :steps="steps" label="报销流程">
    <!-- 插槽名来自数据：一个 v-for 覆盖全部步骤 -->
    <template v-for="step in steps" :key="step.id" #[step.id]>
      <p>{{ step.body }}</p>
      <ul v-if="step.tips.length">
        <li v-for="tip in step.tips" :key="tip">{{ tip }}</li>
      </ul>
    </template>
  </UiStepTabs>
</template>
```

```css
ul { margin: var(--space-2) 0 0; padding-left: 1.2em; font-size: var(--fs-sm); color: var(--text-secondary); }
```

三件事值得注意：

- **`#[step.id]` 是动态插槽名。** `steps` 有几项就生成几个插槽，
  增删步骤不用改模板 —— 这正是数据驱动场景要的。
- **`steps` 为空时组件什么都不渲染。** 加载中要自己给占位
  （上面的 `v-if="loading"`），否则用户看到的是一片空白。
- **`active` 可以先于数据到达。** 传了一个 `steps` 里还不存在的 id 时，
  组件回退到第一项而不是整组空白；数据到了之后如果那个 id 在列表里，
  会自动切回它。下面演示里当前步就是先设为「审批」、数据 700ms 后才到。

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
| `modelValue` | `string` | 第一项的 `id` | 当前步骤。传了就是受控，不传组件自己管；**值不在 `steps` 里时回退到第一项** |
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
- **不支持纵向布局。** 一直横向排列，步骤多时换行。折行后**整组连接线
  关闭** —— 线只能画在项与项之间，行尾那段会变成悬空的短线。
- **受控值无效时回退到第一项。** 传了不存在的 `id`（数据晚到、步骤被裁、
  id 写错）时按第一项渲染，不会出现「所有面板都隐藏、整组 Tab 也进不去」。
  但组件不会替你修正父级的值，`update:modelValue` 也只在真实切换时发出。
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
