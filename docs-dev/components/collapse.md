# UiCollapse 折叠面板

一组可展开 / 收起的区块。折叠时内容**留在页面里**（不销毁）：页内搜索
能找到被折叠的文字，面板里的表单值不会丢。

由两个组件组成：`UiCollapse` 是容器，`UiCollapseItem` 是每一块。属性、插槽、
事件都在这一页。

## ① 外观

每一项由标题、可选的右侧摘要、右侧箭头组成。整行可点。

<!-- demo: collapse-basic -->

```vue
<UiCollapse :default-expanded="['bronze']">
  <UiCollapseItem name="bronze" title="青铜">青铜会员：每月 1 次免费配送。</UiCollapseItem>
  <UiCollapseItem name="silver" title="白银">白银会员：每月 3 次免费配送，优先客服。</UiCollapseItem>
  <UiCollapseItem name="gold" title="黄金">黄金会员：无限次免费配送，专属客户经理。</UiCollapseItem>
</UiCollapse>
```

### 右侧摘要

`#extra` 插槽放在标题右边，适合「本周 58 小时」这类一眼能看的补充信息。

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

摘要只是文字，不单独可点。

### 标题前的图标

`#icon` 插槽放在标题左边，颜色跟随标题。

<!-- demo: collapse-icon -->

```vue
<UiCollapse :default-expanded="['ship']">
  <UiCollapseItem name="ship" title="配送方式">
    <template #icon>
      <UiIcon name="truck" aria-hidden="true" />
    </template>
    默认顺丰，偏远地区转邮政。
  </UiCollapseItem>
  <UiCollapseItem name="refund" title="售后政策">
    <template #icon>
      <UiIcon name="rotate-clockwise" aria-hidden="true" />
    </template>
    七天无理由，运费由买家承担。
  </UiCollapseItem>
</UiCollapse>
```

**图标要带 `aria-hidden="true"`。** 它是装饰：标题已经说明这一项是什么，
不加会让读屏把「卡车 配送方式」念成两个名字。

### 手风琴

`accordion` 让同时只展开一项。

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

开了手风琴，受控值从数组变成单值 —— 见 ③ 属性表。

### 标题层级

标题默认是 `<p>`，不进标题导航。面板做页面分节时传 `title-tag`：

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

**默认不是标题**：组件不知道自己在页面第几层，不替你猜层级。
与 `UiEmpty` 的 `title-tag` 同一条规则。

### 禁用

<!-- demo: collapse-disabled -->

```vue
<UiCollapse :default-expanded="[1]">
  <UiCollapseItem :name="1" title="可展开">这一项正常。</UiCollapseItem>
  <UiCollapseItem :name="2" title="已归档（不可展开）" disabled>这一项看得到，打不开。</UiCollapseItem>
  <UiCollapseItem :name="3" title="也可展开">这一项也正常。</UiCollapseItem>
</UiCollapse>
```

禁用的项不在 Tab 顺序里。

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

### 三种写法

| 写法 | 展开状态归谁 | 初始值 |
|---|---|---|
| `v-model:expanded="open"` | 你 | 你的 ref 决定 |
| `:default-expanded="['a']"` | 组件内部 | 你给的那一次 |
| 都不传 | 组件内部 | 全部收起 |

**传了 `expanded` 就是受控**（哪怕传 `null`，那是「受控且全收起」）。
只有完全不传，`default-expanded` 才会生效。

### 从外部控制

<!-- demo: collapse-controlled -->

```vue
<script setup lang="ts">
import { computed, ref } from "vue";

const names = ["x", "y"];
const expanded = ref<string[]>([...names]);
const allOpen = computed(() => expanded.value.length > 0);

function toggleAll() {
  expanded.value = expanded.value.length ? [] : [...names];
}
</script>

<template>
  <button type="button" @click="toggleAll">{{ allOpen ? "全部收起" : "全部展开" }}</button>
  <UiCollapse v-model:expanded="expanded">
    <UiCollapseItem name="x" title="第一项">外部改 expanded，这里跟着变。</UiCollapseItem>
    <UiCollapseItem name="y" title="第二项">点上面的按钮试试。</UiCollapseItem>
  </UiCollapse>
</template>
```

## ③ 属性

### UiCollapse

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `expanded` | `string \| number \| Array<string \| number> \| null` | 不传 | 受控的展开项。**传了它就是受控**，`null` 表示全收起 |
| `default-expanded` | `string \| number \| Array<string \| number>` | `[]` | 非受控的初始展开项，只在挂载时读一次 |
| `accordion` | `boolean` | `false` | 同时只展开一项。**此时 `expanded` 用单值**，不用数组 |

### UiCollapseItem

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `name` | `string \| number` | 内部 id | 这一项的身份。**要受控就必须传**，不传外部控制不了它 |
| `title` | `string` | `""` | 标题文字 |
| `title-tag` | `"p" \| "h2" \| "h3" \| "h4"` | `"p"` | 标题渲染成什么元素 |
| `disabled` | `boolean` | `false` | 打不开、不在 Tab 顺序里 |

## ④ 事件与插槽

### UiCollapse 的事件

| 事件 | 载荷 | 何时触发 |
|---|---|---|
| `update:expanded` | `string \| number \| Array<...> \| null` | 任一项开或关。配合 `v-model:expanded` |
| `toggle` | `(name, open: boolean)` | 同上，带上哪一项、新状态是什么 |

### UiCollapseItem 的插槽

| 插槽 | 作用域 | 内容 |
|---|---|---|
| 默认 | `{ open }` | 面板内容 |
| `#icon` | `{ open }` | 标题前的图标（记得带 `aria-hidden`） |
| `#header` | `{ open }` | 替换整个标题结构。给了它就忽略 `title` |
| `#extra` | `{ open }` | 右侧摘要 |
| `#arrow` | `{ open }` | 自定义箭头，不给就用内置的 |

**没有 `click` 事件。** 标题是原生 `<button>`，需要时直接写 `@click`。

## ⑤ 边界

- **折叠时内容留在页面里，不销毁。** 这是刻意的：能过渡、能页内搜索、
  表单值不丢。代价是 iframe、视频、重组件折叠后仍在运行 —— 这种内容自己用
  `v-if` 包住。
- **没有 `display-directive` 开关**（别的库有 `if` / `show` 两档）。
  这里只有「留」一种行为，所以「折叠后能不能搜到」不随配置变。
- **整行可点，不能只让箭头可点。** 没有 `trigger-areas` 这类分区配置。
- **箭头固定在右侧**，不能换到左边。
- **`accordion` 下 `expanded` 必须用单值。** 传数组不会报错，但「只开一项」
  会失效。
- **`name` 不传就没有外部控制。** 仍然能点开，但你无法从外部指定它开或关。
- **面板可以嵌套**，不需要额外配置。
- **没有内置的「全部展开 / 收起」按钮。** 那是页面级操作，按钮放哪、要不要放
  由你决定（② 段有完整写法）。

## ⑥ 交互与键盘

- **整行可点。**
- **标题是原生 `<button>`**：`Enter` 与 `Space` 都能开合，读屏会念
  「按钮，已展开 / 已折叠」。
- **折叠起来的内容不在 Tab 顺序里**，读屏也读不到 —— 需要展开才能访问。
- **禁用项不在 Tab 顺序里**，读屏念「按钮，不可用」。
- **焦点环**与全站其他控件一致。
- **系统开启「减少动态效果」时**高度与箭头直接切换，功能不受影响。
