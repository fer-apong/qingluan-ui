# UiLocaleProvider 语言包作用域

在自己的子树里提供组件内置文案的语言。业务文案不受影响。

## ① 外观

没有外观。它不渲染任何元素，只把语言包交给插槽内的后代组件。

下面这个演示里，切换语言会改变两处**看得见的**内置文案：字段标签后的
「选填」、上传区里的「把文件拖到这里，或 / 点击选择」。你自己传的
`label`、`placeholder` 不会被翻译。

<!-- demo: locale-provider -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiLocaleProvider, UiField, UiInput, UiUpload } from "ui-standards";

const locale = ref<"zh-CN" | "en">("zh-CN");
</script>

<template>
  <div>
    <button class="btn btn--sm" type="button" @click="locale = 'zh-CN'">中文</button>
    <button class="btn btn--sm" type="button" @click="locale = 'en'">English</button>

    <UiLocaleProvider :locale="locale">
      <!-- 这两处内置文案会跟着变：「选填」「把文件拖到这里 / 点击选择」 -->
      <UiField label="联系人" optional>
        <UiInput model-value="" placeholder="输入姓名" />
      </UiField>
      <UiUpload label="附件" />
    </UiLocaleProvider>
  </div>
</template>
```

只影响组件内置的 50 条文案。业务文案由你传，组件不翻译也不替换。

## ② 基础用法

在应用根挂一次，把 `locale` 绑定到一个 ref，切换它就是切换语言：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiLocaleProvider } from "ui-standards";

const locale = ref<"zh-CN" | "en">("zh-CN");
</script>

<template>
  <UiLocaleProvider :locale="locale">
    <App />
  </UiLocaleProvider>
</template>
```

`UiLocaleName` 的类型是 `"zh-CN" | "en"`。用 `registerUiLocale()` 注册过其他
语言后，`locale` 属性的类型不会自动扩展 —— 那里传字符串需要断言，或者改用
`useUiLocale().setLocale()`。

### 自己的组件也要说多语言：用 `t()`

内置组件说的 50 条文案，你的组件也能读同一套。`useUiLocale()` 拿到的 `t()`
读的就是 Provider 提供的上下文（没有 Provider 时读全局语言），所以**语言一
切换，你的组件跟着变**，不需要自己接 props。

下面这个演示里没有任何内置组件，三处文字全部来自 `t()`：

<!-- demo: locale-provider-t-fn -->

```vue
<script setup lang="ts">
import { useUiLocale } from "ui-standards";

/* 在 setup 里取一次。返回的是响应式的：语言变了它会重新求值 */
const { t } = useUiLocale();
</script>

<template>
  <div class="my-pager">
    <!-- 无占位符 -->
    <button class="btn btn--outline btn--sm" type="button">{{ t("pagination.prev") }}</button>

    <!-- 带占位符：第二参数按名字填 {page} -->
    <span>{{ t("pagination.page", { page: 3 }) }}</span>

    <button class="btn btn--outline btn--sm" type="button">{{ t("pagination.next") }}</button>
  </div>
</template>
```

三条要记住的：

- **`t()` 的键只能是内置的 50 条。** 参数类型是 `UiMessageKey`（那 50 个键的
  联合类型），传别的键会直接报类型错。想翻自己的业务文案，用独立的 i18n 库
  （如 vue-i18n），本模块不接管。
- **占位符写成 `{name}`**，第二个参数的键名对应。没传的参数会原样留在大括号里，
  不会被替换成 `undefined`。
- **在 `setup` 里调一次就够。** `t` 本身是普通函数，但读的 `messages` 是
  `computed`，所以在模板或 `computed` 里调用会随语言切换重新求值；
  存进普通变量就不再更新。

`useUiLocale()` 还返回 `locale`（当前语言名的 ref）与 `setLocale()`（切换语言）。
有 Provider 时 `setLocale` 只改本子树，没有时改全局。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `locale` | `"zh-CN" \| "en"` | `"zh-CN"` | 语言名。未知值回退 `zh-CN`，并在开发期打一条警告 |

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| 默认 | 应用内容。语言包作用于它的整棵子树 |

无事件。切语言是「改 `locale` 的值」，不是回调。

## ⑤ 边界

- **不是 i18n 方案，只是它的组件入口。** 它做一件事：把语言包放进
  `provide`。注册语言、取文案、回退规则都在模块里，见
  [语言包](../i18n.html)。
- **不自己注册语言。** 只认已注册的（内置 `zh-CN` / `en`）。加语言用
  `registerUiLocale()`，见参考页 04 节。
- **不侦测浏览器语言。** 默认恒为 `zh-CN`；要跟随得自己读
  `navigator.language` 再传进 `locale`。
- **嵌套是覆盖，不是并存。** 内层 Provider 完全覆盖外层，没有「这段英文、
  那段中文」在同一层并存。
- **只管组件内置文案。** 字段名、选项名、错误信息由你传入，不进语言包。
- **不翻 CSS 里的文字。** 你自己写的 `::after { content: "…" }` 不受控。

## ⑥ 交互与键盘

- 不接管任何交互，也不渲染焦点元素。
- 语言切换是响应式的：`locale` 一变，子树里所有组件的内置文案立即更新，
  不需要刷新。
- `aria-label` 这类只在读屏里出现的文案也会跟着换 —— 视觉上看不出变化是
  正常的，它本来就不是给眼睛看的。
