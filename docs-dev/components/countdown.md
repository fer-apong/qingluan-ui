# UiCountdown 倒计时

离某个时刻还剩多久。输入是一个**绝对时间点**，不是时长。

## ① 外观

默认显示 `HH:MM:SS`，剩余超过一天时自动在前面加上「N 天」。字号、字重、
颜色全部继承外层 —— 组件不管大小，只管算得准。

<!-- demo-layout: stack -->
<!-- demo: countdown-payment -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCountdown } from "ui-standards";

const payTarget = ref(Date.now() + 2 * 3600_000 + 9 * 60_000 + 30_000);
const payFinished = ref(false);

function restart(): void {
  payFinished.value = false;
  /* 改 target 就是重置：组件不需要 reset()。 */
  payTarget.value = Date.now() + 2 * 3600_000 + 9 * 60_000 + 30_000;
}
</script>

<template>
  <div class="exam-shell">
    <div class="card card--pad">
      <div class="exam-card">
        <p class="exam-card__title">订单 20261113-0042</p>
        <p class="exam-card__line">
          剩余支付时间
          <UiCountdown
            :target="payTarget"
            label="订单剩余支付时间"
            @finish="payFinished = true"
          />
        </p>
        <p v-if="!payFinished" class="exam-card__hint">
          请在倒计时结束前完成支付，超时订单将自动关闭
        </p>
        <p v-else class="exam-card__done">
          <span class="tag tag--error">已超时</span>
          <button type="button" class="btn btn--outline btn--sm" @click="restart">
            重新下单
          </button>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 卡片外观用发布类 .card / .card--pad；这里只补宽度与竖排。
   不要在 .card 上改 display —— 那是发布类，改它就是在改组件本身。 */
.exam-shell { width: min(420px, 100%); }
.exam-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}
.exam-card__title { margin: 0; font-size: var(--fs-ui); color: var(--text-secondary); }
.exam-card__line {
  display: flex; flex-wrap: wrap; align-items: baseline;
  gap: var(--space-2); margin: 0;
  font-size: var(--fs-ui); color: var(--text-body);
}
.exam-card__hint { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
.exam-card__done { display: flex; align-items: center; gap: var(--space-2); margin: 0; }
</style>
```

剩余超过 24 小时时自动带上天数 —— 不需要传任何属性：

<!-- demo-layout: stack -->
<!-- demo: countdown-event -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCountdown } from "ui-standards";

const eventTarget = ref(Date.now() + 2 * 86400_000 + 6 * 3600_000 + 41 * 60_000 + 12_000);

function restart(): void {
  eventTarget.value = Date.now() + 2 * 86400_000 + 6 * 3600_000 + 41 * 60_000 + 12_000;
}
</script>

<template>
  <div class="exam-shell">
    <div class="card card--pad">
      <div class="exam-card">
        <p class="exam-card__title">双十二 · 年终回馈</p>
        <p class="exam-card__line">距开始还有 <UiCountdown :target="eventTarget" /></p>
        <p class="exam-card__hint">两天多以后开始 —— 有天数时才显示「天」，格式是自动的</p>
        <button type="button" class="btn btn--outline btn--sm" @click="restart">重新开始</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.exam-shell { width: min(420px, 100%); }
.exam-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}
.exam-card__title { margin: 0; font-size: var(--fs-ui); color: var(--text-secondary); }
.exam-card__line {
  display: flex; flex-wrap: wrap; align-items: baseline;
  gap: var(--space-2); margin: 0;
  font-size: var(--fs-ui); color: var(--text-body);
}
.exam-card__hint { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
</style>
```

要「永远显示天数」（哪怕 0 天），传 `format="dhms"`：显示形如
`0 天 02:03:04`。

## ② 基础用法

最小可用形态：给一个截止时间，其余什么都不用管。

```vue
<script setup lang="ts">
import { UiCountdown } from "ui-standards";

const deadline = Date.now() + 30 * 60_000;
</script>

<template>
  <UiCountdown :target="deadline" />
</template>
```

`target` 接受时间戳（毫秒）或 `Date` 对象。**改 `target` 就是重置** ——
组件没有 `reset()` 方法，也不需要。

### 验证码重发

冷却时间从「点了发送」的那一刻开始算，所以每次点击都要重算一个新的目标。
下面演示里是 30 秒，真实业务一般 60 秒 —— 只是数值不同，写法一样：

<!-- demo-layout: stack -->
<!-- demo: countdown-resend -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCountdown } from "ui-standards";

const sendTarget = ref(Date.now() + 30_000);
const ready = ref(false);

function send(): void {
  if (!ready.value) return;
  ready.value = false;
  sendTarget.value = Date.now() + 30_000;
}
</script>

<template>
  <div class="sms-row">
    <span class="sms-row__label">短信验证码</span>
    <button type="button" class="btn btn--outline btn--sm" :disabled="!ready" @click="send">
      <span v-if="ready">重新发送</span>
      <span v-else>
        重新发送（<UiCountdown :target="sendTarget" @finish="ready = true" />）
      </span>
    </button>
  </div>
