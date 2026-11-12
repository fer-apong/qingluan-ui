# UiAvatar 头像

只做展示：图片、首字回退、人形图标兜底。**不含菜单** —— 点击出菜单
用 `UiPopover` 包一层，见 ② 段的示例。

## ① 外观

四档尺寸，对齐控件高度 —— 头像和按钮、输入框放同一行时天然同高。

<!-- demo: avatar-size -->

```vue
<UiAvatar size="xs" name="张三" />
<UiAvatar size="sm" name="李四" />
<UiAvatar size="md" name="王五" />
<UiAvatar size="lg" name="赵六" />
```

| 档 | 尺寸 | 用在哪 |
|---|---|---|
| `xs` | 24 | 顶栏右上角、表格行内 |
| `sm` | 32 | 列表、评论 |
| `md`（默认） | 40 | 一般页面 |
| `lg` | 48 | 个人资料页 |

头像外面是「画框」：一圈 1px 边框、一圈页面底色的间隔，里面才是图片。
间隔在 `xs` / `sm` 是 1px，`md` / `lg` 是 2px —— 小尺寸里 2px 会吃掉
太多可用面积。

### 两种形状

默认圆形；方形用于项目、团队这类「不是人」的对象。

<!-- demo: avatar-shape -->

```vue
<UiAvatar size="lg" name="张三" shape="circle" />
<UiAvatar size="lg" name="张三" shape="square" />
<UiAvatar size="md" name="产品组" shape="square" />
```

### 三种回退状态

<!-- demo: avatar-fallback -->

```vue
<UiAvatar :src="photo" name="张三" />
<UiAvatar name="李四" />
<UiAvatar />
<UiAvatar :src="broken" name="王五" />
```

从左到右：

| 状态 | 显示 |
|---|---|
| 有图 | 图片 |
| 有名字、没图 | 名字首字（张三 → 张） |
| 没名字、没图 | 人形图标 |
| 图片加载失败 | 自动退回名字首字 |

**首字那档最要紧。** 后台系统一屏十个没上传头像的人，如果都显示同一个人形图标，
读者分不出谁是谁。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiAvatar } from "ui-standards";
</script>

<template>
  <!-- 有图 -->
  <UiAvatar :src="user.avatar" :name="user.name" />

  <!-- 没图，显示首字 -->
  <UiAvatar :name="user.name" />

  <!-- 高清屏 -->
  <UiAvatar :src="user.avatar" :name="user.name"
            :srcset="`${user.avatar2x} 2x`" />

  <!-- 旁边已经有名字，头像只是装饰 -->
  <UiAvatar :src="user.avatar" alt="" />
</template>
```

### 可点击 + 下拉菜单

头像自己不实现菜单，用 `UiPopover` 的 `#trigger` 插槽包一层：

<!-- demo: avatar-menu -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiAvatar, UiPopover } from "ui-standards";
import type { PopoverEntry } from "ui-standards";

const menu: PopoverEntry[] = [
  { type: "item", id: "profile", label: "个人资料" },
  { type: "item", id: "settings", label: "账号设置" },
  { type: "divider" },
  { type: "item", id: "logout", label: "退出登录", danger: true },
];

function onSelect(id: string | number) {
  // 跳转或执行动作
}
</script>

<template>
  <UiPopover :items="menu" placement="bottom-end" as="div" class="avatar-trigger" @select="onSelect">
    <template #trigger>
      <UiAvatar :src="user.avatar" :name="user.name" interactive />
    </template>
  </UiPopover>
</template>
```

外加这一小段样式，让触发器有圆角焦点环：

```css
/* 焦点落在 UiPopover 的触发容器上，不在头像自己身上。
   所以焦点环必须写在外层 —— 给它一个与头像同形的圆角。 */
