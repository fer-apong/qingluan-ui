<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { UiAvatar, UiInput, useToast } from "ui-standards";
import { api, ApiError } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 账号与安全（表单型）：资料 / 头像 / 改密，三块按 Payload
 * 分区块语言排（组内紧凑、组间留白 + 细线、小标题次要色）。
 * 界面偏好已迁顶栏个性化抽屉（2026-12-29 裁定，本页不再承担）。
 * 改密成功全会话作废（含当前）→
 * 401 统一出口带回登录页。
 */
const auth = useAuthStore();
const toast = useToast();
const router = useRouter();

/* ---------- 资料 ---------- */
const displayName = ref("");
const position = ref("");
const email = ref("");
const phone = ref("");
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
    email?: string | null;
    phone?: string | null;
    avatarFileId?: string | null;
  }>("/profile");
  displayName.value = me.displayName;
  position.value = me.position ?? "";
  email.value = me.email ?? "";
  phone.value = me.phone ?? "";
  avatarFileId.value = me.avatarFileId ?? null;
}

async function saveProfile() {
  savingProfile.value = true;
  try {
    await api.put("/profile", {
      displayName: displayName.value,
      position: position.value,
      email: email.value,
      phone: phone.value,
    });
    /* 顶栏姓名触发器即时更新（ensureMe 有 checked 早退，直写 store） */
    if (auth.me) auth.me.displayName = displayName.value;
    /* 装配约定「反馈一律 toast」 */
    toast.success("资料已更新");
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "保存失败，请稍后重试");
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
  try {
    const form = new FormData();
    form.append("file", file);
    const ref0 = await api.postForm<{ id: string }>("/files", form);
    await api.put("/profile/avatar", { fileId: ref0.id });
    avatarFileId.value = ref0.id;
    /* 顶栏头像触发器即时更新（auth.me 直写——ensureMe 有 checked 早退） */
    if (auth.me) auth.me.avatarFileId = ref0.id;
    avatarVersion.value += 1;
    /* 装配约定「反馈一律 toast」 */
    toast.success("头像已更新");
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "头像上传失败");
  } finally {
    uploadingAvatar.value = false;
    input.value = "";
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
        <UiInput v-model="email" label="邮箱" placeholder="name@example.com" />
        <UiInput v-model="phone" label="电话" placeholder="如 13800000000" />
      </div>
      <div class="profile__actions">
        <button
          class="btn btn--primary btn--sm"
          type="button"
          :disabled="savingProfile"
          @click="saveProfile"
        >{{ savingProfile ? "保存中…" : "保存资料" }}</button>
      </div>
    </section>

    <!-- 块二：修改密码 -->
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
  max-width: 720px;
}
.profile__block {
  /* 三级间距制 L3：块内节奏走容器 gap，不用 margin */
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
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
}
.profile__hint {
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.profile__identity {
  display: flex;
  align-items: center;
  gap: var(--space-4);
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
}
.profile__message {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.profile__error {
  margin: 0;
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
