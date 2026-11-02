# UiToast 轻提示

操作结果的顺带告知，不打断当前操作。全局队列，同时最多 3 条。

## ① 外观

固定在视口右下角的深色提示条，左侧 3px 色条标记语气：成功（绿）、
警告（黄）、错误（红）、信息（蓝）。默认 4 秒后自己消失，可带关闭按钮。

演示是真实组件：点按钮推入提示，看它出现在右下角、到点自己消失。

<!-- demo: toast -->

```vue
<script setup lang="ts">
import { UiToast, useToast } from "ui-standards";

const toast = useToast();
</script>

<template>
  <button class="btn btn--outline btn--sm" type="button" @click="toast.success('提交成功')">
    成功
  </button>
  <button class="btn btn--outline btn--sm" type="button" @click="toast.warning('库存不足')">
    警告
  </button>
  <button class="btn btn--outline btn--sm" type="button" @click="toast.error('提交失败')">
    错误
  </button>
  <button class="btn btn--outline btn--sm" type="button" @click="toast.info('已同步 12 条记录')">
    信息
  </button>
  <button
    class="btn btn--outline btn--sm"
    type="button"
    @click="toast.success('提交成功', { description: '我们会在 3 个工作日内与您联系' })"
  >
    带说明
  </button>

  <!-- 容器只放一次，通常放在 App.vue -->
  <UiToast />
</template>
```

组件只提供承载容器，提示由 `useToast()` 推入。`description` 是可选的第二行，
用来回答「为什么 / 接下来怎么办」—— 只写「提交失败」用户不知道该怎么办。

## ② 基础用法

容器在应用根布局里放**一次**：

```vue
<!-- App.vue -->
<template>
  <RouterView />
  <UiToast />
</template>

<script setup lang="ts">
import { UiToast } from "ui-standards";
</script>
```

任意组件里推送：

```ts
import { useToast } from "ui-standards";

const toast = useToast();

toast.success("已保存");
toast.error("保存失败", {
  description: "网络异常，请稍后重试",
  duration: 0, // 0 = 不自动关闭
});
```

`useToast()` 是模块级单例：任何组件里调用拿到的都是同一个队列，
不需要 provide / inject。

## ③ 属性、方法与参数

三组接口分开看：**组件属性**写在 `<UiToast>` 上；**推送方法**由
`useToast()` 返回；**推送参数**是调用方法时传的第二个对象。

### 组件属性

写在 `<UiToast>` 上，整页只需要配置一次：

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `closable` | `boolean` | `true` | 是否显示关闭按钮 |
| `regionLabel` | `string` | `"通知"` | 区域的可访问名称 |
| `closeLabel` | `string` | `"关闭提示"` | 关闭按钮的可访问名称 |

### 推送方法

`useToast()` 是模块级单例，返回同一组方法：

| 方法 | 参数 | 返回 | 说明 |
|---|---|---|---|
| `success` / `warning` / `error` / `info` | `(文案, 推送参数?)` | `number` | 按语气推入一条。四个方法只差语气 |
| `show` | `(文案, 推送参数 & { tone? })` | `number` | 语气由 `tone` 指定，默认 `info` |
| `dismiss` | `(id: number)` | — | 按 `id` 关掉指定的一条 |
| `clear` | — | — | 清空队列（连同定时器） |

前三个推入方法都返回该条的 `id`（一个数字），可以留着给 `dismiss` 用。

### 推送参数

调用推入方法时传的第二个对象（源码里的类型名是 `ToastOptions`）。
三个字段都可以不传：

| 参数 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `duration` | `number` | `4000` | 停留多久自动关闭（毫秒）。`0` 表示不自动关闭 |
| `description` | `string` | — | 第二行说明。给了就渲染成「标题 + 说明」两段式 |

三个参数组合各演示一次：带说明、常驻不消失、缩短停留时间。

<!-- demo: toast-options -->

