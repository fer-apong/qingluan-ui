<template>
  <!-- 登录页装配：卡片居中由 .login-page 负责，
       页面高度与背景在你的布局里给。 -->
  <div class="login-page">
    <form class="login-card card card--pad stack" @submit.prevent="onSubmit">
      <h1 class="login-card__title">登录</h1>
      <p class="login-card__lead">欢迎回来，请使用工作台账号继续。</p>

      <UiInput
        v-model="form.account"
        label="账号"
        required
        placeholder="用户名或邮箱"
        autocomplete="username"
        :error="errors.account"
        @update:model-value="errors.account = ''"
      />
      <UiInput
        v-model="form.password"
        label="密码"
        type="password"
        password-toggle
        required
        placeholder="输入密码"
        autocomplete="current-password"
        :error="errors.password"
        @update:model-value="errors.password = ''"
      />

      <!-- 验证码行用 UiField 自绘：标签、错误行与读屏连线归它管。
           ⚠️ 图与判定都在后端：img 是占位图，换成你的验证码接口地址；
           「验证码错误」分支对准后端响应，见 onSubmit。 -->
      <UiField label="验证码" required :error="errors.captcha">
        <template #default="{ id: captchaId, describedBy, invalid }">
          <div class="login-card__captcha">
            <input
              :id="captchaId"
              v-model="form.captcha"
              class="input"
              :class="{ 'input--error': errors.captcha }"
              type="text"
              required
              placeholder="请输入验证码"
              maxlength="4"
              autocomplete="off"
              :aria-describedby="describedBy"
              :aria-invalid="invalid || undefined"
              @input="errors.captcha = ''"
            >
            <span class="login-card__captcha-side">
              <img
                class="login-card__captcha-img"
                :src="captchas[captchaIndex].svg"
                alt="验证码图片"
                @click="refreshCaptcha"
              >
              <button
                type="button"
                class="btn btn--outline btn--icon btn--sm"
                aria-label="换一张验证码"
                @click="refreshCaptcha"
              >
                <UiIcon name="refresh" :size="16" />
              </button>
            </span>
          </div>
        </template>
      </UiField>

      <UiCheckboxGroup
        v-model="form.remember"
        :options="[{ value: '7d', label: '7 天内免登录' }]"
      />

      <button
        type="submit"
        class="btn btn--primary btn--block"
        :class="{ 'btn--loading': submitting }"
        :disabled="submitting"
      >
        {{ submitting ? "登录中…" : "登录" }}
      </button>

      <p class="login-card__links">
        <a href="#">忘记密码</a>
        <span aria-hidden="true">·</span>
        <a href="#">注册账号</a>
      </p>
    </form>

    <!-- 提示容器整页一个：本页所有提示都在它里面渲染 -->
    <UiToast />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, reactive, ref } from "vue";
import { UiCheckboxGroup, UiField, UiIcon, UiInput, UiToast, useToast } from "@/vue";

/* ============================================================
   登录 / 注册
   ------------------------------------------------------------
   装配要点：
     · 登录卡是页面里唯一的实心卡片；卡片居中由 .login-page 负责，
       页面高度与背景交给你的布局
     · 验证在提交时集中做，标错后输入即清（模板上的
       @update:model-value / @input）
     · 登录失败可演示：密码填 error 模拟后端拒绝（密码标错 + Toast）
     · 验证码行用 UiField 自绘：行内是输入 + 图 + 刷新的组合，
       图片与刷新按钮都能换一张
     · 提交中锁按钮防双击，完成后 Toast 反馈
     · 「7 天内免登录」是单选项：UiCheckboxGroup 只给一个选项、
       不带组标签

   接真实数据要改四处：
     onSubmit 里的 setTimeout（换成登录接口，失败分支给 errors
     赋值即可标错重试）、验证码图的地址（captchas 占位名单换成
     接口，刷新 = 重新请求）、成功后的跳转、忘记密码 / 注册的
     链接地址。

   ⚠️ 验证码由服务端生成与校验（或对登录接口限流）；前端生成、
      前端校验不构成防护。本页的图与「验证码错误」判定是演示占位。
   ============================================================ */

const form = reactive({
  account: "",
  password: "",
  captcha: "",
  remember: [] as (string | number)[],
});

/* 验证消息与数据分开放：输入时即时清掉自己的标错 */
const errors = reactive({ account: "", password: "", captcha: "" });

/* 验证码占位图：四张静态图轮换，答案跟图走。
   真实项目删掉这份名单，img 的 src 换成你的验证码接口。 */
