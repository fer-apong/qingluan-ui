# UiField 字段容器

给**自绘表单控件**用的外壳：它把标签行、帮助文字、错误提示以及它们与控件的
无障碍连线一次接好。它自己不渲染任何控件，也没有自己的外观。

## ① 外观

它没有自己的外观。只做三件事：排一行标签、排一行帮助或错误文字、
把 label 的 `for` 与控件的 `id` 接上。

演示里的输入框是裸 `<input class="input">`，标签、必填标记、帮助文字
全部由 `UiField` 提供 —— 这就是它的全部视觉产出。

<!-- demo: field-structure -->

```vue
<UiField label="联系人姓名" required hint="填写真实姓名，用于合同">
  <template #default="{ id, describedBy, invalid }">
    <input
      :id="id"
      v-model="name"
      class="input"
      :aria-describedby="describedBy"
      :aria-invalid="invalid"
    >
  </template>
</UiField>
```

插槽给的三个值必须接上：`id` 管标签关联，`describedBy` 让读屏念出
帮助与错误文字，`invalid` 在错误时标红。漏掉任何一个都不会报错，
只会让键盘与读屏用户拿不到信息。


两行文字的位置与间距就是它的全部视觉产出。按钮、边框、圆角都不属于它 ——
那些来自你放进去的控件。

## ② 基础用法

### 用现成组件时不需要它

`UiInput`、`UiSelect`、`UiTextarea`、`UiStepper`、`UiSwitch`、`UiCheckboxGroup`
等组件**自己的属性里就有** `label` / `hint` / `error`。页面里直接写它们，
`UiField` 不会出现在你的代码里：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiInput } from "ui-standards";

const phone = ref("");
</script>

<template>
  <UiInput v-model="phone" label="手机号" required hint="用于接收订单通知" />
</template>
```

一个二十个字段的表单页，也是一行 `UiField` 都不需要写。

### 它给自绘控件用

当你自己写一个控件（区间滑块、级联、复合选择器），又想让它和现成组件拥有
同样的标签、提示与读屏行为时，用 `UiField` 在**你的组件内部**包一层。
插槽给四个值，作用是把控件的 id 和那几条无障碍属性接上：

| 插槽参数 | 绑到 | 说明 |
|---|---|---|
| `id` | 控件的 `id` | 容器生成的唯一值。标签的 `for` 已指向它，绑上后点标签就聚焦控件 |
| `labelId` | 控件的 `aria-labelledby` | 标签元素的 id。用于**不能被 `<label for>` 关联**的控件（见下） |
| `describedBy` | `aria-describedby` | 指向错误与帮助文字。两者都没有时是 `undefined` |
| `invalid` | `aria-invalid` | 有 `error` 时是 `true`，否则 `undefined` |
| `disabled` | 控件的 `disabled` | 与容器收到的一致 |

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiField } from "ui-standards";

const volume = ref(50);
const error = ref("");
</script>

<template>
  <UiField label="音量" hint="0 到 100" :error="error">
    <template #default="{ id, describedBy, invalid, disabled }">
      <input
        :id="id"
        v-model.number="volume"
        type="range"
        min="0"
        max="100"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        :disabled="disabled"
      >
    </template>
  </UiField>
</template>
```

### 控件不是原生表单元素时

`<label for>` 只认原生可标注元素：`input`、`select`、`textarea`、`button`。
控件是 `<div role="slider">`、`<div role="listbox">` 这类时，`for` 不产生关联 ——
这时改用 `labelId`：

```vue
<UiField label="音量" hint="0 到 100">
  <template #default="{ labelId, describedBy }">
    <div
      role="slider"
      tabindex="0"
      aria-valuenow="50"
      :aria-labelledby="labelId"
      :aria-describedby="describedBy"
    >…</div>
  </template>
</UiField>
```

### 一组控件

复选组、单选组没有「那一个」控件可以 `for`。用 `as="group"`，标签会渲染成
`<span id>` 而不是 `<label>`，容器用 `aria-labelledby` 指向它：

```vue
<UiField as="group" label="配送时段" required :error="error">
  <template #default="{ labelId, describedBy }">
    <div role="group" :aria-labelledby="labelId" :aria-describedby="describedBy">
      <label v-for="t in times" :key="t.value">
        <input type="radio" :name="'slot'" :value="t.value" v-model="picked">
        {{ t.label }}
      </label>
    </div>
  </template>
</UiField>
```

`UiCheckboxGroup` / `UiRadioGroup` / `UiCardSelect` / `UiFilterChips` 内部就是
这样用的，所以它们各自带 `required` / `optional`。

### 参数名可以改

插槽参数是作用域解构，写什么名字就是什么名字：

```vue
<template #default="{ id: fieldId, describedBy: helpIds }">
  <input :id="fieldId" :aria-describedby="helpIds">
</template>
```

改的只是模板里的局部变量名，组件产出的 id 与属性值不变。用不到的可以不取。

### 横排形态：容器加 `fields--h`

标签与控件同行（label 左、控件右）是后台高密度表单的常用排法。它**不做在
UiField 的属性上**，而是容器级预设：给表单容器加 `fields--h` 类，容器里所有
带标签的字段——现成组件与 `UiField` 自绘都算——统一变两列：

- 标签列宽走 `--field-label-w` 令牌（默认 96px，约 6 个汉字；在表单容器上
  覆盖该变量即可整组调整）；
- 标签**右对齐**、超宽**自动换行**——对齐由列格线保证，换行不会破坏同组
  其它字段的控件对齐。写作纪律：标签 ≤ 6 字，更长的说明放到 `hint`；
