<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { UiInput, UiModal, UiPageHead, UiSwitch } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 系统设置（表单型 · 业务参数档）：后台改、即时生效、存库。
 * 控件全部用框架组件：布尔参数走 UiSwitch、其余 UiInput（组件自带
 * label/hint）；整体仍是「待提交」表单——保存按钮统一提交，开关
 * 仅本地绑定（框架开关语义是「立即生效」，统一保存的场景下这是
 * 已知偏差，与开关指南一致的处理是本地绑定 + 统一提交）。恢复初始按钮仅 demo 模式。
 */
const router = useRouter();
const auth = useAuthStore();

interface SettingItem {
  value: string;
  label: string;
  description: string | null;
}

interface Row {
  key: string;
  item: SettingItem;
  /** 文本参数的值 */
  text: string;
  /** 布尔参数的值（setting_value 是 "true"/"false" 字符串） */
  bool: boolean;
  isBool: boolean;
}

const rows = ref<Row[]>([]);
const changes = ref<Record<string, string>>({});
const saving = ref(false);
const message = ref("");
const resetOpen = ref(false);
const resetting = ref(false);

const isDemo = import.meta.env.MODE !== "production";

const dirtyCount = computed(() => Object.keys(changes.value).length);

async function load() {
  const items = await api.get<Record<string, SettingItem>>("/settings");
  rows.value = Object.entries(items).map(([key, item]) => {
    const isBool = item.value === "true" || item.value === "false";
    return {
      key,
      item,
      text: item.value,
      bool: item.value === "true",
      isBool,
    };
  });
  changes.value = {};
}

function markText(key: string, value: string) {
  changes.value[key] = value;
}

function markBool(key: string, value: boolean) {
  changes.value[key] = String(value);
}

async function save() {
  saving.value = true;
  message.value = "";
  try {
    await api.put("/settings", changes.value);
    await load();
    message.value = "已保存并即时生效";
  } catch (e) {
    message.value = e instanceof Error ? e.message : "保存失败";
  } finally {
    saving.value = false;
  }
}

async function doReset() {
  resetting.value = true;
  try {
    await api.post("/settings/reset-demo");
    auth.reset();
    // 会话已被服务端作废：回到登录页，hint 口令重新有效
    void router.push("/login");
  } finally {
    resetting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="settings">
    <UiPageHead
      fluid
      dense
      title="系统设置"
      lead="业务参数修改后即时生效，无需重启；全部变更计入审计。"
    />

    <div class="settings__form">
      <template v-for="row in rows" :key="row.key">
        <UiSwitch
          v-if="row.isBool"
          v-model="row.bool"
          :label="row.item.label"
          :hint="row.item.description ?? undefined"
          @update:model-value="markBool(row.key, $event as boolean)"
        />
        <UiInput
          v-else
          :model-value="row.text"
          :label="row.item.label"
          :hint="row.item.description ?? undefined"
          @update:model-value="markText(row.key, String($event))"
        />
      </template>
    </div>

    <div class="settings__actions">
      <button
        class="btn btn--primary"
        type="button"
        :disabled="saving || dirtyCount === 0"
        @click="save"
      >{{ saving ? "保存中…" : "保存修改" }}</button>
      <span v-if="message" class="settings__message">{{ message }}</span>
    </div>

    <template v-if="isDemo">
      <hr class="settings__divider" />
      <section class="settings__reset">
        <h2>演示数据</h2>
        <p class="settings__note">
          一键回到刚安装完的状态：演示期产生的一切（登录记录、消息、参数改动）
          清空，演示口令恢复有效，重新从强制改密开始。交付部署不存在此功能。
        </p>
        <button class="btn btn--outline" type="button" :disabled="resetting" @click="resetOpen = true">
          恢复初始数据…
        </button>
      </section>
    </template>

    <UiModal
      v-model:open="resetOpen"
      title="恢复初始数据"
      ok-text="确认恢复"
      ok-type="danger"
      :ok-loading="resetting"
      @ok="doReset"
    >
      <p>
        将清除演示期产生的全部数据并重灌演示种子，所有人重新登录，
        演示口令恢复有效，初始管理员的口令将重新生成（见启动窗口与口令文件）。
        此操作不可撤销。
      </p>
    </UiModal>
  </main>
</template>

<style scoped>
.settings {
  padding: 24px;
  max-width: 720px;
}
.settings__note {
  color: var(--text-secondary);
  font-size: 13px;
  margin: 0 0 20px;
}
.settings__form {
  display: grid;
  gap: 16px;
  margin-bottom: 20px;
}
.settings__actions {
  /* 操作按钮靠右（装配取向的固定写法） */
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 14px;
}
.settings__message {
  font-size: 13px;
  color: var(--color-primary);
}
.settings__divider {
  border: none;
  border-top: 1px solid var(--border-subtle);
  margin: 28px 0;
}
.settings__reset h2 {
  font-size: 16px;
  margin: 0 0 8px;
}
</style>
