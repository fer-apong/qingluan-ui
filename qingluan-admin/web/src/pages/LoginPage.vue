<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { UiInput } from "ui-standards";
import { api, ApiError } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 登录页（真实现）。
 * 三态：登录 → 强制改密（mustChangePassword=true 时原地切换）→ 登出回登录。
 * 强制改密闭环：改密接口全会话作废（含当前）→ 回登录页用新口令重登。
 * demo hint 列出全部可登账号（含 admin + 实际口令，仅 demo 返回）；
 * 验证码自适应：后端 AUTH_CAPTCHA_INVALID 才拉验证码。
 */
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

type Mode = "login" | "forceChange";

const mode = ref<Mode>("login");
const username = ref("");
const password = ref("");
const captchaCode = ref("");
const captchaToken = ref("");
const captchaImage = ref("");
const captchaNeeded = ref(false);
const error = ref("");
const busy = ref(false);

/* 强制改密表单 */
const newPassword = ref("");
const confirmPassword = ref("");

interface DemoHintAccount {
  username: string;
  displayName: string;
  roleNames: string[];
  password?: string;
}
const hintAccounts = ref<DemoHintAccount[]>([]);
const hintPassword = ref("");

onMounted(async () => {
  try {
    const hint = await api.get<{
      accounts: DemoHintAccount[];
      demoPassword: string;
    }>("/auth/demo-hint");
    hintAccounts.value = hint.accounts;
    hintPassword.value = hint.demoPassword;
  } catch {
    // 交付模式（404）没有 hint，静默
  }
});

function fillAccount(account: DemoHintAccount) {
  username.value = account.username;
  password.value = account.password ?? hintPassword.value;
}

async function loadCaptcha() {
  const captcha = await api.get<{ token: string; imageBase64: string }>("/auth/captcha");
  captchaToken.value = captcha.token;
  captchaImage.value = captcha.imageBase64;
  captchaNeeded.value = true;
}

async function submitLogin() {
  error.value = "";
  busy.value = true;
  try {
    await auth.login(username.value, password.value);
    if (auth.me?.mustChangePassword) {
      mode.value = "forceChange";
      return;
    }
    navigateAfterLogin();
  } catch (e) {
    if (e instanceof ApiError) {
      error.value = e.message;
      if (e.code === "AUTH_CAPTCHA_INVALID") {
        captchaNeeded.value = true;
        await loadCaptcha().catch(() => undefined);
      }
      if (e.code === "AUTH_LOGIN_LOCKED") {
        password.value = "";
      }
    } else {
      error.value = "网络异常，请稍后重试";
    }
  } finally {
    busy.value = false;
  }
}

/** 改密成功后全会话作废（含当前）→ 前端回登录页，用新口令重登。 */
async function submitChangePassword() {
  error.value = "";
  if (newPassword.value !== confirmPassword.value) {
    error.value = "两次输入的新口令不一致";
    return;
  }
  busy.value = true;
  try {
    await api.put("/auth/password", {
      oldPassword: password.value,
      newPassword: newPassword.value,
    });
    // 改密成功：全会话作废（含当前）。重置表单态再回登录页——
    // 同路径下 vue-router 不重挂组件，mode 必须手动归位。
    mode.value = "login";
    newPassword.value = "";
    confirmPassword.value = "";
    username.value = "";
    password.value = "";
    auth.reset();
    void router.push("/login");
  } catch (e) {
    if (e instanceof ApiError) {
      error.value = e.message;
      if (e.code === "PASSWORD_POLICY") {
        // 策略报错附带规则文案，不清输入让用户对照修改
      }
    } else {
      error.value = "网络异常，请稍后重试";
    }
  } finally {
    busy.value = false;
  }
}

function navigateAfterLogin() {
  const redirect = route.query.redirect;
  void router.push(typeof redirect === "string" && redirect ? redirect : "/dashboard");
}
</script>

<template>
  <main class="login">
    <section class="login__card">
      <h1 class="login__brand">青鸾Admin</h1>

      <!-- ── 态一：登录 ── -->
      <form v-if="mode === 'login'" class="login__form" @submit.prevent="submitLogin">
        <UiInput v-model="username" label="用户名" autocomplete="username" />
        <UiInput v-model="password" label="口令" type="password" autocomplete="current-password" />

        <template v-if="captchaNeeded">
          <img v-if="captchaImage" class="login__captcha" :src="captchaImage" alt="验证码" />
          <UiInput v-model="captchaCode" label="验证码" />
        </template>

        <p v-if="error" class="login__error" role="alert">{{ error }}</p>

        <button class="btn btn--primary" type="submit" :disabled="busy">
          {{ busy ? "登录中…" : "登录" }}
        </button>
      </form>

      <!-- ── 态二：强制改密 ── -->
      <form v-else class="login__form" @submit.prevent="submitChangePassword">
        <p class="login__force-note">
          首次登录，请设置新口令。<br />
          修改后需用新口令重新登录。
        </p>
        <UiInput
          v-model="newPassword"
          label="新口令"
          type="password"
          hint="至少 10 位，含大小写字母、数字和符号"
        />
        <UiInput v-model="confirmPassword" label="确认新口令" type="password" />

        <p v-if="error" class="login__error" role="alert">{{ error }}</p>

        <button class="btn btn--primary" type="submit" :disabled="busy">
          {{ busy ? "修改中…" : "修改口令并重新登录" }}
        </button>
      </form>

      <section v-if="mode === 'login' && hintAccounts.length" class="login__hint">
        <h2 class="login__hint-title">演示账号（点击填入）</h2>
        <ul class="login__hint-list">
          <li v-for="account in hintAccounts" :key="account.username">
            <button
              class="login__hint-account"
              type="button"
              @click="fillAccount(account)"
            >
              <span>
                {{ account.displayName }}（{{ account.username }}）
                <span class="login__hint-roles">{{ account.roleNames.join(" / ") || "普通员工" }}</span>
              </span>
              <span class="login__hint-pw">{{ account.password ?? hintPassword }}</span>
            </button>
          </li>
        </ul>
      </section>
    </section>
  </main>
</template>

<style scoped>
.login {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: var(--surface-subtle);
}
.login__card {
  width: min(420px, 92vw);
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  padding: 32px;
  /* 三级间距制 L3：卡片内块间走容器 gap（hint 的分隔感由 border-top 分担） */
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.login__brand {
  margin: 0;
  font-size: 22px;
  text-align: center;
}
.login__form {
  display: grid;
  gap: var(--space-4);
}
.login__force-note {
  margin: 0;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--surface-tint, var(--surface-subtle));
  color: var(--text-body);
  font-size: var(--fs-sm);
  line-height: 1.6;
}
.login__captcha {
  width: 140px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
}
.login__error {
  margin: 0;
  color: var(--color-error-main);
  font-size: var(--fs-sm);
}
.login__hint {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  border-top: 1px solid var(--border-subtle);
  padding-top: var(--space-4);
}
.login__hint-title {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.login__hint-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-1);
}
.login__hint-account {
  width: 100%;
  text-align: left;
  border: 1px solid var(--border-subtle);
  background: transparent;
  border-radius: 8px;
  padding: 6px 10px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-sm);
  color: var(--text-body);
}
.login__hint-roles {
  color: var(--text-secondary);
  font-size: 12px;
}
.login__hint-pw {
  color: var(--text-muted);
  font-size: 12px;
}
</style>
