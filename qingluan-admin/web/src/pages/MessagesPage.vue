<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { UiDataTable, UiDrawer, UiIcon, UiModal, UiPageHead, UiTabs, UiTextarea } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 站内信（列表型 · 双视角页签）：收到的 / 我发送的；发送抽屉；
 * 回执弹窗挂在每条已发消息上（行的子视图）。读信抽屉打开即写回执。
 */
const auth = useAuthStore();
const canSend = computed(() => auth.hasPermission("message:send"));

interface MessageRow {
  id: string;
  fromDisplayName?: string;
  text: string;
  sentAt: string | null;
  readAt: string | null;
  recipientCount?: number;
  readCount?: number;
}

/* 表格插槽的 row 是框架的 Record<string, unknown>（行同构数据模型），
   页面行类型收窄走这个出口 —— v3.11.0 起有真类型，垫片时代模板里
   的直接 as 会编译失败 */
function asRow(row: Record<string, unknown>): MessageRow {
  return row as unknown as MessageRow;
}

const box = ref<"received" | "sent">("received");
const rows = ref<MessageRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = 20;
const unread = ref(0);

/* 读信抽屉 */
const readOpen = ref(false);
const reading = ref<MessageRow | null>(null);

/* 发送抽屉 */
const sendOpen = ref(false);
const sending = ref(false);
const sendError = ref("");
const sendText = ref("");
const sendRecipients = ref<string[]>([]);
const directory = ref<{ id: string; displayName: string; username: string }[]>([]);
const directoryAvailable = ref(false);

/* 回执弹窗 */
const receiptsOpen = ref(false);
const receiptsTitle = ref("");
const receiptRead = ref<{ displayName: string; readAt: string }[]>([]);
const receiptUnread = ref<{ displayName: string }[]>([]);

const receivedColumns = [
  { key: "fromDisplayName", label: "发件人" },
  { key: "text", label: "内容" },
  { key: "statusText", label: "状态" },
  { key: "sentAtText", label: "时间" },
  { key: "actions", label: "" },
];
const sentColumns = [
  { key: "text", label: "内容" },
  { key: "receiptText", label: "已读 / 总数" },
  { key: "sentAtText", label: "时间" },
  { key: "actions", label: "" },
];

async function loadBox() {
  const params = new URLSearchParams({ box: box.value, page: String(page.value), size: String(size) });
  const body = await api.get<{ list: MessageRow[]; total: number }>(`/messages?${params}`);
  rows.value = body.list.map((row) => ({
    ...row,
    sentAtText: row.sentAt?.replace("T", " ").slice(0, 16) ?? "",
    statusText: row.readAt ? "已读" : "未读",
    receiptText: `${row.readCount ?? 0} / ${row.recipientCount ?? 0}`,
  }));
  total.value = body.total;
}

async function loadUnread() {
  const result = await api.get<{ count: number }>("/messages/unread-count");
  unread.value = result.count;
}


async function openRead(row: MessageRow) {
  reading.value = await api.get<MessageRow>(`/messages/${row.id}`);
  readOpen.value = true;
  await Promise.all([loadBox(), loadUnread()]);
}

async function openReceipts(row: MessageRow) {
  const result = await api.get<{ read: { displayName: string; readAt: string }[]; unread: { displayName: string }[] }>(
    `/messages/${row.id}/receipts`);
  receiptRead.value = result.read;
  receiptUnread.value = result.unread;
  receiptsTitle.value = `回执名单（已读 ${result.read.length} / 未读 ${result.unread.length}）`;
  receiptsOpen.value = true;
}

async function openSend() {
  sendText.value = "";
  sendRecipients.value = [];
  sendError.value = "";
  sendOpen.value = true;
  // 选人数据源：有 page:user 权限才拿得到用户目录（无权限时收件人为手输，契约缺口待补）
  try {
    const body = await api.get<{ list: { id: string; displayName: string; username: string }[] }>(
      "/users?size=200");
    directory.value = body.list;
    directoryAvailable.value = true;
  } catch {
    directory.value = [];
    directoryAvailable.value = false;
  }
}

async function submitSend() {
  sendError.value = "";
  sending.value = true;
  try {
    const recipientIds = directoryAvailable.value
      ? sendRecipients.value
      : [];
    await api.post("/messages", {
      recipientIds,
      text: sendText.value,
    });
    sendOpen.value = false;
    box.value = "sent";
    page.value = 1;
    await loadBox();
  } catch (e) {
    sendError.value = e instanceof Error ? e.message : "发送失败";
  } finally {
    sending.value = false;
  }
}

async function removeMessage(row: MessageRow) {
  await api.delete(`/messages/${row.id}`);
  await loadBox();
  await loadUnread();
}

onMounted(() => {
  void loadBox();
  void loadUnread();
});
</script>

