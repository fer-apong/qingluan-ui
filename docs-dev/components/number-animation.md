# UiNumberAnimation 数值动画

一个数从 A 滚到 B。读者感知到「变了多少」，而不是「突然换了一个数」。

## ① 外观

最典型的用法是 KPI 卡：标签在上、大数字在中、补充说明在下。字号与字重
由这张卡决定，组件只负责让数字滚动起来、并且宽度不抖。

<!-- demo-layout: stack -->
<!-- demo: number-animation-kpi -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiNumberAnimation } from "ui-standards";

const round = ref(0);
</script>

<template>
  <div class="kpi">
    <div class="kpi-shell">
      <div class="card card--pad">
        <div class="kpi-card">
          <p class="kpi-card__label">本月销售额</p>
          <p class="kpi-card__value">
            <span class="kpi-card__unit">¥</span>
            <UiNumberAnimation :key="round" :from="0" :to="1248000" label="本月销售额" />
          </p>
          <p class="kpi-card__meta">较上月 +12.4%</p>
        </div>
      </div>
    </div>
    <button type="button" class="btn btn--outline btn--sm" @click="round += 1">
      重新播放
    </button>
  </div>
</template>

<style scoped>
/* 卡片外观用发布类 .card / .card--pad；宽度与竖排写在内层。
   不要在 .card 上改 display —— 那是发布类，改它就是在改组件本身。 */
