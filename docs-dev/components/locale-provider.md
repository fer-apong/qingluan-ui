# UiLocaleProvider 语言上下文

给子树提供组件内置文案的语言包。业务文案不受影响。

## ① 外观

没有外观。它只把语言包塞进插槽内的组件，让内置文案跟着切换。

演示里点「中文 / English」会换掉分页组件「上一页」「第 N 页」的说法；
你自己传进去的业务文案不变。

<!-- demo: locale-provider -->

```vue
<UiLocaleProvider locale="zh-CN">
  <App />
</UiLocaleProvider>
```

只影响组件内置的那几十条文案（关闭、上一页、请选择…）。业务文案由你传，
组件不会翻译也不会替换。


## ② 基础用法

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

不用 Provider 时也可以全局切换：

```ts
import { setUiLocale } from "ui-standards";
setUiLocale("en");
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `locale` | `"zh-CN" \| "en"` | `"zh-CN"` | 语言名。未知值回退中文并打警告 |

## ④ 事件与插槽

默认插槽：应用内容。无事件。

语言包也可以不经过组件、直接在脚本里用：

| 函数 | 用途 |
|---|---|
| `useUiLocale()` | 组件内取 `{ locale, t, setLocale }` |
| `setUiLocale(name)` | 全局设置（无 Provider 时生效） |
| `registerUiLocale(name, messages)` | 注册自定义语言包 |
| `getUiMessages(name)` | 取某语言的副本 |
| `uiI18n` | Vue 插件形式：`app.use(uiI18n, { locale: "en" })` |

## ⑤ 边界

- **只翻组件内置文案。** 收的是 aria-label、默认标题这类（如「上一页」「选填」
  「正在上传 · 62%」）。字段名、选项名、错误信息由你传入，不进语言包 ——
  否则语言包会变成第二份业务数据。
- **不做日期/数字格式化。** 没有 `Intl` 封装，日期格式、千分位要自己处理。
- **不做路由前缀 / 子路径切换。** 没有 `/en/` 这类机制。
- **只内置中文与英文。** 其他语言用 `registerUiLocale()` 提供，缺的键会回退中文。
- **CSS 里的文字翻不了。** 框架已把「选填」从 `content` 改由组件渲染，
  但你自己写的 `::after { content: "…" }` 仍然不受语言包控制。

## ⑥ 交互与键盘

- 不接管任何交互。
- 语言切换是响应式的：`locale` 一变，子树里所有组件的内置文案立即更新。
