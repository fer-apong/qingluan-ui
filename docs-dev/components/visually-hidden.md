# UiVisuallyHidden 仅读屏可见

把文字提供给读屏软件，但视觉上不占位。

## ① 外观

视觉上不存在，但它确实在无障碍树里，读屏会念出来。用来给「看起来已经说完了」
的控件补一句只有读屏需要的话。

演示里那个按钮看起来只写着「按钮」，读屏念的是「按钮，打开筛选面板」：

<!-- demo: visually-hidden -->

```vue
<button class="btn btn--outline" type="button">
  按钮
  <UiVisuallyHidden>，打开筛选面板</UiVisuallyHidden>
</button>
```

它不是 `display: none`：那样读屏也读不到。用的是「1px 裁剪」那套写法 ——
元素还在文档流里（绝对定位、1×1px、`clip-path: inset(50%)`），画不出来，
但能被读屏访问。

### 什么时候该用它

**三个一模一样的链接 / 按钮需要区分时。** 列表里每行都有一个「查看详情」，
视觉上靠旁边的订单号区分，读屏读出来却是三个相同的「查看详情」——
加一段 sr-only 补上订单号：

<!-- demo: visually-hidden-repeat -->

```vue
<ul class="order-list">
  <li class="order-row">
    <span>陈静 · 订单 A123</span>
    <a class="order-link" href="#A123">
      查看详情
      <UiVisuallyHidden>：订单 A123</UiVisuallyHidden>
    </a>
  </li>
  <!-- …另外两行分别是 A124 / A125 -->
</ul>
```

```css
/* 用独立类名，不要改发布类 .link-brand 的属性 —— 演示样式与组件样式
   混在一起时，读者分不清哪些必须要、哪些只是排版。 */
.order-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--space-3); }
.order-row { display: flex; align-items: baseline; gap: var(--space-3); }
.order-link { margin-inline-start: auto; font-size: var(--fs-ui); color: var(--text-brand); text-decoration: none; }
.order-link:hover { text-decoration: underline; }
```

**这是 `aria-label` 做不到的。** `aria-label` 会**覆盖**可见文字，
读屏就听不到「查看详情」这个动作名了；sr-only 是**追加**，两种信息都在。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiVisuallyHidden } from "ui-standards";
</script>

<template>
  <!-- 给图标按钮补名称：图标对读屏是空的，名称只能来自这一句 -->
  <button class="icon-btn" type="button">
    <UiIcon name="x" />
    <UiVisuallyHidden>关闭对话框</UiVisuallyHidden>
  </button>

  <!-- 跳过导航：键盘用户直接跳到主内容 -->
  <a href="#main" class="skip-link">
    跳到主内容
  </a>
</template>
```

图标按钮这一类，更省事的是直接用 `UiIconButton` —— 它的 `label` 属性会把
名称正确接好。自己拼 `<button>` + 图标时才需要本组件。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `as` | `string` | `"span"` | 渲染的标签。需要块级语义时传 `"div"` |

其余属性（`id`、`class`、`data-*`）透传到根元素。`class` 是**合并**到
`.u-sr-only` 上，不会覆盖它。

## ④ 事件与插槽

默认插槽：要提供给读屏的文本。无事件。

**内容只能是文本或行内元素。** 放块级内容（如 `<div>`、`<p>`）时用
`as="div"`，否则 `<span>` 里套 `<div>` 会被浏览器拆开，句子断成两截。

## ⑤ 边界

- **会撑宽页面。** `position: absolute` 的元素如果祖先链上没有定位元素，
  它相对页面根定位 —— 放在 `overflow` 滚动容器里时，它会跑到裁剪范围之外
  并把 `documentElement.scrollWidth` 撑宽。**实测把整页撑宽 129px，而
  视觉上完全看不出异常。** 在滚动容器里用本组件，必须给滚动项加
  `position: relative`，容器自身再加 `max-width: 100%`。
- **不是 `display: none`。** 那会把内容从无障碍树里一起删掉，读屏也读不到。
- **不要用它藏可见内容。** 它的语义是「这段文字只给读屏」。要隐藏视觉内容
  用 `hidden` 属性或 CSS。
- **不处理内部焦点。** 里面的可聚焦元素仍会进入 Tab 顺序，但聚焦到的是一个
  1px 的不可见位置 —— 只放纯文本，不要放按钮或链接。
- **不替代 `aria-label` 与 `aria-describedby`。** 三者用途不同：

  | 做法 | 效果 |
  |---|---|
  | sr-only 追加文字 | 名称 = 可见文字 + 这段（**追加**） |
  | `aria-label` | 名称 = 这个值（**覆盖**可见文字） |
  | `aria-describedby` | 名称不变，描述里多一句（读屏念「名称，描述」） |

  要区分重复链接用 sr-only；要完全换掉名称用 `aria-label`；要补一段补充
  说明（不打断名称）用 `aria-describedby`。

## ⑥ 交互与键盘

- **组件本身不可聚焦**，也不接收键盘事件（它没有 `tabindex`）。
- 内容在无障碍树里，读屏按正常顺序朗读。视觉上是 1×1px、被裁到不可见。
- 视觉隐藏用 `clip-path: inset(50%)` 而不是旧的 `clip: rect(0 0 0 0)` ——
  后者已废弃。
- **鼠标点不到这段文字。** 元素被 `clip-path` 裁掉后不参与命中测试，
  点击落点会穿透到它所在的控件上 —— 这也是它不会挡住相邻元素的原因。