</template>

<style scoped>
.sms-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
.sms-row__label { font-size: var(--fs-ui); color: var(--text-body); }
</style>
```

倒计时结束的那一刻按钮就恢复可点：`finish` 事件是同步的，不需要额外的
定时器。

**文字要包在一个元素里。** 按钮是 flex 容器，`gap` 按子元素个数分配 ——
「重新发送」与倒计时各占一个子项时，括号里会多出两个空格。

### 对齐服务器时间

客户端时钟可能被用户改过。接口返回截止时间的同时返回一个服务器时间戳，
用两者的差值算出偏移，再传 `now`：

```vue
<script setup lang="ts">
import { computed } from "vue";
import { UiCountdown } from "ui-standards";

const props = defineProps<{ expireAt: number; serverNow: number }>();

/* 挂载那一刻量一次偏移就够了：两台机器之间的时钟漂移以毫秒计，
   不值得每帧重新对表。 */
const offset = props.serverNow - Date.now();
const now = () => Date.now() + offset;
const target = computed(() => props.expireAt);
</script>

<template>
  <UiCountdown :target="target" :now="now" label="订单剩余支付时间" />
</template>
```

**`now` 只影响显示，不改变「是否过期」的判定权。** 到期这件事最终必须由
服务端确认 —— 客户端能改时钟，也能改 DOM。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `target` | `number \| Date` | — | 截止时间。时间戳（毫秒）或 `Date` |
| `format` | `"auto" \| "dhms"` | `"auto"` | `auto` 有天才显示天数；`dhms` 永远显示 |
| `now` | `() => number` | `Date.now` | 取当前时间的方式。用于对齐服务器时钟与测试 |
| `announce` | `boolean` | `true` | 走到 0 时是否给读屏播报一次 |
| `label` | `string` | `""` | 仅读屏可听的说明，如「订单剩余支付时间」 |

没有 `size` / `tone` / `precision`：字号与颜色继承外层，精度固定到秒。
毫秒级是秒表的活，不是倒计时的活。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `finish` | — | 剩余时间走到 0 时触发一次 |

`finish` 每次「走到 0」只触发一次。改 `target` 到另一个未来时间会重新
武装；改到一个已经过去的时间会立刻再触发一次。

### 默认插槽

插槽拿到已经拆好的时分秒，数字怎么排、要不要单位、要不要方块，全由使用方
决定：

<!-- demo-layout: stack -->
<!-- demo: countdown-slot -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCountdown } from "ui-standards";

const target = ref(Date.now() + 3600_000 + 23 * 60_000 + 45_000);
const pad = (n: number) => String(n).padStart(2, "0");

function restart(): void {
  target.value = Date.now() + 3600_000 + 23 * 60_000 + 45_000;
}
</script>

<template>
  <div class="exam-shell">
    <div class="card card--pad">
      <div class="exam-card">
        <p class="exam-card__title">限时秒杀</p>
        <UiCountdown :target="target" label="限时秒杀剩余时间">
          <template #default="{ hours, minutes, seconds, finished }">
            <span v-if="finished" class="seckill-over">已结束</span>
            <span v-else class="seckill-clock">
              <span class="seckill-clock__dial">
                <span class="seckill-clock__num">{{ pad(hours) }}</span>
                <small>时</small>
              </span>
              <span class="seckill-clock__sep" aria-hidden="true">:</span>
              <span class="seckill-clock__dial">
                <span class="seckill-clock__num">{{ pad(minutes) }}</span>
                <small>分</small>
              </span>
              <span class="seckill-clock__sep" aria-hidden="true">:</span>
              <span class="seckill-clock__dial">
                <span class="seckill-clock__num">{{ pad(seconds) }}</span>
                <small>秒</small>
              </span>
            </span>
          </template>
        </UiCountdown>
        <p class="exam-card__hint">数字用插槽自己排版，间隔符与单位由使用方决定</p>
        <button type="button" class="btn btn--outline btn--sm" @click="restart">重新开始</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.exam-shell { width: min(420px, 100%); }
.exam-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}
.exam-card__title { margin: 0; font-size: var(--fs-ui); color: var(--text-secondary); }
.exam-card__hint { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); }
/* 时钟：数字一行、单位一行，冒号只参与数字那一行。
   ⚠️ 冒号必须与**数字**对齐，不能与「数字 + 单位」整块对齐 ——
      整块里单位又小又靠下，对齐整块会让冒号整体下坠十几像素
      （实测冒号底比数字底低 16px，看起来像掉在缝里）。 */
.seckill-clock {
  display: inline-flex;
  align-items: stretch;
  gap: var(--space-3);
  font-size: var(--fs-h1);
  font-weight: var(--fw-bold);
  color: var(--text-heading);
  font-variant-numeric: tabular-nums;
}
/* 一组：数字在上、单位在下。单位是单独一行的时间说明，不参与对齐。 */
.seckill-clock__dial {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.seckill-clock__num {
  display: block;
  line-height: 1;
}
.seckill-clock__dial small {
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
  line-height: 1;
  color: var(--text-secondary);
}
/* 冒号只与数字行等高，自身不撑高容器。
   走等宽字体：正文字体的冒号是**方点**，放大到 44px 就是两个方块；
   等宽字体的冒号是圆点。 */
.seckill-clock__sep {
  display: block;
  align-self: flex-start;
  margin-inline: calc(var(--space-3) * -1 + 4px);
  line-height: 1;
  font-family: var(--font-mono);
  font-weight: var(--fw-regular);
  color: var(--text-secondary);
}
.seckill-over {
  font-size: var(--fs-h3);
  font-weight: var(--fw-semibold);
  color: var(--text-secondary);
}
</style>
```