const captchas = [
  {
    code: "4D7K",
    svg: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='84' height='40'%3E%3Crect width='84' height='40' fill='%23dde4ec'/%3E%3Cpath d='M2 30 Q 42 10 82 26' fill='none' stroke='%23a8b6c6' stroke-width='2'/%3E%3Cpath d='M2 10 Q 42 30 82 12' fill='none' stroke='%23b4c0cd' stroke-width='1.5'/%3E%3Ctext x='6' y='27' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(-7 6 27)'%3E4%3C/text%3E%3Ctext x='26' y='28' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(5 26 28)'%3ED%3C/text%3E%3Ctext x='45' y='26' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(-4 45 26)'%3E7%3C/text%3E%3Ctext x='63' y='28' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(8 63 28)'%3EK%3C/text%3E%3C/svg%3E",
  },
  {
    code: "X8P2",
    svg: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='84' height='40'%3E%3Crect width='84' height='40' fill='%23dde4ec'/%3E%3Cpath d='M2 12 Q 42 32 82 10' fill='none' stroke='%23a8b6c6' stroke-width='2'/%3E%3Cpath d='M2 32 Q 42 8 82 30' fill='none' stroke='%23b4c0cd' stroke-width='1.5'/%3E%3Ctext x='6' y='28' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(6 6 28)'%3EX%3C/text%3E%3Ctext x='26' y='26' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(-6 26 26)'%3E8%3C/text%3E%3Ctext x='45' y='28' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(4 45 28)'%3EP%3C/text%3E%3Ctext x='63' y='26' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(-8 63 26)'%3E2%3C/text%3E%3C/svg%3E",
  },
  {
    code: "M6A3",
    svg: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='84' height='40'%3E%3Crect width='84' height='40' fill='%23dde4ec'/%3E%3Cpath d='M2 24 Q 42 6 82 22' fill='none' stroke='%23a8b6c6' stroke-width='2'/%3E%3Cpath d='M2 14 Q 42 34 82 16' fill='none' stroke='%23b4c0cd' stroke-width='1.5'/%3E%3Ctext x='6' y='26' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(-5 6 26)'%3EM%3C/text%3E%3Ctext x='26' y='28' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(7 26 28)'%3E6%3C/text%3E%3Ctext x='45' y='26' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(-7 45 26)'%3EA%3C/text%3E%3Ctext x='63' y='28' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(5 63 28)'%3E3%3C/text%3E%3C/svg%3E",
  },
  {
    code: "T9W5",
    svg: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='84' height='40'%3E%3Crect width='84' height='40' fill='%23dde4ec'/%3E%3Cpath d='M2 10 Q 42 28 82 8' fill='none' stroke='%23a8b6c6' stroke-width='2'/%3E%3Cpath d='M2 34 Q 42 12 82 32' fill='none' stroke='%23b4c0cd' stroke-width='1.5'/%3E%3Ctext x='6' y='28' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(8 6 28)'%3ET%3C/text%3E%3Ctext x='26' y='26' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(-5 26 26)'%3E9%3C/text%3E%3Ctext x='45' y='28' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(6 45 28)'%3EW%3C/text%3E%3Ctext x='63' y='26' font-family='monospace' font-size='19' font-weight='bold' fill='%23465868' transform='rotate(-7 63 26)'%3E5%3C/text%3E%3C/svg%3E",
  },
];
const captchaIndex = ref(0);

const toast = useToast();
const submitting = ref(false);

function refreshCaptcha(): void {
  captchaIndex.value = (captchaIndex.value + 1) % captchas.length;
  form.captcha = "";
}

function onSubmit(): void {
  errors.account = form.account.trim() ? "" : "请输入账号";
  errors.password = form.password ? "" : "请输入密码";
  errors.captcha = form.captcha.trim() ? "" : "请输入验证码";
  if (errors.account || errors.password || errors.captcha) {
    toast.error("请先修正标错的字段");
    return;
  }
  submitting.value = true;
  /* 模拟请求。真实项目换成登录接口；失败分支给 errors 赋值即可标错重试。
     下面两个分支模拟服务端响应：密码填 error → 「账号或密码错误」；
     验证码填错 → 标错、换一张图、清输入。 */
  window.setTimeout(() => {
    submitting.value = false;
    if (form.password === "error") {
      errors.password = "账号或密码错误";
      toast.error("登录失败", { description: "账号或密码错误，请重试" });
      return;
    }
    if (form.captcha.trim().toUpperCase() !== captchas[captchaIndex.value].code) {
      errors.captcha = "验证码错误";
      refreshCaptcha();
      toast.error("验证码错误，已换一张");
      return;
    }
    toast.success("登录成功", { description: "演示环境：不发起真实请求" });
  }, 800);
}

/* 组件卸载时清掉未关闭的提示：提示队列是全局单例，不随组件销毁 */
onBeforeUnmount(() => toast.clear());
</script>

<style scoped>
/* 卡片在页面里居中。整页高度（min-height）在你的布局里给。
   列轨必须显式给 minmax(0, 1fr)：place-items: center 的 auto 轨
   会按内容收缩，卡片跟着缩窄。 */
.login-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: center;
  padding: var(--space-6) var(--space-4);
}

.login-card {
  width: 100%;
  max-width: 400px;
}

.login-card__title {
  margin: 0;
  color: var(--text-heading);
}

.login-card__lead {
  margin: 0;
  color: var(--text-secondary);
}

/* 验证码行：窄屏放不下时「图 + 刷新」整组折到输入框下一行
   （输入框的 100px 基准决定折行点） */
.login-card__captcha {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.login-card__captcha .input {
  flex: 1 1 100px;
  min-width: 0;
}

/* 图与刷新捆绑成组：作为整体参与折行，不拆散 */
.login-card__captcha-side {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  flex: none;
}

.login-card__captcha-img {
  width: 84px;
  height: var(--control-h);
  flex: none;
  display: block;
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-input);
  cursor: pointer;
}

.login-card__links {
  margin: 0;
  display: flex;
  justify-content: center;
  gap: var(--space-2);
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
</style>