```vue
<script setup lang="ts">
import { useToast } from "ui-standards";

const toast = useToast();

function withDescription() {
  toast.success("提交成功", {
    description: "我们会在 3 个工作日内与您联系",
  });
}

function sticky() {
  toast.error("同步中断", {
    description: "检查网络后重试",
    duration: 0, // 0 = 不自动关闭
  });
}

function short() {
  toast.info("已复制到剪贴板", { duration: 1500 });
}
</script>

<template>
  <button class="btn btn--outline btn--sm" type="button" @click="withDescription">
    带说明
  </button>
  <button class="btn btn--outline btn--sm" type="button" @click="sticky">
    常驻不消失
  </button>
  <button class="btn btn--outline btn--sm" type="button" @click="short">
    1.5 秒
  </button>
</template>
```

容器沿用 ② 里那一个 —— 多个推送点共用一个 `<UiToast />`，这里不再重复放。

- **不传参数就是默认行为**：单行、4 秒自动关闭。
- **`description` 只改结构，不改时长**：单行变两段式，仍然 4 秒消失。
- **`duration: 0` 必须配关闭按钮。** `closable` 默认 `true`；如果关掉它，
  常驻提示就没有任何关闭途径，用户只能刷新页面。

## ④ 事件与插槽

**无事件、无插槽。** 内容由 `useToast()` 推送。

需要自定义结构时，直接用 `.toast` 这组类自己画（样式在）：
`.toast-region` / `.toast` / `.toast--success | warning | error | info` /
`.toast__text` / `.toast__title` / `.toast__desc` / `.toast__close`。
但队列、定时器、上限这些就都得自己管 —— 不建议。

## ⑤ 边界

- **只接受纯文本。** `message` 与 `description` 都按文本渲染，不解析 HTML。
  需要链接或按钮请用 `UiModal` 或页面内的提示块。
- **同时最多 3 条，超出时移除最早的一条。** 不是排队等待 —— 第 4 条进来时
  第 1 条立刻消失，哪怕它才刚显示。
- **位置固定右下角，没有 placement 参数。** 要别的角落只能自己改
  `.toast-region` 的定位。
- **不支持操作按钮。** 需要在提示里点按钮请用 `UiModal` 或页面内提示块。
- **容器只能放一个。** 每页各放一个会出现多条容器叠加；软导航或路由切换时
  容器卸载，队列里的提示也不会在下一个容器里补显示。
- **队列是模块级单例，不随容器销毁而清空。** 单页应用里通常没问题；
  测试或多实例场景要显式调 `clear()`，否则上一条会残留。
- **移动端（≤640px）满宽**：左右各留 16px，`max-width` 失效。原因是一条
  提示在窄屏上不该再窄，左右留白只是为了让手指有地方放。

## ⑥ 交互与键盘

- **自动消失**：`duration` 到点移除，默认 4 秒。`duration: 0` 常驻。
- **关闭按钮**：点击移除。`closable="false"` 时不渲染 —— 常驻提示要么给
  足够长的 `duration`，要么提供别的关闭途径。
- **焦点**：用键盘关掉一条提示时，焦点回到提示区域（`tabindex="-1"`）——
  按钮随提示一起消失，不收焦的话焦点会掉到 `body`，用户得从页面开头重新
  Tab。鼠标点击不抢焦点。
- **读屏**：区域 `role="region"` + `aria-label`，内部 `aria-live="polite"`，
  不打断当前朗读。错误语气用 `role="alert"` 单独提升 —— 这是唯一会打断的
  场景。
- **不做悬停暂停。** 鼠标停在提示上不会延长 `duration`；需要看清就点关闭前
  自己读完，或用 `duration: 0`。
- **没有进 / 出场动画。** 插入与移除都是即时切换。
- **`Teleport` 到 `body`**，`z-index` 用 `--z-toast`，永远在最上层
  （高于模态框与抽屉）。
