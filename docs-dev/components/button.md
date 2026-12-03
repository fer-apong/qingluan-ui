# UiButton 按钮

带文字的按钮。工具条上的纯图标按钮用 `UiIconButton`，两者是两个组件。

## ① 外观

六种色调 × 三种尺寸。**默认 `tone` 是 `secondary`** —— 主操作必须显式
写 `primary`，否则每个顺手写的按钮都变成主色。

<!-- demo: button-tone -->

```vue
<UiButton tone="primary">立即购买</UiButton>
<UiButton>查看详情</UiButton>
<UiButton tone="outline">加入对比</UiButton>
<UiButton tone="text">了解更多</UiButton>
<UiButton tone="danger">删除</UiButton>
<UiButton tone="ghost" class="on-dark">联系我们</UiButton>
```

| 色调 | 用途 | 一页里出现几次 |
|---|---|---|
| `primary` | 当前页面唯一的主操作 | **一次** |
| `secondary`（默认） | 次要操作，与主操作并排 | 若干 |
| `outline` | 与内容同层的操作，需要轮廓但不抢注意力 | 若干 |
| `text` | 弱操作，含「取消」这类不打紧的出口 | 若干 |
| `danger` | 破坏性操作（删除、清空） | 视情况 |
| `ghost` | 深色面上的按钮 —— 白字半透明底 | 视情况 |

`ghost` 只用在深色面上。摆在浅色背景里是白字白底，看不见。

### 色调与语义色的分工

**按钮的 `tone` 不是语义色系统。** 两套东西的判据完全不同：

| | 按钮 `tone` | 语义色（成功 / 警告 / 信息 / 错误） |
|---|---|---|
| 表达 | **操作层级**：这个动作有多重要 | **结果状态**：事情变成了什么样 |
| 色相 | `primary` 跟随主色；其余是中性色阶 | 四档色相写死，不随主色变 |
| 典型位置 | 按钮、链接 | 提示条、Toast、标签、表单校验 |
| 例子 | 「保存」用 `primary`（重要） | 「已保存」用 `tag--success`（结果） |

所以**没有 `tone="success"` 与 `tone="warning"`**，理由分两层：

**一、语义不成立。** 「成功按钮」说不通 —— 点按钮之前还没发生任何事。
按钮表达的是意图，成功 / 警告 / 信息是发生之后的结论。「确认收货」是主操作，
它成功之后该出现的是 `tag--success` 或 `toast--success`，不是把按钮染绿。

**二、对比度不允许。** 四档语义色的 `main` 档配白字的实测值：

| 语义 | main | 配白字 | 能否做按钮底 |
|---|---|---|---|
| 成功 | `#278a47` | 4.36:1 | **不够正文 AA**（4.5） |
| 警告 | `#ae7c00` | 3.70:1 | **不够**（颜色页已注明只够大字） |
| 错误 | `#bd3d37` | 5.40:1 | 可以 |
| 信息 | `#3072c1` | 4.88:1 | 可以 |

只有错误与信息两档撑得住。如果按「语义齐四档」去做，成功与警告两档
必须改用 `bg + text` 这一对（浅底深字），那就不再是按钮的实心观感 ——
同一个 `tone` 属性里混两套视觉语法，比不做更糟。

**`danger` 是例外，因为它本来就是语义色。** 破坏性操作的红色是跨文化的
强约定，`--color-error-main` 配白字 5.40:1 达标，所以它是唯一一个
「按钮色调 = 语义色」的档位。它不是「错误按钮」，是「会造成错误的按钮」。

需要「成功后引导下一步」时，用 `primary` 按钮 + 一条 `toast--success`
说明发生了什么 —— 动作与结果是两条信息，不该挤在同一个控件里。

### 三档尺寸

与输入框同源，同档位必然等高同圆角：

<!-- demo: button-size -->

```vue
<UiButton tone="primary" size="sm">小 32px</UiButton>
<UiButton tone="primary">默认 40px</UiButton>
<UiButton tone="primary" size="lg">大 48px</UiButton>
```

触摸设备（视口 ≤767px 或 `pointer: coarse`）把 `sm` 与默认档都提到 44px，
`lg` 保持 48px。

### 图标

前置图标、后置图标、纯图标三种：

<!-- demo: button-icon -->

```vue
<UiButton tone="primary" icon="plus">新建</UiButton>
<UiButton tone="outline" icon="download">导出</UiButton>
<UiButton trailing-icon="arrow-right">下一步</UiButton>
<UiButton icon="search" label="搜索" />
<UiButton icon="trash" label="删除这条记录" tone="danger" />
```

图标尺寸随档位走：`sm` / 默认档 16px，`lg` 20px。需要固定尺寸时传
`icon-size`。任意 SVG 用 `#icon` 插槽，会替换掉 `icon` 属性。

**纯图标必须给 `label`。** 没有文字时它是唯一的可访问名称来源。给了
`label` 又写了文字，`label` 会被忽略 —— 名称来自文字，叠加 `aria-label`
会让读屏念两遍。

