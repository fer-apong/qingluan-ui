# UiCollapse 折叠面板

一组可展开 / 收起的区块。**内容是「留」在 DOM 里的**（不是 `v-if`）：
能做高度过渡、页内 Ctrl+F 找得到被折叠的文字、面板里的表单值不会因为折叠丢失。

## ① 外观

每一项由三部分组成：**标题**（整行可点）、可选的**右侧摘要**、右侧**箭头**。

<!-- demo: collapse-basic -->

```vue
<UiCollapse :default-expanded="['bronze']">
  <UiCollapseItem name="bronze" title="青铜">青铜会员：每月 1 次免费配送。</UiCollapseItem>
  <UiCollapseItem name="silver" title="白银">白银会员：每月 3 次免费配送，优先客服。</UiCollapseItem>
  <UiCollapseItem name="gold" title="黄金">黄金会员：无限次免费配送，专属客户经理。</UiCollapseItem>
</UiCollapse>
```

分隔线由每一项的上边框给，容器不画外框 —— 所以最后一项下面不封口，与 `.list--divided` 同一套语言。

### 右侧摘要

`#extra` 插槽放在标题右端，箭头左侧。适合「本周 58 小时」这类一眼可看的补充信息：

<!-- demo: collapse-extra -->

```vue
<UiCollapse :default-expanded="['zhang']">
  <UiCollapseItem name="zhang" title="张三">
    <template #extra>本周 58 小时</template>
    周一至周五均有提交，周三最晚到 22:40。
  </UiCollapseItem>
  <UiCollapseItem name="li" title="李四">
    <template #extra>本周 41 小时</template>
    有两天调休，代码评审参与度高。
  </UiCollapseItem>
</UiCollapse>
```

摘要**不参与点击热区判断** —— 整行都能点，摘要只是文字。不要指望它单独可点。

### 标题前的图标

`#icon` 插槽放在标题左侧。图标会继承标题的颜色 —— 悬停时标题变色，
图标跟着变：

<!-- demo: collapse-icon -->

```vue
<UiCollapse :default-expanded="['ship']">
  <UiCollapseItem name="ship" title="配送方式">
    <template #icon>
      <UiIcon name="truck" :size="18" aria-hidden="true" />
    </template>
    默认顺丰，偏远地区转邮政。
  </UiCollapseItem>
  <UiCollapseItem name="refund" title="售后政策">
    <template #icon>
      <UiIcon name="rotate-clockwise" :size="18" aria-hidden="true" />
    </template>
    七天无理由，运费由买家承担。
  </UiCollapseItem>
</UiCollapse>
```

**图标必须自己带 `aria-hidden="true"`。** 它是装饰 —— 标题文字已经说明了
这一项是什么，再让读屏念一遍图标名会让每个标题都念两个名字。
组件不替你加：它无法判断你放进插槽的是装饰还是信息。

尺寸建议 18px：比标题字号略大一点，与标题的视觉重量相当；
用 20px 会让图标压过文字。

### 手风琴

`accordion` 让同时只展开一项。**受控值的形态也会跟着变**：从数组变成单值。

<!-- demo: collapse-accordion -->

```vue
<script setup lang="ts">
import { ref } from "vue";

const single = ref<string | null>("dyn");
</script>

<template>
  <UiCollapse accordion v-model:expanded="single">
    <UiCollapseItem name="dyn" title="动态类型">变量不需要声明类型，运行时才检查。</UiCollapseItem>
    <UiCollapseItem name="static" title="静态类型">编译期就能发现类型错误，重构更安全。</UiCollapseItem>
    <UiCollapseItem name="none" title="无类型">没有类型系统，一切靠约定与测试。</UiCollapseItem>
  </UiCollapse>
</template>
```

### 标题层级

默认标题渲染成 `<p>`（不进标题导航）。面板常做页面分节，这时传 `title-tag`：

<!-- demo: collapse-heading -->

```vue
<UiCollapse :default-expanded="['a']">
  <UiCollapseItem name="a" title="配送方式" title-tag="h3">
    默认顺丰，偏远地区转邮政。
  </UiCollapseItem>
  <UiCollapseItem name="b" title="售后政策" title-tag="h3">
    七天无理由，运费由买家承担。
  </UiCollapseItem>
</UiCollapse>
```

**组件不知道自己在页面第几层**，所以不替使用者猜 —— 与 `UiEmpty` 的 `titleTag` 同一条理由。

### 禁用

<!-- demo: collapse-disabled -->

```vue
<UiCollapse :default-expanded="[1]">
  <UiCollapseItem :name="1" title="可展开">这一项正常。</UiCollapseItem>
  <UiCollapseItem :name="2" title="已归档（不可展开）" disabled>这一项不会出现。</UiCollapseItem>
  <UiCollapseItem :name="3" title="也可展开">这一项也正常。</UiCollapseItem>
</UiCollapse>
```

禁用的项**不在 Tab 顺序里**（原生 `disabled` 的效果），不是只有颜色变灰。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCollapse, UiCollapseItem } from "ui-standards";

const open = ref<string[]>(["contact"]);
</script>

<template>
  <UiCollapse v-model:expanded="open">
    <UiCollapseItem name="contact" title="联系方式">
      <UiList :items="contacts" />
    </UiCollapseItem>
    <UiCollapseItem name="invoice" title="账单地址">
      <p>默认寄到公司地址。</p>
    </UiCollapseItem>
  </UiCollapse>
