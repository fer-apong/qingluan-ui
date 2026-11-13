<template>
  <!-- 订单支付：小时级。结束后把「剩多少」换成结果状态 -->
  <div v-if="variant === 'payment'" class="cdemo">
    <div class="exam-shell"><div class="card card--pad"><div class="exam-card">
      <p class="exam-card__title">订单 20261113-0042</p>
      <p class="exam-card__line">
        剩余支付时间
        <UiCountdown
          :target="payTarget"
          label="订单剩余支付时间"
          @finish="payFinished = true"
        />
      </p>
      <p v-if="!payFinished" class="exam-card__hint">请在倒计时结束前完成支付，超时订单将自动关闭</p>
      <p v-else class="exam-card__done">
        <span class="tag tag--error">已超时</span>
        <button type="button" class="btn btn--outline btn--sm" @click="restartPay">重新下单</button>
      </p>
        </div>
      </div>
    </div>
  </div>

  <!-- 验证码重发：秒级。倒计时结束前按钮不可点 -->
  <div v-else-if="variant === 'resend'" class="cdemo">
    <div class="sms-row">
      <span class="sms-row__label">短信验证码</span>
      <button
        type="button"
        class="btn btn--outline btn--sm"
        :disabled="!resendReady"
        @click="sendCode"
      >
        <span v-if="resendReady">重新发送</span>
        <span v-else>
          重新发送（<UiCountdown :target="sendTarget" @finish="resendReady = true" />）
        </span>
      </button>
    </div>
  </div>

  <!-- 活动开始：天级。超过 24 小时时自动带上「天」 -->
  <div v-else-if="variant === 'event'" class="cdemo">
    <div class="exam-shell"><div class="card card--pad"><div class="exam-card">
      <p class="exam-card__title">双十二 · 年终回馈</p>
      <p class="exam-card__line">距开始还有 <UiCountdown :target="eventTarget" /></p>
      <p class="exam-card__hint">两天多以后开始 —— 有天数时才显示「天」，格式是自动的</p>
      <button type="button" class="btn btn--outline btn--sm" @click="restartEvent">重新开始</button>
        </div>
      </div>
    </div>
  </div>

  <!-- 自定义排版：插槽拿时分秒自己画，组件只管算 -->
  <div v-else-if="variant === 'slot'" class="cdemo">
    <div class="exam-shell"><div class="card card--pad"><div class="exam-card">
      <p class="exam-card__title">限时秒杀</p>
      <UiCountdown :target="slotTarget" label="限时秒杀剩余时间">
        <template #default="{ hours, minutes, seconds, finished }">
          <span v-if="finished" class="seckill-over">已结束</span>
          <span v-else class="seckill-clock">
            <span class="seckill-clock__unit">{{ pad(hours) }}<small>时</small></span>
            <span class="seckill-clock__sep" aria-hidden="true">:</span>
            <span class="seckill-clock__unit">{{ pad(minutes) }}<small>分</small></span>
            <span class="seckill-clock__sep" aria-hidden="true">:</span>
            <span class="seckill-clock__unit">{{ pad(seconds) }}<small>秒</small></span>
          </span>
        </template>
      </UiCountdown>
      <p class="exam-card__hint">数字用插槽自己排版，冒号与单位由使用方决定</p>
      <button type="button" class="btn btn--outline btn--sm" @click="restartSlot">重新开始</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiCountdown } from "@/vue";

defineProps<{ variant: string }>();

const DAY = 86400_000;
const HOUR = 3600_000;
const MINUTE = 60_000;
const SECOND = 1000;

/* 每个岛在挂载时算一次目标。用 Date.now() 而不是写死时间戳：
   写死的日期过几天就变成「已结束」，读者打开页面只看到 00:00:00。 */
const now = Date.now();

const payTarget = ref(now + 2 * HOUR + 9 * MINUTE + 30 * SECOND);
const payFinished = ref(false);

function restartPay(): void {
  payFinished.value = false;
  /* 改 target 就是重置：组件不需要 reset()。 */
  payTarget.value = Date.now() + 2 * HOUR + 9 * MINUTE + 30 * SECOND;
}

const sendTarget = ref(now + 30 * SECOND);
const resendReady = ref(false);

function sendCode(): void {
  if (!resendReady.value) return;
  resendReady.value = false;
  sendTarget.value = Date.now() + 30 * SECOND;
}

const eventTarget = ref(now + 2 * DAY + 6 * HOUR + 41 * MINUTE + 12 * SECOND);

function restartEvent(): void {
  eventTarget.value = Date.now() + 2 * DAY + 6 * HOUR + 41 * MINUTE + 12 * SECOND;
}

const slotTarget = ref(now + 1 * HOUR + 23 * MINUTE + 45 * SECOND);

function restartSlot(): void {
  slotTarget.value = Date.now() + 1 * HOUR + 23 * MINUTE + 45 * SECOND;
}

const pad = (n: number) => String(n).padStart(2, "0");
</script>

<style scoped>
/* 舞台：只负责竖排与间距，类名带 cdemo 前缀，不进任何示例代码。 */
.cdemo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}
/* 下面这些类与组件页示例代码里写的完全一致 —— 示例教的就是这几行 CSS。 */
.exam-shell {
  width: min(420px, 100%);
}
.exam-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}
.exam-card__title {
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.exam-card__line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-body);
}
.exam-card__hint {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.exam-card__done {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
}
.sms-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}
.sms-row__label {
  font-size: var(--fs-ui);
  color: var(--text-body);
}
.seckill-clock {
  display: inline-flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--fs-h1);
  font-weight: var(--fw-bold);
  color: var(--text-heading);
  font-variant-numeric: tabular-nums;
}
/* 单位压在数字下方，三组之间用间隔符分开。
   ⚠️ 间隔符必须走等宽字体：Geist 的冒号是**方点**，44px 粗体下就是
      两个方块。等宽字体的冒号是圆点，与数字的字重也拉开了落差。 */
.seckill-clock__unit {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.05;
}
.seckill-clock__unit small {
  margin-top: 2px;
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
  color: var(--text-secondary);
}
.seckill-clock__sep {
  align-self: flex-start;
  margin-top: 6px;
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
