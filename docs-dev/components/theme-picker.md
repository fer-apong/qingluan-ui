# UiThemePicker 主题色选择

图标按钮 + 下拉菜单，从预置主题里挑一套主色，全站生效，偏好存 `localStorage`。

## ① 外观

工具条上的调色板图标按钮。点开是一个菜单：第一项「默认」（项目自己生成的
主色），下面是预置主题，每项由色块 + 色名 + 一句意象短句组成，当前项打勾。

演示就是那个按钮本身，点它展开菜单。

<!-- demo: theme-picker -->

```vue
<UiThemePicker />
```

它写的是 `<html data-brand>`，与深浅色那条轴互不干扰。选中预置后
整站变量一起换，首帧不会闪 —— 属性在 `<head>` 的内联脚本里就写好了。

预置清单只有 `src/theme/presets.json` 一份，改完跑 `npm run build:theme-presets`。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiThemePicker } from "ui-standards";
</script>

<template>
  <UiThemePicker />
</template>
```

**防首屏闪色**：把初始化脚本内联进 `index.html` 的 `<head>`，与深浅色的脚本并列：

```html
<script>
  // THEME_BRAND_INIT_SCRIPT 的内容；也可直接从包里导入这个常量再注入
  (function(){try{var id=localStorage.getItem("ui-theme-brand");var all=["mei-luo-fen","yan-zhi-hong","jiao-hong","huo-xing-cheng","feng-ye-cheng","cui-wei","chun-ye-lv","xing-hui-lv","bi-qing","shi-che-ju-lan","sa-lan","jing-shi-zi","huang-jia-zi"];var d=document.documentElement;if(!id||all.indexOf(id)<0){d.removeAttribute("data-brand");}else{d.setAttribute("data-brand",id);}}catch(e){}})();
</script>
```

**样式**：预置色的变量块在 `styles/theme-presets.generated.css`，随 `import "ui-standards/styles"` 一起加载，不需要额外引入。

**只留几套**：预置清单来自 `src/theme/presets.json`。使用方要精简，传自己的数组即可 ——
`name` 是菜单里显示的名字，`primary` 是 500 档色值，`id` 是写进 `data-brand` 的标识，
`line` 是菜单副行那句话（可选，不传就只显示色名）：

```vue
<script setup lang="ts">
import { UiThemePicker, type ThemePreset } from "ui-standards";

const presets: ThemePreset[] = [
  { id: "brand", name: "品牌色", line: "品牌的那一抹", primary: "#41B5C2" },
  { id: "accent", name: "强调色", line: "只用在关键处", primary: "#D4042D" },
];
</script>

<template>
  <UiThemePicker :presets="presets" />
</template>
```

⚠️ 传自定义 `presets` 时，对应的 `[data-brand="…"]` CSS 变量块也要一起生成；
本包只预生成了 `presets.json` 里那十三套。要换成自己的，改 `presets.json` 后跑
`npm run build:theme-presets`（或在自己的构建里按同样的选择器输出变量）。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `presets` | `ThemePreset[]` | 包内 13 套 | 可选预置。`{ id, name, primary, line? }`。默认槽不在这里，它恒排第一 |
| `storageKey` | `string` | `"ui-theme-brand"` | localStorage 键名，同域多站时用来隔离 |

## ④ 事件与插槽

| 名称 | 参数 | 触发时机 |
|---|---|---|
| `change` | `ThemePreset` | 用户选中某一套预置后 |

无插槽。触发器图标与菜单结构固定 —— 这是「一个能力」而不是「一个容器」，
要自定义请直接用 `useThemePreset()` 搭。

```ts
import { useThemePreset } from "ui-standards";
const { current, preset, presets, setPreset } = useThemePreset();
```

## ⑤ 边界

- **实心面上的文字色由预置数据决定，不按对比度自动翻转。** `presets.json`
  顶层声明 `"onPrimary": "light"`，所以每套预置的实心底都是**标准色本身**
  （500 档），上面**固定压白字**。自动判定会在白字不足 3:1 时翻成深字，
  那会让「选的颜色」和「看到的字色」对不上。
- **由此白字对比度可能低于 4.5:1。** 实测枫叶橙 1.95:1、春夜绿 2.40:1、
  碧青 2.44:1、梅洛粉 2.93:1。这是设计取舍：品牌色原样出现，文字靠
  字号与留白辨认。`check:contrast` 把这一对识别为「声明成对」单独统计，
  不判失败；白字压到非品牌底上仍照常失败。
- **深色模式下实心底也不提亮。** 深品牌色（洒蓝 `#182876`、星灰绿 `#003D37`、
  皇家紫 `#722169`、晶石紫 `#690DAD`）压在深色卡片上亮度差只有 1.04–1.47:1，
  靠 `--solid-ring`（内嵌 1px 半透明白边）分出轮廓，而不是换成掺白的浅调。
- **不处理首屏闪色。** 组件在 `onMounted` 才接管，第一帧已经画过默认色。
  必须靠上面那段 `<head>` 内联脚本。
- **只换预置，不做任意取色。** 输入 HEX、拾色器、试色这些属于「颜色」页的
  运行时路径；两者互斥，选中预置会清掉自定义试色。
- **「默认」是独立的一项，不是预置里的一员。** 它是项目自己用生成器生成的
  那个主色：没选过时不写 `data-brand`，色值来自 `theme.config.json`；
  菜单第一项就是它，色块取自 `--color-primary-default`（生成器写出，
  `[data-brand]` 块不覆盖这个变量）。所以切到任何预置后，默认槽仍显示
  项目自己的色；切回它就是移除属性。
- **预置不含「默认」标记。** 碧青只是一套普通预置，不是默认。使用方换了
  自己的品牌色后，不会出现「只能回到别人的碧青、回不到自己的色」的情况。
- **新增预置要重新生成 CSS。** 只改 `presets.json` 而不跑生成器，菜单里会多出
  一项、点下去没有颜色变化。
- **不读后端偏好。** 只认 localStorage；服务端持久化要自己接。
- **预置色值不做完整校验。** 生成器会拦色阶倒转/塌缩，但明度带与步进比
  只给警告 —— 观感问题需要人复核。

## ⑥ 交互与键盘

- 点击调色板按钮展开菜单；再点一次、点外部、按 `Esc` 关闭。
- `↑` `↓` 在菜单项之间移动，`Home` / `End` 跳首尾，`Enter` / `Space` 选中。
- 菜单项是 `role="menuitemradio"` + `aria-checked` —— 这是「单选状态」，不是「执行动作」。
- 选中后焦点回到触发器，菜单关闭。
- 写的是 `<html data-brand="<id>">`；样式表按 `:root[data-brand]` 覆盖颜色变量。
- 浏览器 `localStorage["ui-theme-brand"]` 记住选择，刷新与切页都保留。
- 另一个标签页换了主题，本页通过 `storage` 事件跟着换。
- 与深浅色是两条独立的轴，可以同时使用。