.kpi { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-3); }
.kpi-shell { width: min(320px, 100%); }
.kpi-card { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.kpi-card__label { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
.kpi-card__value {
  display: flex; align-items: baseline; gap: 2px;
  margin: 0; min-width: 0; font-size: var(--fs-h1); font-weight: var(--fw-bold);
  line-height: 1.1; color: var(--text-heading);
}
.kpi-card__unit { font-size: var(--fs-h4); font-weight: var(--fw-medium); color: var(--text-secondary); }
.kpi-card__meta { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
</style>
```

重新播放靠改 `key` 让组件重新挂载 —— 这比加一个 `autoplay` / `replay`
属性干净：挂载即播放，是同一个规则。

小数用 `precision` 控制，单位放在组件外面：

<!-- demo-layout: stack -->
<!-- demo: number-animation-percent -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiNumberAnimation } from "ui-standards";

const round = ref(0);
</script>

<template>
  <div class="kpi">
    <div class="kpi-shell">
      <div class="card card--pad">
        <div class="kpi-card">
          <p class="kpi-card__label">任务完成率</p>
          <p class="kpi-card__value">
            <UiNumberAnimation :key="round" :from="0" :to="96.4" :precision="1" />
            <span class="kpi-card__unit">%</span>
          </p>
          <div class="kpi-bar" aria-hidden="true"><span :style="{ width: '96.4%' }" /></div>
        </div>
      </div>
    </div>
    <button type="button" class="btn btn--outline btn--sm" @click="round += 1">
      重新播放
    </button>
  </div>
</template>

<style scoped>
.kpi { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-3); }
.kpi-shell { width: min(320px, 100%); }
.kpi-card { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.kpi-card__label { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
.kpi-card__value {
  display: flex; align-items: baseline; gap: 2px;
  margin: 0; min-width: 0; font-size: var(--fs-h1); font-weight: var(--fw-bold);
  line-height: 1.1; color: var(--text-heading);
}
.kpi-card__unit { font-size: var(--fs-h4); font-weight: var(--fw-medium); color: var(--text-secondary); }
.kpi-bar {
  height: 6px; margin-top: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--surface-subtle); overflow: hidden;
}
.kpi-bar span {
  display: block; height: 100%; border-radius: inherit;
  background: var(--action-primary);
  transition: width var(--motion-progress);
}
</style>
```

进度条不跟着数字一起滚：它一帧一帧地追会显得卡。数字滚、条直接到位，
两条时间线各走各的。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiNumberAnimation } from "ui-standards";
</script>

<template>
  <UiNumberAnimation :from="0" :to="12480" />
</template>
```

**不传 `from` 就不播**，直接渲染终值。仪表盘上大多数数字应该是这一种。
三个数字并排才有「同一行指标」的观感，所以这一段占整行宽度：

<!-- demo-layout: stack -->
<!-- demo: number-animation-static -->

```vue
<script setup lang="ts">
import { UiNumberAnimation } from "ui-standards";
</script>

<template>
  <div class="kpi-grid">
    <div class="card card--pad">
      <div class="kpi-card">
        <p class="kpi-card__label">累计用户</p>
        <p class="kpi-card__value"><UiNumberAnimation :to="84213" /></p>
      </div>
    </div>
    <div class="card card--pad">
      <div class="kpi-card">
        <p class="kpi-card__label">待处理工单</p>
        <p class="kpi-card__value"><UiNumberAnimation :to="37" /></p>
      </div>
    </div>
    <div class="card card--pad">
      <div class="kpi-card">
        <p class="kpi-card__label">平均响应</p>
        <p class="kpi-card__value">
          <UiNumberAnimation :to="2.4" :precision="1" /><span class="kpi-card__unit">h</span>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ⚠️ 列宽下限不能用 160px：卡里是**可变的数字**，位数一变就撑破。
   实测「84,213」在 44px 字号下宽 150px，而 160px 列减掉内边距只剩
   148px —— 已经顶满；再多一位就直接溢出到相邻卡片。
   下限收到 200px，并给数值行 min-width: 0，极窄时才能收缩。 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
  gap: var(--space-3);
  max-width: 720px;
}
.kpi-card { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.kpi-card__label { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
.kpi-card__value {
  display: flex; align-items: baseline; gap: 2px;
  margin: 0; min-width: 0; font-size: var(--fs-h1); font-weight: var(--fw-bold); color: var(--text-heading);
}
.kpi-card__unit { font-size: var(--fs-h4); color: var(--text-secondary); }
</style>
```

三个数字都不动，但都带千分位。要「首屏揭示」的只有你传了 `from` 的那几个。

**卡片宽度由数字位数决定，不能写死。** 上面那条 `minmax()` 的下限是
200px，不是随手取的：`84,213` 在 44px 字号下宽约 150px，加上卡片内边距
约 34px 就到 184px；下限给 160px 时这一档已经顶满，再多一位（`1,248,000`）
就直接溢到相邻卡片上。位数会变的数字，容器必须能跟着长。

### 金额与自定义格式

币种、小数位、单位都是业务事实，不是组件属性。用 `formatter` 接管：

<!-- demo-layout: stack -->
<!-- demo: number-animation-currency -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiNumberAnimation } from "ui-standards";

const round = ref(0);

/* Intl 实例建在组件外：formatter 每帧都会调用，
   在里面 new Intl.NumberFormat 比插值本身还贵。 */
const cny = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
});
const formatCny = (value: number) => cny.format(value);
</script>

<template>
  <div class="kpi">
    <div class="kpi-shell">
      <div class="card card--pad">
        <div class="kpi-card">
          <p class="kpi-card__label">客单价</p>
          <p class="kpi-card__value">
            <UiNumberAnimation :key="round" :from="0" :to="386.5" :formatter="formatCny" />
          </p>
          <p class="kpi-card__meta">formatter 拿到的永远是数字，格式完全由你决定</p>
        </div>
      </div>
    </div>
    <button type="button" class="btn btn--outline btn--sm" @click="round += 1">
      重新播放
    </button>
  </div>
</template>

<style scoped>
.kpi { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-3); }
.kpi-shell { width: min(320px, 100%); }
.kpi-card { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.kpi-card__label { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
.kpi-card__value {
  display: flex; align-items: baseline; gap: 2px;
  margin: 0; min-width: 0; font-size: var(--fs-h1); font-weight: var(--fw-bold);
  line-height: 1.1; color: var(--text-heading);
}
.kpi-card__meta { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
</style>
```

`formatter` 一旦给了，`precision` / `separator` / `locale` 全部忽略。

### 目标值在动画中变化

接口推送新数据时，数字从**当前显示值**接到新目标，不回到起点：

<!-- demo-layout: stack -->
<!-- demo: number-animation-change -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiNumberAnimation } from "ui-standards";

const online = ref(1200);

function bump(delta: number): void {
  online.value = Math.max(0, online.value + delta);
}
</script>

<template>
  <div class="kpi">
    <div class="kpi-shell">
      <div class="card card--pad">
        <div class="kpi-card">
          <p class="kpi-card__label">在线人数</p>
          <p class="kpi-card__value">
            <UiNumberAnimation :to="online" :from="1200" :duration="600" />
          </p>
          <p class="kpi-card__meta">目标值变了：动画中从当前值接到新目标，不回到起点</p>
        </div>
      </div>
    </div>
    <div class="kpi-actions">
      <button type="button" class="btn btn--outline btn--sm" @click="bump(180)">涨到更高</button>
      <button type="button" class="btn btn--outline btn--sm" @click="bump(-260)">降到更低</button>
    </div>
  </div>
</template>

<style scoped>
.kpi { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-3); }
.kpi-shell { width: min(320px, 100%); }
.kpi-card { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.kpi-card__label { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
.kpi-card__value {
  display: flex; align-items: baseline; gap: 2px;
  margin: 0; min-width: 0; font-size: var(--fs-h1); font-weight: var(--fw-bold);
  line-height: 1.1; color: var(--text-heading);
}
.kpi-card__meta { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
.kpi-actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
</style>
```

动画**已经播完**之后再改 `to`，数字直接换掉，不再重播 —— 否则每次轮询
都会重新滚一遍，仪表盘会一直处于动画中。要重播就改 `from`，或者用 `key`
重新挂载。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `to` | `number` | `0` | 目标值 |
| `from` | `number` | — | 起点值。**不传就没有动画**，直接显示 `to` |
| `duration` | `number` | `800` | 动画时长（毫秒）。`0` 表示直接落终值 |
| `precision` | `number` | `0` | 小数位数。给了 `formatter` 时忽略 |
| `separator` | `boolean` | `true` | 千分位。给了 `formatter` 时忽略 |
| `locale` | `string` | 跟随 `UiLocaleProvider` | 数字格式的语言。给了 `formatter` 时忽略 |
| `formatter` | `(value: number) => string` | — | 完全自定义格式化 |
| `label` | `string` | `""` | 仅读屏可听的说明，如「本月销售额」 |

没有 `size` / `tone` / `trend`：字号由页面排版决定；涨跌色是业务语义
—— 成本涨是坏、营收涨是好，组件不知道方向，给了就一定会错。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `finish` | — | 动画播完时触发一次 |

`finish` 在四种情况下**都会**触发：正常播完、`from === to`、`duration: 0`、
以及系统要求减少动效时直接落终值。调用方不需要为「没播」单独判断。

### 方法

| 方法 | 说明 |
|---|---|
| `play()` | 从头再播一次。没有 `from` 时无效 |

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiNumberAnimation } from "ui-standards";

const anim = ref<InstanceType<typeof UiNumberAnimation> | null>(null);
</script>

<template>
  <div class="kpi-actions">
    <UiNumberAnimation ref="anim" :from="0" :to="9820" />
    <button type="button" class="btn btn--outline btn--sm" @click="anim?.play()">重播</button>
  </div>
</template>
```

没有插槽：数字是纯文本，要加单位就包一层。

## ⑤ 边界

- **不做滚动数字 / 翻牌 / 轮盘。** 那需要固定位数与逐位 DOM，是皮肤不是
  能力；要那种效果自己用 CSS 画，组件只提供数字。
- **不读取数据、不轮询，也不认识单位。** 它只知道两个数和一个时长。
- **不内置涨跌色与箭头。** 方向的好坏取决于业务（成本降是好事、营收降是
  坏事），组件无法判断，也不该替你判断。
- **`from > to` 也能播**，从大数滚到小数，不需要额外属性。
- **紧凑记数（1.2万）不适合动画。** 用 `formatter` 做 `notation: "compact"`
  时，数字在 9999 → 1万 附近会跳一下，这是格式本身的跳变，不是组件的
  缺陷；要播就别用紧凑格式。
- **每帧都会调用 `formatter`。** 里面不要新建 `Intl.NumberFormat` 或做
  重活 —— 实例建在组件外，或者干脆用内置的 `precision` + `separator`。
- **只改一个文本节点，不是整棵树。** 但如果在里面塞了很重的插槽内容，
  每次渲染仍会重跑；数字组件里只放数字。
- **不适合放进大表格的每个单元格。** 一屏几十个同时插值会挤掉滚动性能；
  表格里的数字直接用静态文本。
- **SSR 下首帧渲染 `to`**，动画在挂载后才开始改文本。服务端与水合都不会
  看到中间值。
- **没有 `autoplay` / `replay` 属性。** 传 `from` 就是播放；要重播用
  `play()` 或改 `key`。

## ⑥ 交互与键盘

- **完全不可交互。** 没有 `tabindex`，不接收焦点，不响应鼠标与键盘。
- **不加 `aria-live`。** 每帧变化的数字如果逐帧播报，读屏会一直念；
  它在浏览时是可读文本，读到的就是当前值。
- **异步结果要播报，由使用方加。** 如果这个数字是接口返回的、且「播报
  结果」对用户重要，在**外层容器**加 `role="status"` 或 `aria-live="polite"`，
  组件不替业务决定这件事。
- **`label` 是追加而不是覆盖。** 它渲染成一段仅读屏可见的前缀；数字本身
  仍然可读。
- **系统开了「减少动态效果」时直接落终值**，`finish` 照常触发。
- 页面切到后台时浏览器暂停 `requestAnimationFrame`，切回来时按真实经过
  时间结算 —— 通常是直接落终值，不补帧。