.avatar-trigger {
  display: inline-flex;
  border-radius: var(--radius-full);
  cursor: pointer;
}
.avatar-trigger:focus-visible {
  outline: 0;
  box-shadow: var(--focus-ring);
}
```

三个要点：

- **`as="div"` 必须写。** 头像不是按钮，套在 `<button>` 里是非法嵌套。
  传了 `div` 之后 `UiPopover` 会自动补 `role="button"`、`tabindex="0"`、
  Enter / Space / ↓ 的键盘处理。
- **`interactive` 只改外观**（悬停加粗边框）。它**不含焦点环** ——
  焦点落在 `UiPopover` 的触发容器上，头像拿不到 `:focus-visible`。
  焦点环写在外层触发器，见上面那两段样式。开合行为也由 `UiPopover` 管，
  头像本身不持有任何状态。
- **`placement="bottom-end"`**：右上角的头像，菜单应该往左下展开，
  否则会顶出屏幕右边。

### 用在表格行内

<!-- demo: avatar-table -->

```vue
<table class="table table--cards">
  <thead>
    <tr><th scope="col">成员</th><th scope="col">角色</th><th scope="col">最近活跃</th></tr>
  </thead>
  <tbody>
    <tr v-for="m in members" :key="m.name">
      <th scope="row" data-label="成员">
        <span class="who">
          <UiAvatar :src="m.photo" :name="m.name" size="sm" />
          <span>{{ m.name }}</span>
        </span>
      </th>
      <td data-label="角色">{{ m.role }}</td>
      <td data-label="最近活跃">{{ m.seen }}</td>
    </tr>
  </tbody>
</table>
```

```css
/* 头像与名字同一格：头像不参与文字基线，用 flex 居中 */
.who {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `src` | `string` | `""` | 图片地址。不传就显示首字或人形图标 |
| `name` | `string` | `""` | 名字。用作首字回退与可访问名称 |
| `alt` | `string` | 取 `name` | 图片的替代文字。**传 `""` 表示这是装饰图** |
| `srcset` | `string` | `""` | 高清屏图源 |
| `sizes` | `string` | `""` | 配合 `srcset` 的尺寸描述 |
| `size` | `"xs" \| "sm" \| "md" \| "lg"` | `"md"` | 24 / 32 / 40 / 48 |
| `shape` | `"circle" \| "square"` | `"circle"` | 圆形 / 方形圆角 |
| `loading` | `"lazy" \| "eager"` | `"lazy"` | 图片加载方式 |
| `interactive` | `boolean` | `false` | 可点击外观（悬停与焦点反馈）。只改样式，不含行为 |

## ④ 事件与插槽

| 事件 | 载荷 | 何时触发 |
|---|---|---|
| `error` | — | 图片加载失败。组件已自动回退到首字，这个事件只用于埋点 |

**没有插槽。** 内容由 `src` / `name` 决定。要放别的东西（状态点、徽章、
自定义图标），在外层包一个 `<span class="avatar">` 并用 CSS 定位 ——
不要指望组件给你开洞。

## ⑤ 边界

- **不含菜单、不含点击行为。** `interactive` 只改外观。要菜单用
  `UiPopover` 包，见 ② 段。**不要提「给 Avatar 加 items 属性」** ——
  那等于把 Popover 的方向键、`aria-haspopup`、焦点管理重写一遍。
- **不做头像组。** 一叠头像加「+3」是社交产品的需求（点赞列表、群成员），
  后台系统里几乎不出现。真需要时用 flex 排一行 `UiAvatar`，溢出标记自己写。
- **不做 `color` / `bordered` / `object-fit` / `lazy` 配置。**
  底色与边框是固定外观（改不了就不用纠结）；图片一律 `cover` 裁切；
  懒加载默认开，要首屏加载传 `loading="eager"`。
- **不做加载中的占位动画。** 图片加载期间显示底色块，与最终结果足够接近；
  再加骨架屏会让头像位在慢网下反复跳。
- **`xs` 是最小热区。** 24px 刚好卡在可点区域的下限，没有余量。
  做菜单触发器时给外层加内边距撑到 32。
- **首字只取一个字符。** 「张三」→「张」，不是「张三」。英文取首字母并大写。
  两个字以上的缩写（「ZS」）不做 —— 中英混排时规则会变得很难解释。

## ⑥ 交互与键盘

- **默认不可交互。** 不传 `interactive` 时没有 hover、没有焦点、不在 Tab
  顺序里。
- **`interactive` 时**：悬停边框加深。**焦点环不在头像上** —— 焦点落在外层
  触发容器，所以环要写在它上面（② 段给了可复制的样式）。
- **做菜单触发器时**，Enter / Space / ↓ 都能打开菜单、方向键在菜单项间移动、
  Esc 关闭并把焦点还给头像 —— 这些全由 `UiPopover` 负责，头像不需要额外处理。
- **读屏**：
  - 有图 → 念 `alt`（没传 `alt` 时用 `name`）
  - 无图有名字 → 外层 `role="img"` + `aria-label="张三"`，首字文字被隐藏，
    不会念成「张」
  - 无图无名字 → 纯装饰，读屏跳过
- **`alt=""`** 表示「旁边已有文字说明，跳过这张图」，读屏不会念它。
