# UiBrandPicker 主色选择

图标按钮 + 下拉菜单，从预置里挑一套主色，写 `<html data-brand>`，偏好存 `localStorage`。

## ① 外观

工具条上一个调色板图标按钮（与旁边的明暗切换同尺寸）。点开是一个 236px
宽的菜单，两类内容：

- **默认** —— 第一项，项目自己生成的主色。色块是「本色 + 斜切留白」的双色块，
  副行「项目自己生成的主色」。
- **预置** —— 每项由色块 + 色名 + 一句意象短句组成，按色相从赤到紫排列。
  套数与配色来自 `src/theme/presets.json`。

当前项右侧打勾，整项用 `aria-checked` 标记。菜单超过视口高度时内部滚动，
不把页面一起带走。

下面就是那个按钮，点它展开菜单：

<!-- demo: brand-picker -->

```vue
<UiBrandPicker />
```

它写的是 `<html data-brand>`，与深浅色那条轴互不干扰。选中预置后整站变量
一起换。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiBrandPicker } from "ui-standards";
</script>

<template>
  <UiBrandPicker />
</template>
```

放在页头工具条里，与 `UiDarkModeToggle` 并列。页面里放一次就够。

### 防首屏闪色

组件在 `onMounted` 才接管，第一帧已经画过默认色。**必须**把初始化脚本内联进
`<head>`，与深浅色的脚本并列：

```html
<script>
  // 内容就是 THEME_BRAND_INIT_SCRIPT，也可直接从包里导入再注入
  (function(){try{var id=localStorage.getItem("ui-theme-brand");var all=["mei-luo-fen","yan-zhi-hong","jiao-hong","huo-xing-cheng","feng-ye-cheng","cui-wei","chun-ye-lv","xing-hui-lv","bi-qing","shi-che-ju-lan","sa-lan","jing-shi-zi","huang-jia-zi"];var d=document.documentElement;if(!id||all.indexOf(id)<0){d.removeAttribute("data-brand");}else{d.setAttribute("data-brand",id);}}catch(e){}})();
</script>
```

清单里的 id 与 `presets.json` 必须一致 —— 自建清单时用
`THEME_BRAND_INIT_SCRIPT` 重新生成这段，不要手抄。

### 只留几套

传自己的 `presets` 数组即可。三个字段必需，`line` 可选：

| 字段 | 用途 |
|---|---|
| `id` | 写进 `data-brand`，只能用小写字母、数字、连字符 |
| `name` | 菜单里显示的名字 |
| `primary` | 色块颜色，取 500 档 |
| `line` | 副行说明，不传就只显示色名与色块 |

```vue
<script setup lang="ts">
import { UiBrandPicker, type ThemePreset } from "ui-standards";

const presets: ThemePreset[] = [
  { id: "brand", name: "品牌色", line: "品牌的那一抹", primary: "#41B5C2" },
  { id: "accent", name: "强调色", line: "只用在关键处", primary: "#D4042D" },
];
</script>

<template>
  <UiBrandPicker :presets="presets" />
</template>
```

⚠️ 传自定义 `presets` 时，对应的 `[data-brand="…"]` 变量块也要一起生成。
本包只预生成了 `presets.json` 里那几套。改 `presets.json` 后跑
`npm run build:theme-presets`，或在自建构建里按同样的选择器输出变量 ——
只改数组不生成 CSS，菜单会多出一项、点下去没有颜色变化。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `presets` | `ThemePreset[]` | 包内 13 套 | 可选预置。默认槽不在其中，它恒排第一 |
| `storageKey` | `string` | `"ui-theme-brand"` | localStorage 键名，同域多站时用来隔离 |
| `show-value` | `boolean` | `false` | 触发器带当前主色名文字。顶栏等纯图标场景保持默认关 |

## ④ 事件与插槽

| 名称 | 参数 | 触发时机 |
|---|---|---|
| `change` | `ThemePreset \| null` | 选中某项后。**切回默认槽时是 `null`**，不是 `undefined` |

无插槽。触发器图标与菜单结构固定 —— 这是一个能力，不是一个容器。

要自己搭菜单，用 `useThemePreset()`。返回的是 `ref` / `computed`，模板里自动
解包，脚本里要写 `.value`：

```ts
import { useThemePreset } from "ui-standards";

const { current, preset, presetName, presets, setPreset } = useThemePreset();

// current.value      "" | "<preset id>"，空串 = 默认槽
// preset.value       ThemePreset | undefined
// presetName.value   展示名；默认槽时是空串
// presets            ThemePreset[]（本身不是 ref）
setPreset("bi-qing");   // 切到预置
setPreset("");          // 回到默认槽
```

## ⑤ 边界

- **只换预置，不做任意取色。** 输入 HEX、拾色器、试色属于「颜色」页的运行时
  路径；两者互斥，选中预置会清掉自定义试色。
- **不处理首屏闪色。** 必须靠 ② 段那段 `<head>` 内联脚本。
- **不读后端偏好。** 只认 `localStorage`；服务端持久化要自己接。
- **「默认」是独立的一项，不是预置里的一员。** 它是项目用生成器写进
  `theme.config.json` 的那个主色：没选过时不写 `data-brand`；切回它就是
  移除属性。所以换了自家品牌色后，不会出现「只能回到别人的碧青」。
- **实心面上的文字色由预置数据决定，不按对比度自动翻转。** `presets.json`
  顶层声明 `"onPrimary": "light"`，每套预置的实心底都是**标准色本身**，
  上面**固定压白字**。自动判定会把白字不足 3:1 的翻成深字，那会让「选的
  颜色」与「看到的字色」对不上。
- **由此白字对比度可能低于 4.5:1。** 枫叶橙 1.95:1、春夜绿 2.40:1、
  碧青 2.44:1、梅洛粉 2.93:1。这是设计取舍：品牌色原样出现，文字靠字号与
  留白辨认。`check:contrast` 把这一对识别为「声明成对」单独统计，不判失败。
- **深色模式下实心底也不提亮。** 深品牌色（洒蓝、星灰绿、皇家紫、晶石紫）
  压在深色卡片上亮度差只有 1.04–1.47:1，靠 `--solid-ring`（内嵌 1px 半透明
  白边）分出轮廓。
- **新增预置要重新生成 CSS。** 只改 `presets.json` 而不跑生成器，菜单里会多出
  一项、点下去没有颜色变化。
- **预置色值不做完整校验。** 生成器会拦色阶倒转/塌缩，但明度带与步进比只给
  警告 —— 观感问题需要人复核。

## ⑥ 交互与键盘

- 点击调色板按钮展开菜单；再点一次、点外部、按 `Esc` 关闭。
- `↑` `↓` 在菜单项之间移动，`Home` / `End` 跳首尾，`Enter` / `Space` 选中。
- 菜单项是 `role="menuitemradio"` + `aria-checked` —— 这是单选状态，不是执行动作。
- 选中后焦点回到触发器，菜单关闭。
- 写的是 `<html data-brand="<id>">`；样式表按 `:root[data-brand]` 覆盖颜色变量。
- `localStorage["ui-theme-brand"]` 记住选择，刷新与切页都保留。
- 另一个标签页换了主题，本页通过 `storage` 事件跟着换。
- 同一页面里有多个选择器时，选一处另一处的高亮同步跟上（`brandchange` 事件）。
- 与深浅色是两条独立的轴，可以同时使用。