- `hint` / `error` 落在控件列下方左对齐；
- 标签以**控件带的中心垂直居中**：多字标签换行时向上下对称展开
  （顶约高出一行），不会被 hint / error 拖低；
- **≥ 768 生效**，窄屏自动退回竖排；开关这类自带标签的控件不进标签列，
  按自然流排布。

<!-- demo: field-h-wrap -->

```vue
<div class="fields--h">
  <UiField label="内容审核通过后的定时发布时间" hint="标签超过列宽自动换行">
    <template #default="{ id, describedBy }">
      <input :id="id" class="input" :aria-describedby="describedBy">
    </template>
  </UiField>
</div>
```

同一行放两个字段、其中一个标签多字时：两个字段**各自贴齐自己的标签列**，
标签一律顶对齐——多字标签换行只长自己字段的高，不挪动旁边的字段：

<!-- demo: field-h-two -->

```vue
<div class="fields--h">
  <div class="row">
    <div class="col">
      <UiField label="定时发布" hint="留空则立即发布">
        <template #default="{ id, describedBy }">
          <input :id="id" class="input" :aria-describedby="describedBy">
        </template>
      </UiField>
    </div>
    <div class="col">
      <UiField label="内容审核通过后的发布时间">
        <template #default="{ id, describedBy }">
          <input :id="id" class="input" :aria-describedby="describedBy">
        </template>
      </UiField>
    </div>
  </div>
</div>
```

开关与输入框同行的实际排布，见区块栏目「表单页」的发布设置——
开关自带标签，不占标签列，与横排字段混排时按自然流对齐。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `label` | `string` | `""` | 标签文字。不传且没有 `label` 插槽时，整行不渲染 |
| `hint` | `string` | `""` | 帮助文字，显示在控件下方 |
| `error` | `string` | `""` | 错误文字。有值时取代帮助文字，并让 `invalid` 变成 `true` |
| `required` | `boolean` | `false` | 标签后出现星号 |
| `optional` | `boolean` | `false` | 标签后出现「选填」 |
| `disabled` | `boolean` | `false` | 通过插槽的 `disabled` 传给控件 |
| `as` | `"field" \| "group"` | `"field"` | 关联方式。`field` 用 `<label for>`；`group` 用 `<span id>` + `aria-labelledby` |
| `id` | `string` | 自动生成 | 覆盖自动生成的 id。一般不需要传 |

## ④ 事件与插槽

不发出任何事件 —— 它不处理输入，也不做校验。

| 插槽 | 作用域参数 | 用途 |
|---|---|---|
| 默认 | `id` / `labelId` / `describedBy` / `invalid` / `disabled` | 放控件本身 |
| `label` | 无 | 替换标签内容，用于加图标或补充标记 |

**`aria-describedby` 是做什么的。** 它是一串 id，告诉读屏软件「这个控件还有几段
说明文字」。控件获得焦点时，读屏会把这几段一起念出来 —— 不绑它，用户只听到
「音量，滑块」，听不到「0 到 100」，也听不到错误原因。

容器把错误文字和帮助文字的 id 拼好给你，绑上即可。不需要自己拼，也不需要判断
「有错误时该指向哪个」。

**`aria-invalid` 是做什么的。** 它标记「这个输入当前无效」。值为 `true` 时读屏会
播报错误状态。无错误时容器给的是 `undefined`，所以属性干脆不出现 ——
不会留下多余的 `aria-invalid="false"`。

## ⑤ 边界

- **不做校验。** 传什么 `error` 就显示什么。它不知道手机号该几位，也不知道
  校验该在失焦还是提交时触发 —— 那都由你决定。
- **一对一。** 一个 `UiField` 管一个控件或一组。整页自绘字段就每项包一个。
  它不持有状态、不发事件，所以 `v-for` 里逐项包裹没有额外成本，id 也天然唯一。
- **`required` 不加原生 `required` 属性。** 它只画星号。想要浏览器自带的
  「此字段必填」气泡，得在控件上加 `required` —— 但那样会出现两套提示。
- **错误走 `aria-describedby`，不是 `aria-errormessage`。** 后者是专门的错误通道，
  但浏览器与读屏支持还不齐；代价是错误提示被当作普通描述播报。
- **不处理布局。** 多个字段怎么并排由外层栅格或 flex 决定，它不提供列宽。
  横排形态同样不在它身上——那是容器级预设 `fields--h`（见 ②），仅 ≥ 768
  生效；标签列宽、标签右对齐与换行都由该预设与 `--field-label-w` 令牌决定，
  它没有 `labelWidth` 之类的属性。横排标签的对齐基准是**标准控件带**
  （`--control-h`）：`UiTextarea` 这类高控件的标签趋近顶对齐，是有意行为。
- **不渲染 `<fieldset>` / `<legend>`。** 组模式用的是 `role="group"` +
  `aria-labelledby`，语义等价，但不带 `fieldset` 的默认样式。

## ⑥ 交互与键盘

- **点标签聚焦控件**（`field` 模式下）。标签的 `for` 与插槽的 `id` 成对生成，
  绑上就生效。`group` 模式下标签不是 `<label>`，点它不聚焦任何东西 ——
  组本来就没有单一焦点目标。
- **键盘行为由控件决定。** `UiField` 不拦截按键，也不移动焦点。
- **读屏播报顺序**：标签名 → 控件类型 → 帮助 / 错误文字 → 是否无效。
- **错误出现时不会自动聚焦。** 要把焦点带到出错字段，在提交处理里自己 `focus()`。