<template>
  <main class="messages">
    <UiPageHead
      fluid
      dense
      title="站内信"
      lead="收到的 / 我发送的双视角；读信即写回执。"
    >
      <template #actions>
        <button
          v-if="canSend"
          class="btn btn--primary"
          type="button"
          @click="openSend"
        ><UiIcon name="send" :size="16" class="btn__icon" />写消息</button>
      </template>
    </UiPageHead>

    <div class="messages__tabs">
      <UiTabs
        v-model="box"
        :tabs="[
          { id: 'received', label: unread > 0 ? `收到的（${unread} 未读）` : '收到的' },
          { id: 'sent', label: '我发送的' },
        ]"
        label="站内信视角"
      />
    </div>

    <UiDataTable
      framed
      v-if="box === 'received'"
      caption="收到的消息"
      :columns="receivedColumns"
      :data="rows"
      row-key="id"
    >
      <template #cell-text="{ row }">
        <button class="messages__read" type="button" @click="openRead(asRow(row))">
          {{ asRow(row).text.slice(0, 40) }}{{ asRow(row).text.length > 40 ? "…" : "" }}
        </button>
      </template>
      <template #cell-actions="{ row }">
        <button class="messages__action" type="button" @click="removeMessage(asRow(row))">删除</button>
      </template>
    </UiDataTable>

    <UiDataTable
      framed
      v-else
      caption="我发送的消息"
      :columns="sentColumns"
      :data="rows"
      row-key="id"
    >
      <template #cell-text="{ row }">
        <button class="messages__read" type="button" @click="openReceipts(asRow(row))">
          {{ asRow(row).text.slice(0, 40) }}{{ asRow(row).text.length > 40 ? "…" : "" }}
        </button>
      </template>
    </UiDataTable>


    <!-- 读信抽屉 -->
    <UiDrawer v-model:open="readOpen" title="消息详情" side="right">
      <template v-if="reading">
        <p class="messages__meta">来自：{{ reading.fromDisplayName }}</p>
        <p class="messages__meta">时间：{{ reading.sentAt }}</p>
        <hr class="messages__divider" />
        <p class="messages__text">{{ reading.text }}</p>
      </template>
    </UiDrawer>

    <!-- 发送抽屉 -->
    <UiDrawer v-model:open="sendOpen" title="写消息" side="right">
      <div class="messages__send">
        <UiTextarea
          v-model="sendText"
          label="消息内容"
          :rows="6"
          placeholder="纯文本，最多 5000 字"
        />
        <p v-if="directoryAvailable" class="messages__meta">选择收件人（可多选）：</p>
        <div v-if="directoryAvailable" class="messages__recipients">
          <label v-for="person in directory" :key="person.id" class="messages__recipient">
            <input v-model="sendRecipients" type="checkbox" :value="person.id" />
            {{ person.displayName }}（{{ person.username }}）
          </label>
        </div>
        <p v-else class="messages__meta">
          当前账号无用户目录权限，暂不能选收件人；联系人管理员代发或申请权限。
        </p>
        <p v-if="sendError" class="messages__error" role="alert">{{ sendError }}</p>
      </div>
      <template #footer>
        <button class="btn btn--outline" type="button" @click="sendOpen = false">取消</button>
        <button
          class="btn btn--primary"
          type="button"
          :disabled="sending || !directoryAvailable"
          @click="submitSend"
        >{{ sending ? "发送中…" : "发送" }}</button>
      </template>
    </UiDrawer>

    <!-- 回执弹窗（挂在每条已发消息上） -->
    <UiModal v-model:open="receiptsOpen" :title="receiptsTitle" ok-text="关闭" hide-cancel>
      <h4 class="messages__receipt-title">已读（{{ receiptRead.length }}）</h4>
      <ul class="messages__receipt-list">
        <li v-for="item in receiptRead" :key="item.displayName">
          {{ item.displayName }}<span class="messages__meta">（{{ item.readAt }}）</span>
        </li>
        <li v-if="!receiptRead.length">暂无</li>
      </ul>
      <h4 class="messages__receipt-title">未读（{{ receiptUnread.length }}）</h4>
      <ul class="messages__receipt-list">
        <li v-for="item in receiptUnread" :key="item.displayName">{{ item.displayName }}</li>
        <li v-if="!receiptUnread.length">暂无</li>
      </ul>
    </UiModal>
  </main>
</template>

<style scoped>
.messages {
  padding: 24px;
}
.messages__tabs {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.messages__spacer {
  flex: 1;
}
.messages__read,
.messages__action {
  border: none;
  background: transparent;
  color: var(--color-primary, var(--color-primary));
  cursor: pointer;
  padding: 2px 4px;
  font-size: 13px;
  text-align: left;
}
.messages__meta {
  color: var(--text-secondary, var(--text-secondary));
  font-size: 13px;
}
.messages__divider {
  border: none;
  border-top: 1px solid var(--border, var(--border-subtle));
}
.messages__text {
  white-space: pre-wrap;
}
.messages__send {
  display: grid;
  gap: 12px;
}
.messages__recipients {
  max-height: 260px;
  overflow: auto;
  border: 1px solid var(--border, var(--border-subtle));
  border-radius: 8px;
  padding: 8px;
  display: grid;
  gap: 6px;
}
.messages__recipient {
  font-size: 13px;
}
.messages__error {
  color: var(--color-danger, var(--color-error-main));
  font-size: 13px;
  margin: 0;
}
.messages__receipt-title {
  font-size: 14px;
  margin: 12px 0 6px;
}
.messages__receipt-list {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 13px;
  display: grid;
  gap: 4px;
}
</style>