插槽参数：

| 字段 | 类型 | 说明 |
|---|---|---|
| `days` | `number` | 天数 |
| `hours` | `number` | 小时，`0–23`（**不是总小时数**） |
| `minutes` | `number` | 分钟，`0–59` |
| `seconds` | `number` | 秒，`0–59` |
| `total` | `number` | 剩余毫秒 |
| `finished` | `boolean` | 是否已经走到 0 |

**传了插槽就用插槽，默认文本不再输出。** 插槽里一样要自己保证等宽数字
（`font-variant-numeric: tabular-nums`），否则每秒抖动一次。

**冒号要和数字对齐，不要和「数字 + 单位」整块对齐。** 这个例子把每组做成
两行：数字在上、单位在下。冒号只与数字那一行等高（两边都是
`line-height: 1`），不参与单位行。做成整块对齐时，单位那一行又小又靠下，
冒号会整体下坠十几像素，看起来像掉在两组数字之间的缝里。

单位是**单独的说明行**，不是数字的一部分：字号小一档、字重常规、颜色用次要
档。它和第 ④ 段的说明性文字一样属于「读得出来但不要抢数字」的层级。

## ⑤ 边界

- **不收 `duration`。** 只有 `target`。想写「60 秒后」就给
  `Date.now() + 60_000` —— 这样刷新页面、切到别的标签页再回来，倒计时
  仍然对得上真实截止时间。
- **没有暂停 / 继续。** 能暂停的倒计时会让人以为截止时间也能暂停，而
  支付超时不会因为点了暂停就延长。需要「可暂停的计时器」时用秒表逻辑
  自己写，那个语义与倒计时不同。
- **只到秒，不显示毫秒。** 毫秒级刷新要 30fps，对倒计时的用途没有价值。
- **不判断「是否真的到期」。** 客户端时钟可以被修改，到期必须由服务端
  确认；`finish` 只说明「本机的表走到 0 了」。
- **不做定时任务。** 不跳转、不发请求、不弹窗、不自动隐藏，只发 `finish`。
  到点之后页面长什么样由使用方决定。
- **不解析日期字符串，也不做时区换算。** `target` 是时间戳，天然没有时区
  问题；「2026-12-12 00:00」这类字符串由使用方自己解析成时间戳。
- **没有「天 / 周 / 月 / 年」混合进位。** 天数不封顶，但不会进位成「月」——
  月长不固定，倒计时里没有「月」这个概念。
- **SSR 下首帧是占位符**（`--:--:--`），挂载后才开始走。服务端不知道
  「现在」是什么时候，直接输出数字必然与客户端不一致。
- **不共享全局时钟。** 每个实例自己开一个 `setTimeout`；一屏十几个倒计时
  完全够用，共享 ticker 只会引入一个没人负责的生命周期。
- **没有尺寸档与语义色。** 字号、字重、颜色继承外层；到点之后的
  「次要色」只是默认观感，要红色或更醒目由外层覆盖。

## ⑥ 交互与键盘

- **完全不可交互。** 没有 `tabindex`，不接收焦点，不响应鼠标与键盘。
- **根元素是 `role="timer"`**，`aria-live` 显式设为 `off` —— `timer` 的
  隐含值就是 off，写出来是为了防止被外层 `aria-live` 继承成「每秒播报」。
- **不会逐秒播报。** 读屏用户在浏览时会读到当前数字，但不会每秒被念一次。
- **结束播报一次。** `announce` 为真时，`finish` 触发时往一个常驻的
  `role="status"` 区域写一句「倒计时结束」。页面打开时倒计时已经过期
  的情况不播报 —— 用户根本没看到它在跑，念一句「倒计时结束」是噪音。
- **`label` 是追加而不是覆盖。** 它渲染成一段仅读屏可见的前缀，数字本身
  仍然可读；用 `aria-label` 会把数字整个盖掉。
- 减少动态效果不影响本组件：它没有动画，只有文本更新。