### 纯图标按钮：这里和 `UiIconButton` 什么关系

上面前两个纯图标按钮（搜索、删除）走的是 `UiButton` 的 `icon` + `label`。
同样的东西还有一个专门的组件：[UiIconButton](icon-button.html)。

| | `UiButton` + `icon` + `label` | `UiIconButton` |
|---|---|---|
| 可访问名称 | `label` **可选** —— 漏了不报错 | `label` **必填** —— 类型层面就挡住 |
| 图标尺寸 | 随档位（16 / 20），可 `icon-size` 覆盖 | 恒为 20px，不可改 |
| 尺寸档位 | `sm` / `md` / `lg` 三档 | `sm` / `md` 两档 |
| 色调 | 六种 | `neutral` / `danger` 两种 |
| 插槽 | 有默认插槽与 `#icon` | 无插槽 |
| 盒子 | 靠 `.btn--icon` 变成正方形 | 天生正方形 |

**该用哪个，按「这个按钮有没有可能带文字」判断：**

- 工具条、表格行内、卡片角上一排纯图标 → 用 `UiIconButton`。
  它的 `label` 必填，一排五个按钮不会有人漏写可访问名称。
- 一个位置**现在只有图标、将来可能加文字**（响应式收起、或者同一处
  既有图标版又有「图标 + 文字」版）→ 用 `UiButton`。换成带文字时只加
  `label` 换成插槽内容，不用换组件、不用重调尺寸。
- 已经有文字、还要在前面加个图标 → **只能用 `UiButton`**，
  `UiIconButton` 不接受插槽。

两者的 `size` 档位、`tone` 命名、焦点环与禁用态约定是对齐的
（`UiIconButton` 的 `neutral` 对应这里的 `secondary`），所以同一页里
混用不会看起来像两套东西。

⚠️ **不要为了统一而把纯图标全换成 `UiButton`。** 那会让 `label` 从
「必填」变成「可选」—— 一排工具条按钮少写一个 `label` 不会有任何报错，
只是读屏用户点不到。`UiIconButton` 存在的意义就是这条约束。

### 状态

加载、禁用、链接四种形态：

<!-- demo: button-state -->

```vue
<UiButton tone="primary" :loading="saving">{{ saving ? "提交中" : "提交" }}</UiButton>
<UiButton tone="primary" disabled>不可用</UiButton>
<UiButton href="#">渲染成 &lt;a&gt;</UiButton>
<UiButton href="#" disabled>链接但禁用</UiButton>
```

加载态把文字设为透明、转圈叠在中间 —— **按钮宽度不变**，所以加载前后
不会跳动。文字仍留在无障碍树里，读屏还能念出按钮名。

链接形态的禁用是「半禁用」：`pointer-events` 拦掉点击，`aria-disabled`
让读屏念「不可用」，但**键盘仍能聚焦**。原因见 ⑤ 段。

### 布局

占满整行与胶囊形：

<!-- demo: button-layout -->

```vue
<UiButton tone="primary" block>占满整行的主操作</UiButton>

<UiButton pill tone="primary">全部</UiButton>
<UiButton pill>进行中</UiButton>
<UiButton pill tone="outline" icon="filter">筛选</UiButton>
```

`block` 用于表单底部、抽屉底部这类「操作区只有这一个动作」的位置。
`pill` 用于筛选与标签切换 —— 它与 `UiFilterChips` 的区别是：按钮管动作，
筛选片管「多选状态」。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiButton } from "ui-standards";
</script>

<template>
  <!-- 主操作：一页只写一次 -->
  <UiButton tone="primary">保存</UiButton>

  <!-- 与主操作并排的次要操作 -->
  <UiButton>取消</UiButton>

  <!-- 表单提交：type 显式写 submit -->
  <UiButton tone="primary" type="submit">创建</UiButton>

  <!-- 导航：给了 href 就渲染成 <a> -->
  <UiButton href="/orders">查看全部订单</UiButton>
</template>
```

`type` 默认是 `button`，不是浏览器的 `submit`。这一条是为了让按钮放进
`<form>` 时不会顺手触发提交 —— 要提交就显式写 `type="submit"`。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `tone` | `"primary" \| "secondary" \| "outline" \| "text" \| "danger" \| "ghost"` | `"secondary"` | 色调。主操作要显式写 `primary` |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 32 / 40 / 48px。触摸设备提到 44 |
| `icon` | `string` | — | 前置图标名，与 `UiIcon` 的 `name` 同一套 |
| `trailing-icon` | `string` | — | 后置图标，用于箭头、外链这类方向性图标 |
| `icon-size` | `number` | 随档位 | 覆盖图标尺寸（16 或 20） |
| `loading` | `boolean` | `false` | 转圈、拦截点击、`aria-busy="true"` |
| `block` | `boolean` | `false` | 占满整行 |
| `pill` | `boolean` | `false` | 胶囊形，用于筛选与标签切换 |
| `disabled` | `boolean` | `false` | 不可点、不可聚焦（链接形态下仍可聚焦，见 ⑤） |
| `href` | `string` | `""` | 有值时渲染成 `<a>` |
| `type` | `"button" \| "submit" \| "reset"` | `"button"` | 原生 `type`，仅 `<button>` 形态有效 |
| `label` | `string` | `""` | 纯图标时的可访问名称 |
| `title` | `string` | 取 `label` | 纯图标时的悬停提示 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `click` | `MouseEvent` | 原生点击。禁用与加载中不触发 |

| 插槽 | 内容 |
|---|---|
| 默认 | 按钮文字。也可以是一小段行内标记（如带计数的标签） |
| `#icon` | 自定义前置图标（任意 SVG）。给了它就忽略 `icon` 属性 |

