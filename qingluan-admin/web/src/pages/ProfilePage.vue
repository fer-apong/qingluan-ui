<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  UiAvatar, UiBrandPicker, UiDarkModeToggle, UiInput, UiPageHead,
} from "ui-standards";
import { THEME_PRESETS, BRAND_ATTRIBUTE } from "ui-standards";
import { api, ApiError } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 个人中心（表单型）：资料 / 头像 / 界面偏好 / 改密，四块按 Payload
 * 分区块语言排（组内紧凑、组间留白 + 细线、小标题次要色）。
 * 偏好存用户账号（服务端真源）；改密成功全会话作废（含当前）→
 * 401 统一出口带回登录页。
 */
const auth = useAuthStore();
const router = useRouter();

/* ---------- 资料 ---------- */
const displayName = ref("");
const position = ref("");
const avatarFileId = ref<string | null>(null);
const avatarVersion = ref(0);
const savingProfile = ref(false);
const profileMessage = ref("");
const avatarInput = ref<HTMLInputElement | null>(null);
const uploadingAvatar = ref(false);

/* 头像地址：文件下载走鉴权流式接口（GET 带 cookie 即可，无 CSRF 校验）；
   version 作缓存击穿 —— 换头像后强制浏览器重新拉取 */
const avatarSrc = computed(() =>
  avatarFileId.value ? `/api/files/${avatarFileId.value}?v=${avatarVersion.value}` : "",
);

async function loadProfile() {
  const me = await api.get<{
    username: string;
    displayName: string;
    deptPath: string;
    position: string;
    avatarFileId?: string | null;
  }>("/profile");
  displayName.value = me.displayName;
  position.value = me.position ?? "";
  avatarFileId.value = me.avatarFileId ?? null;
}

async function saveProfile() {
  savingProfile.value = true;
  profileMessage.value = "";
  try {
    await api.put("/profile", { displayName: displayName.value, position: position.value });
    profileMessage.value = "资料已更新";
    await auth.ensureMe();
  } finally {
    savingProfile.value = false;
  }
}

/* 头像：上传文件底盘拿 id → 引用进资料（file id 制裁定） */
async function onAvatarPicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploadingAvatar.value = true;
  profileMessage.value = "";
  try {
    const form = new FormData();
    form.append("file", file);
    const ref0 = await api.postForm<{ id: string }>("/files", form);
    await api.put("/profile/avatar", { fileId: ref0.id });
    avatarFileId.value = ref0.id;
    avatarVersion.value += 1;
    profileMessage.value = "头像已更新";
  } finally {
    uploadingAvatar.value = false;
    input.value = "";
  }
}

/* ---------- 界面偏好 ---------- */
/* 运行时两控件写 html 属性（data-theme / data-brand，框架零改动）；
   保存偏好把当前 html 状态折回 Preference 形状存服务端真源。 */
function colorModeNow(): "light" | "dark" | "system" {
  const theme = document.documentElement.getAttribute("data-theme");
  return theme === "dark" ? "dark" : theme === "light" ? "light" : "system";
}

function primaryNow() {
  const brand = document.documentElement.getAttribute(BRAND_ATTRIBUTE);
  if (!brand) return { kind: "default" as const };
  const preset = THEME_PRESETS.find((p) => p.id === brand);
  return preset ? { kind: "preset" as const, presetId: brand } : { kind: "custom" as const, custom: brand };
}

const savingPref = ref(false);
const prefMessage = ref("");

async function savePreference() {
  savingPref.value = true;
  prefMessage.value = "";
  try {
    await api.put("/profile/preference", {
      colorMode: colorModeNow(),
      primary: primaryNow(),
    });
    prefMessage.value = "偏好已保存，下次登录自动应用";
  } finally {
    savingPref.value = false;
  }
}

/* ---------- 修改密码 ---------- */
const oldPassword = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const changingPwd = ref(false);
const pwdError = ref("");

const pwdMismatch = computed(() => confirmPassword.value !== "" && newPassword.value !== confirmPassword.value);

async function changePassword() {
  pwdError.value = "";
  if (pwdMismatch.value) {
    pwdError.value = "两次输入的新口令不一致";
    return;
  }
  changingPwd.value = true;
  try {
    await api.put("/auth/password", {
      oldPassword: oldPassword.value,
      newPassword: newPassword.value,
    });
    /* 204 = 全部会话作废（含当前）；随后任何请求 401 → 统一出口跳登录。
       这里直接走，不等下一发。 */
    await router.push("/login");
  } catch (e) {
    pwdError.value = e instanceof ApiError ? e.message : "修改失败，请稍后重试";
  } finally {
    changingPwd.value = false;
  }
}

onMounted(async () => {
  await loadProfile();
});
</script>

