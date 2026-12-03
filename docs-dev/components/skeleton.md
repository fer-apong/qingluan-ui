# UiSkeleton 骨架屏

内容加载中的占位块。形状要贴近真实内容。

## ① 外观

灰色块 + 微光动画，占住「马上会有内容」的位置。四种预设形状按真实内容的
排布画出来；预设覆盖不到的，用单块自己拼。

| 形状 | 怎么给 | 画出来是什么 |
|---|---|---|
| 卡片 | `preset="card"` | 16:9 媒体位 + 三行文字，顶部圆角与卡片一致 |
| 列表 | `preset="list"` | 圆形头像 + 两行文字，按 `rows` 重复 |
| 表格 | `preset="table"` | 表头行 + `rows` 行，每行 `columns` 等分列 |
| 段落 | `preset="paragraph"` | `rows` 行正文，末行短 |
| 单块 | 不传 `preset` | `width` / `height` / `radius` 各画一块，由外层容器排布 |

下面五种形态各一段。四种预设的代码只差 `preset` 与 `rows` / `columns`。

### 卡片

卡片预设通常直接放进 `.card`，媒体位与正文的尺寸都照真实卡片取：

<!-- demo: skeleton -->

```vue
<UiSkeleton preset="card" class="card" />
```

### 列表

<!-- demo: skeleton-list -->

```vue
<UiSkeleton preset="list" :rows="3" />
```

### 表格

<!-- demo: skeleton-table -->

```vue
<UiSkeleton preset="table" :rows="3" :columns="4" />
```

### 段落

<!-- demo: skeleton-paragraph -->

```vue
<UiSkeleton preset="paragraph" :rows="4" />
```

### 单块

单块本身不带外边距，行间距由外层容器给 —— 要用几块就写几块，用
`flex-direction: column` 的容器把它们排成一行行：

<!-- demo: skeleton-block -->

```vue
<div class="sk-stack">
  <UiSkeleton width="100%" height="120px" radius="lg" />
  <UiSkeleton width="72%" height="15px" />
  <UiSkeleton width="48%" height="12px" />
</div>
```

```css
.sk-stack { display: flex; flex-direction: column; gap: var(--space-2); }
```

⚠️ 形状必须贴近真实内容。对不上的骨架比没有更糟 —— 内容出现时布局会跳。

## ② 基础用法

加载态的最小可复制写法：外层用 `aria-busy` 标记「正在加载」，骨架自己
用 `label` 给读屏一句说明。

```vue
<script setup lang="ts">
import { UiSkeleton } from "ui-standards";
</script>

<template>
  <section aria-busy="true">
    <h2>成员</h2>
    <UiSkeleton preset="list" :rows="3" label="正在加载成员列表" />
  </section>
</template>
```

数据到位后把 `aria-busy` 去掉、换成真实内容即可 —— 组件不检测加载状态。
`aria-busy` 与 `label` 是两层信息，不冲突：外层说「这个区域正在更新」，
骨架自己说「正在加载什么」。只给其中一个也能工作。

### 嵌进别的组件

骨架要套在真实组件里时，**填进那个组件的插槽，不要另写一套结构**。
`UiCard` 有 `#media` 与默认插槽，把骨架塞进去，卡片自己的边框、圆角、
内边距全部照旧：

<!-- demo: skeleton-in-card -->

```vue
<UiCard>
  <template #media>
    <UiSkeleton width="100%" height="100%" />
  </template>
  <div class="sk-card-body">
    <UiSkeleton width="62%" height="15px" />
    <UiSkeleton width="88%" height="12px" />
    <UiSkeleton width="44%" height="12px" />
  </div>
</UiCard>
```

```css
.sk-card-body { display: flex; flex-direction: column; gap: var(--space-2); }
```

- `#media` 是一条 16:9 的裁切带，骨架写 `width/height: 100%` 就铺满它，
  不要写固定高度 —— 那会把卡片撑变形。
- 正文区已经是 `.card__text`（14px、次要色），行距仍要自己给。

同样的道理适用于任何有插槽的组件：骨架只是「一块占位」，位置由宿主组件的
结构决定。**没有插槽的组件（如 `UiList`）不能塞骨架** —— 它的每一项都是
数据驱动的，加载态应该整个换成 `preset="list"`，而不是往列表里插灰块。

### 三态切换

一个区域通常有「加载中 / 有数据 / 空」三种状态。骨架只管第一种，后两种
分别是真实内容与 `UiEmpty`，三者由使用方按同一个状态变量切换：

<!-- demo: skeleton-states -->