</template>
```

**受控与非受控两种写法都要能用**：

| 写法 | 状态归谁 |
|---|---|
| `v-model:expanded="open"` | 你（值是 `string[]`；手风琴时是 `string \| number \| null`） |
| `:default-expanded="['a']"` | 组件内部，你只给初始值 |
| 都不传 | 组件内部，初始全收起 |

**传 `expanded` 才算受控**，`default-expanded` 只在挂载时读一次。

### 受控：外部按钮控制开合

<!-- demo: collapse-controlled -->

```vue
<script setup lang="ts">
import { computed, ref } from "vue";

const names = ["x", "y"];
const controlled = ref<string[]>([...names]);
const allOpen = computed(() => controlled.value.length > 0);

function toggleAll() {
  controlled.value = controlled.value.length ? [] : [...names];
}
</script>

<template>
  <button type="button" @click="toggleAll">{{ allOpen ? "全部收起" : "全部展开" }}</button>
  <UiCollapse v-model:expanded="controlled">
    <UiCollapseItem name="x" title="第一项">受控：外部改 expanded，这里跟着变。</UiCollapseItem>
    <UiCollapseItem name="y" title="第二项">点上面的按钮试试。</UiCollapseItem>
  </UiCollapse>
</template>
```

## ③ 属性

### UiCollapse

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `expanded` | `string \| number \| Array<string \| number> \| null` | `undefined` | 受控的展开项。**只有传 undefined 才是非受控** —— 传 `null` 是「受控且全收起」 |
| `default-expanded` | `string \| number \| Array<string \| number>` | `[]` | 非受控的初始展开项，只在挂载时读一次 |
| `accordion` | `boolean` | `false` | 同时只展开一项。**此时 `expanded` 是单值，不是数组** |

### UiCollapseItem

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `name` | `string \| number` | 内部 id | 这一项的名字。**不传就无法被外部受控** |
| `title` | `string` | `""` | 标题文字。自定义结构用 `#header` 插槽 |
| `title-tag` | `"p" \| "h2" \| "h3" \| "h4"` | `"p"` | 标题渲染成什么元素。做页面分节时传 `h3` |
| `disabled` | `boolean` | `false` | 不可展开、不可聚焦 |

## ④ 事件与插槽

### UiCollapse

| 事件 | 载荷 | 触发时机 |
|---|---|---|
| `update:expanded` | `string \| number \| Array<...> \| null` | 任一项开或关。配合 `v-model:expanded` |
| `toggle` | `(name, open: boolean)` | 同上，但带上是哪一项、新状态是什么 |

### UiCollapseItem

| 插槽 | 作用域 | 内容 |
|---|---|---|
| 默认 | `{ open }` | 面板内容 |
| `#icon` | `{ open }` | 标题前的图标。**必须自带 `aria-hidden="true"`** —— 它是装饰，标题文字已经说明了一切 |
| `#header` | `{ open }` | 自定义标题结构。给了它就忽略 `title` 属性 |
| `#extra` | `{ open }` | 右侧摘要 |
| `#arrow` | `{ open }` | 自定义箭头图标。不给就用内置的旋转箭头 |

**没有 click 事件** —— 标题是原生 `<button>`，需要时直接写 `@click` 即可（会冒泡）。

## ⑤ 边界

- **折叠时内容留在 DOM 里，不销毁。** 这是刻意的：能做高度过渡、Ctrl+F
  能找到被折叠的文字、表单值不丢。代价是 **iframe / 视频 / 重组件在折叠时
  仍在运行** —— 那种场景自己用 `v-if` 包住面板内容。
- **不做 `display-directive`（if / show）开关。** 只有「留」这一种行为。
  两套渲染语义会让「折叠后能不能搜到」变成一个随配置而变的答案。
- **不做 `trigger-areas`（分别控制哪个区域能点）。** 整行可点是唯一形态 ——
  拆成多个触发区后读屏不知道哪里能点，是可访问性的反模式。
- **箭头固定在右侧。** 不做 `arrow-placement`：左侧箭头挤占标题空间，而
  标题才是主要内容。
- **`accordion` 下 `expanded` 必须传单值。** 传数组不会报错，但「同时只开一项」
  会静默失效（数组里的第二项也会被打开）。
- **`name` 不传时用内部 id。** 这一项仍然能开合，但外部无法受控它 ——
  要受控就必须显式给 `name`。
- **不做嵌套的专门 API。** 面板里放面板天然可行，不需要额外配置。
- **不提供「全部展开 / 收起」的内置按钮。** 那是页面级操作，状态在你手里
  （见 ② 段的受控演示），组件不该替你决定按钮放哪。

## ⑥ 交互与键盘

- **整行可点**：标题栏撑满整行，不只是文字。
- **标题是原生 `<button>`。** `Enter` 与 `Space` 都能开合，读屏自动播报
  「按钮，已展开 / 已折叠」。**不要改成 `div` + `keydown`** —— 实测 Naive UI
  的折叠面板用的就是 `div`，结果无 `aria-expanded`、无 `role`、`tabIndex`
  为 `-1`、面板内零个可聚焦元素：键盘与读屏用户完全拿不到内容。
- **折叠时面板整棵子树 `inert`。** 里面的链接与表单控件不在 Tab 顺序里，
  读屏也读不到 —— 只靠 CSS 压高度做不到这一点（视觉裁剪不影响无障碍树）。
- **焦点环**：`box-shadow: var(--focus-ring)`，与全站控件同一份。
- **禁用项不在 Tab 顺序里**，读屏念「按钮，不可用」。
- **箭头旋转有过渡**（180ms），两态是同一个字形旋转 —— 不换图标，
  否则过渡中会消失一帧。
- **减少动效**：`prefers-reduced-motion` 下高度与箭头都瞬变，功能不受影响。