其余属性（`aria-*`、`data-*`、`class`）原样透传到底层元素。

### 两种用法各一个实例

左边是事件：点击累加并反馈「已保存」，1.2 秒后自己退回 ——
**点一下就能看到回调真的拿到了**。右边是 `#icon` 插槽：
塞进去的任意 SVG 替换掉 `icon` 属性。

<!-- demo: button-event -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiButton } from "ui-standards";

const count = ref(0);
const justSaved = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

function onSave() {
  count.value += 1;
  justSaved.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => (justSaved.value = false), 1200);
}
</script>

<template>
  <!-- click 直接绑在组件上，DOM 事件原样透传 -->
  <UiButton tone="primary" @click="onSave">
    {{ justSaved ? `已保存 · 第 ${count} 次` : "保存" }}
  </UiButton>

  <!-- #icon 插槽：给了它就忽略 icon 属性 -->
  <UiButton tone="outline">
    <template #icon>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
           fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M4 20h16" />
      </svg>
    </template>
    自定义图标
  </UiButton>
</template>
```

三条要注意：

- **`click` 拿到的是原生 `MouseEvent`**，不是自定义载荷。要传业务数据时
  在回调里闭包捕获（上面 `onSave` 没参数，因为它只累加）。
- **`#icon` 里的 SVG 必须自己带 `aria-hidden="true"`。** 组件不会替你加 ——
  它就是「任意内容」，组件无法判断那是装饰还是信息。图标旁边的文字已经
  说明了动作，所以这里必须是装饰。
- **禁用与加载中，`click` 不触发。** 不是靠 `@click.prevent`，而是
  `pointer-events: none` 加原生 `disabled`。要「点击前先校验」的语义，
  在回调里判断，不要指望禁用态替你做业务校验。

## ⑤ 边界

- **不做二次确认。** `tone="danger"` 只改颜色，不拦点击。删除确认要自己
  接 `UiModal`。
- **链接形态的禁用是「半禁用」。** `href` + `disabled` 渲染成带
  `aria-disabled="true"` 的 `<a>`：点击被 `pointer-events` 拦掉，读屏也
  念「不可用」，但**键盘仍能聚焦** —— `<a>` 没有 `disabled` 属性，强行
  摘掉 `tabindex` 会让读屏用户根本不知道这里有个不可用的链接。要彻底
  从 Tab 顺序里移出，请去掉整个按钮。
- **不给按钮加宽度。** 除 `block` 外没有宽度属性，`width` 交给外层布局
  （`col-auto` 或 `flex: none`）。按钮的 `width: auto` 是 `fit-content`，
  在栅格里撑不满 —— 这不属于按钮该管的事。
- **不做下拉按钮 / 分裂按钮。** 「按钮 + 菜单」用 `UiPopover` 组合，
  不在按钮上开 `#menu` 插槽：那会让 `click` 的语义分叉（点主体跳转、
  点箭头展开），而两个区域的可访问名称必须不同。
- **加载态不改变宽度。** 转圈用绝对定位叠在中间，文字保持原样只为占位
  （透明但仍占据宽度）。所以按钮在加载前后不会跳动。
- **`ghost` 只适合深色面。** 浅色面上是白字白底，读不出来。库不检测
  背景色，传错了没有警告。

## ⑥ 交互与键盘

- **点击**：`<button>` 原生行为，`Enter` / `Space` 都能触发。
- **链接形态**：`Enter` 触发导航，`Space` 不触发 —— 这是 `<a>` 的语义，
  不要改成按钮的行为。
- **焦点环**：`box-shadow: var(--focus-ring)`，与 `.icon-btn`、
  `a:focus-visible` 同一份令牌。三者出现在同一页上是常态，环不一致会
  看起来像某个控件坏了。
- **禁用**：`<button>` 形态下 `disabled` 后不可聚焦、不响应点击，读屏念
  「按钮，不可用」。链接形态见 ⑤。
- **加载中**：`aria-busy="true"`，点击被拦。文字保留在无障碍树里（设为
  透明而不是 `visibility: hidden`），读屏仍能念出按钮名。
- **触摸**：`sm` 与默认档在触摸设备上提到 44px 高，`lg` 保持 48px。
- **减少动效**：`prefers-reduced-motion` 下转圈仍会转 —— 它是状态指示，
  停住会让用户以为卡死。颜色过渡会关掉。