<template>
  <main class="profile">
    <UiPageHead
      fluid
      dense
      title="个人中心"
      lead="资料与偏好跟着账号走；改密后全部会话作废，需重新登录。"
    />

    <!-- 块一：资料与头像 -->
    <section class="profile__block">
      <div class="profile__block-title">资料</div>
      <div class="profile__identity">
        <UiAvatar :name="auth.me?.displayName ?? ''" :src="avatarSrc" size="lg" />
        <div class="profile__identity-main">
          <p class="profile__account">{{ auth.me?.username }} · {{ auth.me?.deptPath || "—" }}</p>
          <button class="btn btn--outline btn--sm" type="button" :disabled="uploadingAvatar" @click="avatarInput?.click()">
            {{ uploadingAvatar ? "上传中…" : "更换头像" }}
          </button>
          <input
            ref="avatarInput"
            type="file"
            accept="image/*"
            class="u-sr-only"
            @change="onAvatarPicked"
          >
        </div>
      </div>
      <div class="profile__fields">
        <UiInput v-model="displayName" label="姓名" />
        <UiInput v-model="position" label="岗位名片" />
      </div>
      <div class="profile__actions">
        <span v-if="profileMessage" class="profile__message">{{ profileMessage }}</span>
        <button
          class="btn btn--primary btn--sm"
          type="button"
          :disabled="savingProfile"
          @click="saveProfile"
        >{{ savingProfile ? "保存中…" : "保存资料" }}</button>
      </div>
    </section>

    <!-- 块二：界面偏好 -->
    <section class="profile__block">
      <div class="profile__block-title">界面偏好</div>
      <p class="profile__hint">深浅色与主色即点即生效；点「保存偏好」写入账号，下次登录自动应用。</p>
      <div class="profile__prefs">
        <div class="profile__pref-item">
          <span class="profile__pref-label">深浅色</span>
          <UiDarkModeToggle show-value />
        </div>
        <div class="profile__pref-item">
          <span class="profile__pref-label">主色</span>
          <UiBrandPicker show-value />
        </div>
      </div>
      <div class="profile__actions">
        <span v-if="prefMessage" class="profile__message">{{ prefMessage }}</span>
        <button
          class="btn btn--outline btn--sm"
          type="button"
          :disabled="savingPref"
          @click="savePreference"
        >{{ savingPref ? "保存中…" : "保存偏好" }}</button>
      </div>
    </section>

    <!-- 块三：修改密码 -->
    <section class="profile__block">
      <div class="profile__block-title">修改密码</div>
      <p class="profile__hint">复杂度按系统参数校验；成功后本人全部会话作废（含当前），需重新登录。</p>
      <div class="profile__fields">
        <UiInput v-model="oldPassword" label="当前口令" type="password" />
        <UiInput v-model="newPassword" label="新口令" type="password" />
        <UiInput
          v-model="confirmPassword"
          label="确认新口令"
          type="password"
          :error="pwdMismatch ? '两次输入不一致' : undefined"
        />
      </div>
      <p v-if="pwdError" class="profile__error">{{ pwdError }}</p>
      <div class="profile__actions">
        <button
          class="btn btn--primary btn--sm"
          type="button"
          :disabled="changingPwd || !oldPassword || !newPassword"
          @click="changePassword"
        >{{ changingPwd ? "提交中…" : "修改密码" }}</button>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* Payload 分区块：块内紧凑、块间留白 + 细线；小标题次要色 */
.profile {
  padding: var(--space-4) 0 var(--space-6);
  max-width: 720px;
}
.profile__block {
  padding-top: var(--space-5);
  /* 区块底部补呼吸：末尾的右对齐按钮（保存资料/保存偏好）不补就是
     底边贴着下一区块的分割线压线（走查反馈 2026-12-17） */
  padding-bottom: var(--space-4);
  border-top: var(--border-width) solid var(--border-subtle);
}
.profile__block:first-of-type {
  padding-top: var(--space-2);
  border-top: 0;
}
.profile__block-title {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  color: var(--text-secondary);
  letter-spacing: 0.04em;
  margin-bottom: var(--space-4);
}
.profile__hint {
  margin: 0 0 var(--space-4);
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.profile__identity {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}
.profile__identity-main {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}
.profile__account {
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.profile__fields {
  display: grid;
  gap: var(--space-4);
  max-width: 420px;
}
.profile__actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-4);
}
.profile__message {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.profile__error {
  margin: var(--space-2) 0 0;
  font-size: var(--fs-ui);
  color: var(--color-error-text);
}
.profile__prefs {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.profile__pref-item {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}
.profile__pref-label {
  width: 4em;
  font-size: var(--fs-ui);
  color: var(--text-body);
}
</style>