```vue
<script setup lang="ts">
import { ref } from "vue";

const state = ref<"loading" | "ready" | "empty">("loading");
const invited = ref(false);
const members = [
  { title: "陈静", desc: "产品 · 2026-09 加入", href: "#chen" },
  { title: "李明远", desc: "研发 · 2026-08 加入", href: "#li" },
  { title: "王珂", desc: "设计 · 2026-07 加入", href: "#wang" },
];

/* 空态的按钮通常要真的做事，否则它只是个装饰 */
function invite() {
  state.value = "ready";
  invited.value = true;
}
</script>

<template>
  <div :aria-busy="state === 'loading'">
    <UiSkeleton
      v-if="state === 'loading'"
      preset="list"
      :rows="3"
      label="正在加载成员列表"
    />

    <template v-else-if="state === 'ready'">
      <UiList :items="members" divided />
      <p v-if="invited" class="sk-demo-note">已邀请 1 位成员</p>
    </template>

    <UiEmpty
      v-else
      icon="users"
      title="还没有成员"
      desc="邀请后他们会出现在这里"
    >
      <template #action>
        <button class="btn btn--primary btn--sm" type="button" @click="invite">
          邀请成员
        </button>
      </template>
    </UiEmpty>
  </div>
</template>
```

```css
.sk-demo-note { margin-top: var(--space-3); font-size: var(--fs-sm); color: var(--text-brand); }
```

三条要点：

- **三态互斥，用 `v-if` / `v-else-if` / `v-else`。** 骨架与真实内容同时
  存在会渲染出两套结构，读屏也会读到两遍。
- **`aria-busy` 只跟着加载态走。** `state === 'loading'` 时才是 true；
  写成常量会让有数据的状态一直被标记为「正在更新」。
- **骨架的形状要与它替换的那个列表一致。** 这里真实内容是 `UiList`
  （头像 + 标题/说明），所以用 `preset="list"`，不用 `card`。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `preset` | `"card" \| "list" \| "table" \| "paragraph"` | — | 预设形状。**传了它就忽略 `width` / `height` / `radius`** |
| `rows` | `number` | `3` | `list` / `table` / `paragraph` 重复几行 |
| `columns` | `number` | `4` | `table` 每行几列 |
| `width` | `string` | `"100%"` | 单块宽度，任意 CSS 长度 |
| `height` | `string` | `"1em"` | 单块高度，任意 CSS 长度 |
| `radius` | `"xs" \| "sm" \| "md" \| "lg" \| "xl" \| "2xl" \| "pill"` | `"sm"` | 单块圆角档位 |
| `label` | `string` | `""` | 读屏说明。不传是纯装饰；传了变成 `role="status"` |

`rows` / `columns` 只对预设形态有效；单块忽略它们。

## ④ 事件与插槽

无事件、无插槽。形状完全由属性决定；要预设覆盖不到的结构，用多个单块
自己拼（见 ① 段的「单块」）。

## ⑤ 边界

- **不自动铺满容器高度。** 它只占自己该占的高度；要「撑满剩余空间」由外层
  给高度或 `flex: 1`。
- **不内置加载完成检测，也不自动切换成真实内容。** 什么时候换成真实内容
  由使用方控制。
- **预设不是无限可调。** 只有四种形状；差一点也要用单块自己拼，别指望
  `preset` 能配出任意布局。
- **每块之间没有自动间距。** 单块模式由外层容器给；预设内部的行间距是
  固定的，不开放调整。
- **形状对不上比没有更糟。** 卡片就画卡片形状，别用通用灰块 ——
  内容出现时布局会跳。
- **只有微光动画一种观感。** 没有静态、脉冲或「无动画」参数；减少动效
  由全局的 `prefers-reduced-motion` 处理。
- **预设形态的媒体位是 16:9。** 真实图片如果别的比例，内容出现时仍会有
  高度跳变 —— 那种情况按实际比例用单块拼。

## ⑥ 交互与键盘

- 不可聚焦、不可交互：没有 `tabindex`，也没有任何事件处理。
- **默认是纯装饰。** 两种模式的根元素都带 `aria-hidden="true"`，读屏不会
  念出一堆无意义的灰块。
- **想要播报就传 `label`。** 给了 `label` 后根元素变成 `role="status"` +
  `aria-label`，读屏会念这一句（如「正在加载列表」）。
- **外层也可以标 `aria-busy="true"`。** 它表达的是「这个区域正在更新」，
  与 `label` 是两层信息：容器说状态，骨架说名字。两个都给不冲突；
  只给 `aria-busy` 而不给 `label` 也成立。
- 动画遵循系统「减弱动态效果」：全局规则把动画压缩到几乎瞬时，静态灰块
  仍然占住位置，布局不会跳。
