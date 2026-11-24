<template>
  <!-- 登录页装配。卡片居中由本文件的 .login-page 负责；
       页面高度与背景由使用方的布局决定（文档站演示里是舞台给的）。 -->
  <div class="login-page">
    <form class="login-card card card--pad stack" @submit.prevent="onSubmit">
      <h1 class="login-card__title">登录</h1>
      <p class="login-card__lead">欢迎回来，请使用工作台账号继续。</p>

      <UiInput
        v-model="form.account"
        label="账号"
        required
        placeholder="用户名或邮箱"
        :error="errors.account"
        @update:model-value="errors.account = ''"
      />
      <UiInput
        v-model="form.password"
        label="密码"
        type="password"
        required
        placeholder="输入密码"
        :error="errors.password"
        @update:model-value="errors.password = ''"
      />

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

    <!-- 容器整页一个：推过的提示都在它里面渲染（见 Toast 文档页） -->
    <UiToast />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, reactive, ref } from "vue";
import { UiCheckboxGroup, UiInput, UiToast, useToast } from "@/vue";

/* ============================================================
   区块 · 登录 / 注册
   ------------------------------------------------------------
   这个文件就是页面 ① 段展示的完整代码 —— 演示由它渲染，
   代码块与它同源（scripts/check-blocks.mjs 强制比对）。

   装配的知识点（单个组件文档讲不了的）：
     · 登录卡是页面里唯一的实心卡片，页面背景与高度交给使用方布局
     · 验证在提交时集中做，标错后输入即清（onInput 清自己的错）
     · 提交中锁按钮防双击，完成后 Toast 反馈
     · 记住我是一颗单选框：UiCheckboxGroup 只给一个选项、不带组标签

   要接真实数据的三处（页面的 ③ 段有对照表）：
     onSubmit 里的 setTimeout（换成登录接口）、成功后的跳转、
     忘记密码 / 注册的链接地址。
   ============================================================ */

const form = reactive({
  account: "",
  password: "",
  remember: [] as (string | number)[],
});

/* 验证消息与数据分开放：输入时即时清掉自己的标错 */
const errors = reactive({ account: "", password: "" });

const toast = useToast();
const submitting = ref(false);

function onSubmit(): void {
  errors.account = form.account.trim() ? "" : "请输入账号";
  errors.password = form.password ? "" : "请输入密码";
  if (errors.account || errors.password) {
    toast.error("请先修正标错的字段");
    return;
  }
  submitting.value = true;
  /* 模拟请求。真实项目换成登录接口；
     失败分支给 errors.account / errors.password 赋值即可标错重试 */
  window.setTimeout(() => {
    submitting.value = false;
    toast.success("登录成功", { description: "演示环境：不发起真实请求" });
  }, 800);
}

/* 软导航切页时演示岛会卸载；队列是模块级单例，顺手清掉本轮提示 */
onBeforeUnmount(() => toast.clear());
</script>

<style scoped>
/* 页面装配：把卡片放到版心中央。高度与页面背景由使用方的布局决定 */
.login-page {
  display: grid;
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

.login-card__links {
  margin: 0;
  display: flex;
  justify-content: center;
  gap: var(--space-2);
  color: var(--text-secondary);
}
</style>
