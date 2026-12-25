<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { UiInput, UiModal, UiPageHead, UiSwitch, useToast } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 系统设置（表单型 · 业务参数档）：后台改、即时生效、存库。
 * 控件全部用框架组件：布尔参数走 UiSwitch、其余 UiInput（组件自带
 * label/hint）；整体仍是「待提交」表单——保存按钮统一提交，开关
 * 仅本地绑定（框架开关语义是「立即生效」，统一保存的场景下这是
 * 已知偏差，与开关指南一致的处理是本地绑定 + 统一提交）。恢复初始按钮仅 demo 模式。
 *
 * 展示层按 Payload 分区块裁定语义归堆（2026-12-25 对账）：参数本身
 * 是后端平铺返回的键值对，分组的「块」是前端展示概念——按 key 归堆
 * 成三块，各带小标题；后端将来新增参数落不进已知块的进「其他」兜底。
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
const resetOpen = ref(false);
const resetting = ref(false);
const toast = useToast();

const isDemo = import.meta.env.MODE !== "production";

const dirtyCount = computed(() => Object.keys(changes.value).length);

/* 语义归堆（Payload 分区块）：块 = 前端展示概念，参数仍平铺存取。
   块内顺序按这里的声明走，不跟 API 返回序。 */
const GROUP_DEFS: { id: string; title: string; keys: string[] }[] = [
  { id: "settings-login", title: "登录与会话", keys: ["captcha_enabled", "session_idle_minutes"] },
  { id: "settings-account", title: "账号与口令", keys: ["registration_enabled", "password_max_days"] },
  { id: "settings-upload", title: "上传", keys: ["upload_max_mb"] },
];

interface Group {
  id: string;
  title: string;
  rows: Row[];
}

const groups = computed<Group[]>(() => {
  const known = new Set(GROUP_DEFS.flatMap((g) => g.keys));
  const out: Group[] = GROUP_DEFS.map((def) => ({
    id: def.id,
    title: def.title,
    rows: rows.value.filter((r) => def.keys.includes(r.key)),
  }));
  const rest = rows.value.filter((r) => !known.has(r.key));
  /* 未知 key 不静默丢：进「其他」兜底块 */
  if (rest.length > 0) out.push({ id: "settings-other", title: "其他", rows: rest });
  return out;
});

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
  try {
    await api.put("/settings", changes.value);
    await load();
    /* 装配约定「反馈一律 toast」：操作成功走 toast，不再内联文本 */
    toast.success("已保存并即时生效");
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "保存失败");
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

/* 锚点导航走 scrollIntoView：裸 href="#..." 会被 vue-router 当路由
   路径截胡，history 模式下跳到不存在的路由 */
function scrollTo(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}
</script>

<template>
  <main class="settings">
    <UiPageHead
      fluid
      dense
      title="系统设置"
      lead="业务参数修改后即时生效，无需重启；全部变更计入审计。"
    />

    <!-- 内滚范式（裁定五，数值已拍板）：左栏 20% 静止（导航锚点），
         右栏内滚（页面占满壳内容区，壳本身不再滚）。窄屏回落壳滚动。 -->
    <div class="settings__split">
      <nav class="settings__aside" aria-label="设置分区">
        <button
          v-for="group in groups"
          :key="group.id"
          type="button"
          class="settings__nav-link"
          @click="scrollTo(group.id)"
        >
          {{ group.title }}
        </button>
        <button
          v-if="isDemo"
          type="button"
          class="settings__nav-link"
          @click="scrollTo('settings-reset')"
        >演示数据</button>
      </nav>

      <div class="settings__content">
        <template v-for="(group, gi) in groups" :key="group.id">
          <hr v-if="gi > 0" class="settings__divider" />
          <section :id="group.id" class="settings__section">
            <h2>{{ group.title }}</h2>
            <div class="settings__form">
              <template v-for="row in group.rows" :key="row.key">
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
          </section>
        </template>

        <div class="settings__actions">
          <button
            class="btn btn--primary"
            type="button"
            :disabled="saving || dirtyCount === 0"
            @click="save"
          >{{ saving ? "保存中…" : "保存修改" }}</button>
        </div>

        <template v-if="isDemo">
          <hr class="settings__divider" />
          <section id="settings-reset" class="settings__section">
            <h2>演示数据</h2>
            <p class="settings__note">
              一键回到刚安装完的状态：演示期产生的一切（登录记录、消息、参数改动）
              清空，演示口令恢复有效，重新从强制改密开始。交付部署不存在此功能。
            </p>
            <button
              class="btn btn--outline"
              type="button"
              :disabled="resetting"
              @click="resetOpen = true"
            >恢复初始数据…</button>
          </section>
        </template>
      </div>
    </div>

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
/* 内滚范式（裁定五）：页面占满壳内容区（height 100%），左栏 20% 静止，
   右栏内滚（overflow-y auto + pb 48px 底呼吸防末内容贴滚动底）。
   页面自身不再带 padding——页容器间距由壳统一提供（L2）。窄屏回落
   壳滚动（split 转纵向、内滚解除）。 */
.settings {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.settings__split {
  display: flex;
  gap: var(--space-12); /* space-x-12 拍板值（裁定五），48px = space-12 */
  flex: 1;
  min-height: 0;
}
.settings__aside {
  width: 20%;
  flex: none;
  /* 主栏内滚时侧栏天然静止，无需 sticky */
}
.settings__nav-link {
  display: block;
  width: 100%;
  text-align: left;
  padding: var(--space-1) 0;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--fs-ui);
  cursor: pointer;
}
.settings__nav-link:hover {
  color: var(--text-body);
}
.settings__content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding-bottom: 48px; /* shadcn pb-12 拍板值：滚动底呼吸，非兄弟间距 */
}
.settings__section {
  min-width: 0;
}
.settings__note {
  color: var(--text-secondary);
  font-size: var(--fs-sm);
  margin: 0;
}
.settings__form {
  display: grid;
  gap: var(--space-4);
}
.settings__actions {
  /* 操作按钮靠右（装配取向的固定写法） */
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: var(--space-3);
}
.settings__divider {
  border: none;
  border-top: 1px solid var(--border-subtle);
  margin: 0;
}
.settings__reset h2,
.settings__section h2 {
  font-size: 16px;
  /* spacing-allow: 题头方向（title→content = space-2 近），段间节律归 .settings__content gap space-6 */
  margin: 0 0 var(--space-2);
}
@media (max-width: 1023.98px) {
  .settings {
    height: auto;
  }
  .settings__split {
    flex-direction: column;
    gap: var(--space-4);
  }
  .settings__aside {
    width: 100%;
    display: flex;
    gap: var(--space-4);
  }
  .settings__content {
    overflow-y: visible;
    padding-bottom: 0;
  }
}
</style>
