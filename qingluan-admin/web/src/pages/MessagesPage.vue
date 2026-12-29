<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import {
  UiCountBadge, UiDataTable, UiDrawer, UiEmpty, UiIconButton, UiIcon, UiInput, UiModal, UiPagination, UiSegmented, UiSkeleton, UiTextarea, UiTree, useToast,
} from "ui-standards";
import type { TreeItem } from "ui-standards";
import { api, ApiError } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 站内信（列表型 · 双视角）：收到的 / 我发送的（分段控件槽+滑钮切换）；
 * 写消息抽屉三块铺满高度（消息内容 / 附件 ≤5 / 发送对象——部门树
 * 选人，勾选跨部门累积）；消息详情居中 Modal（打开即写强制回执），
 * 内容文字 hover 品牌色提示可点。选人目录接口与 page:user 解耦：
 * 能发信（message:send）就能选人，不需要用户管理权限。
 */
const auth = useAuthStore();
const toast = useToast();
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

interface AttachmentRef {
  id: string;
  name: string;
  size: number;
  contentType?: string;
}

interface MessageDetail extends MessageRow {
  fromDisplayName: string;
  attachments: AttachmentRef[];
}

/* 表格插槽的 row 是框架的 Record<string, unknown>（行同构数据模型），
   页面行类型收窄走这个出口 —— v3.11.0 起有真类型，垫片时代模板里
   的直接 as 会编译失败 */
function asRow(row: Record<string, unknown>): MessageRow {
  return row as unknown as MessageRow;
}

const box = ref<"received" | "sent">("received");
/* 视角切换必须重新拉数据：v-model 只换模板分支，表格还挂着上一个视角的行 */
const renderedBox = ref<"received" | "sent">("received");
watch(box, (v) => {
  page.value = 1;
  /* ⚠️ 表格换模板是同步重活，与滑块飞行同帧执行会吃掉全部过渡帧
     （实测主线程被堵 ~900ms，滑块瞬跳、滑动动效肉眼不可见）——
     原方案是硬等 900ms；改为数据先行：滑块照飞（动效纯视觉），
     数据到达即上屏（快数据毫秒级返回不再陪等） */
  renderedBox.value = v;
  void loadBox();
});
const rows = ref<MessageRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(20);
const unread = ref(0);
/* 骨架延迟显形：300ms 内出内容直接换（骨架一闪而过很难看），
   慢网 300ms 后骨架顶上——users 页同款 */
const loading = ref(false);
const skeletonShown = ref(false);
let skeletonTimer: number | undefined;
watch(loading, (v) => {
  window.clearTimeout(skeletonTimer);
  if (v) {
    skeletonTimer = window.setTimeout(() => (skeletonShown.value = true), 300);
  } else {
    skeletonShown.value = false;
  }
}, { immediate: true });

/* 选项数组必须是稳定引用（提到组件外）：内联字面量每次父组件重渲染
   都是新数组，UiSegmented 的 options 深度侦听会触发 jump-cut（move(false)
   跳切）——把刚起步的滑块飞行动画直接掐死（走查实测 2026-12-17） */
const BOX_OPTIONS = [
  { value: "received", label: "收到的" },
  { value: "sent", label: "我发送的" },
];

/* 读信弹窗（打开即写强制回执；详情含附件下载） */
const readOpen = ref(false);
const reading = ref<MessageDetail | null>(null);

/* 发送抽屉 */
const sendOpen = ref(false);
const sending = ref(false);
const sendError = ref("");
const sendText = ref("");
const sendRecipients = ref<string[]>([]);
const sendAttachments = ref<AttachmentRef[]>([]);
const attaching = ref(false);
const MAX_ATTACHMENTS = 5;

/* 回执弹窗 */
const receiptsOpen = ref(false);
const receiptsTitle = ref("");
const receiptRead = ref<{ displayName: string; readAt: string }[]>([]);
const receiptUnread = ref<{ displayName: string }[]>([]);
/* message 块：原文 / 时间 / 附件——发件人核对「自己发了什么」的三段式第一二段 */
const receiptMessage = ref<{
  text: string;
  sentAt: string;
  attachments: { id: string; name: string; size: number }[];
} | null>(null);

/* 发送对象：部门树 + 各部门直属人员（目录接口与 page:user 解耦） */
interface DirectoryUser {
  id: string;
  displayName: string;
  username: string;
}
interface DirectoryDept {
  id: string;
  name: string;
  users: DirectoryUser[];
  children: DirectoryDept[];
}

const depts = ref<DirectoryDept[]>([]);
const selectedDept = ref<string | null>(null);
const directoryLoading = ref(false);
const uploadLimitMb = ref(0);

const ALL_DEPT = "__all";

function collectUsers(dept: DirectoryDept): DirectoryUser[] {
  const own = dept.users ?? [];
  const fromChildren = (dept.children ?? []).flatMap(collectUsers);
  return [...own, ...fromChildren];
}

const allUsers = computed(() => depts.value.flatMap(collectUsers));
const userIdSet = computed(() => new Set(allUsers.value.map((u) => u.id)));
/** 人员叶子 → 所属部门（点叶子时归位） */
const leafOwner = computed(() => {
  const map = new Map<string, string>();
  const walk = (nodes: DirectoryDept[], deptId: string) => {
    for (const dept of nodes) {
      for (const u of dept.users ?? []) map.set(u.id, dept.id);
      walk(dept.children ?? [], dept.id);
    }
  };
  walk(depts.value, "");
  return map;
});

function findDept(nodes: DirectoryDept[], id: string): DirectoryDept | null {
  for (const dept of nodes) {
    if (dept.id === id) return dept;
    const hit = findDept(dept.children ?? [], id);
    if (hit) return hit;
  }
  return null;
}

function collectUsersById(deptId: string): DirectoryUser[] {
  const dept = findDept(depts.value, deptId);
  return dept ? collectUsers(dept) : [];
}

const directoryTreeItems = computed<TreeItem[]>(() => {
  const build = (nodes: DirectoryDept[]): TreeItem[] =>
    nodes
      .map((dept) => {
        const childDepts = build(dept.children ?? []);
        const userLeaves: TreeItem[] = (dept.users ?? []).map((u) => ({
          id: u.id,
          label: `${u.displayName}（${u.username}）`,
        }));
        const item: TreeItem = { id: dept.id, label: dept.name };
        const children = [...childDepts, ...userLeaves];
        if (children.length) item.children = children;
        return item;
      })
      .filter((item) => item.children?.length);
  return [
    {
      id: ALL_DEPT,
      label: "全部部门",
      children: build(depts.value),
    },
  ];
});

const visibleUsers = computed<DirectoryUser[]>(() => {
  if (!selectedDept.value || selectedDept.value === ALL_DEPT) return allUsers.value;
  return collectUsersById(selectedDept.value);
});

/** 树勾选（UiTree 级联会带回部门键）→ 只留人员键进收件集合 */
/** 树选中归一化：点人员叶子 = 选中其所属部门（面板显示该部门全部人） */
function onTreeSelected(key: string | number | null): void {
  if (key === null) return;
  const keyStr = String(key);
  selectedDept.value = leafOwner.value.get(keyStr) ?? keyStr;
}

function onTreeChecked(keys: (string | number)[]): void {
  sendRecipients.value = keys.map(String).filter((key) => userIdSet.value.has(key));
}

function toggleUser(id: string): void {
  const next = new Set(sendRecipients.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  sendRecipients.value = [...next];
}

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
];

async function loadBox() {
  loading.value = true;
  try {
    const params = new URLSearchParams({ box: box.value, page: String(page.value), size: String(size.value) });
    const body = await api.get<{ list: MessageRow[]; total: number }>(`/messages?${params}`);
    rows.value = body.list.map((row) => ({
      ...row,
      sentAtText: row.sentAt?.replace("T", " ").slice(0, 16) ?? "",
      statusText: row.readAt ? "已读" : "未读",
      receiptText: `${row.readCount ?? 0} / ${row.recipientCount ?? 0}`,
    }));
    total.value = body.total;
  } catch (e) {
    /* 加载失败必须提示——静默会把失败渲染成「真没有」空态（users 页同款兜底） */
    toast.error(e instanceof ApiError ? e.message : "站内信加载失败");
  } finally {
    loading.value = false;
  }
}

async function loadUnread() {
  /* 未读数是次级指标：与 loadBox 同根因的失败不双弹提示（列表失败已提示），
     单独失败静默保留旧值——徽标短暂偏旧可接受，不当成数据丢失 */
  try {
    const result = await api.get<{ count: number }>("/messages/unread-count");
    unread.value = result.count;
  } catch {
    /* 保留旧值 */
  }
}

async function openRead(row: MessageRow) {
  reading.value = await api.get<MessageDetail>(`/messages/${row.id}`);
  readOpen.value = true;
  await Promise.all([loadBox(), loadUnread()]);
}

async function openReceipts(row: MessageRow) {
  try {
    const result = await api.get<{
      message: { text: string; sentAt: string; attachments: { id: string; name: string; size: number }[] };
      read: { displayName: string; readAt: string }[];
      unread: { displayName: string }[];
    }>(`/messages/${row.id}/receipts`);
    receiptMessage.value = result.message;
    receiptRead.value = result.read;
    receiptUnread.value = result.unread;
    receiptsTitle.value = `消息详情（已读 ${result.read.length} / 未读 ${result.unread.length}）`;
    receiptsOpen.value = true;
  } catch (e) {
    /* 装配约定「反馈一律 toast」：静默吞错的表现为「点了没反应」 */
    toast.error(e instanceof Error ? e.message : "回执加载失败");
  }
}

let limitLoaded = false;
async function loadUploadLimit() {
  if (limitLoaded) return;
  limitLoaded = true;
  try {
    const body = await api.get<{ settingsOverview: Record<string, { value: string }> }>("/dashboard/summary");
    const mb = Number(body.settingsOverview?.upload_max_mb?.value);
    if (!Number.isNaN(mb) && mb > 0) uploadLimitMb.value = mb;
  } catch {
    /* 拉不到就保持占位文案；服务端拒绝错误里仍带数值兜底 */
  }
}

async function openSend() {
  sendText.value = "";
  sendRecipients.value = [];
  sendAttachments.value = [];
  sendError.value = "";
  sendOpen.value = true;
  void loadDirectory();
  void loadUploadLimit();
}

async function loadDirectory() {
  directoryLoading.value = true;
  try {
    const body = await api.get<{ depts: DirectoryDept[] }>("/messages/directory");
    depts.value = body.depts;
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "通讯录加载失败");
  } finally {
    directoryLoading.value = false;
  }
}

/* 附件：上传底盘拿 id，随消息提交（服务端校验 ≤5）。
   类型白名单在后端（jpg/jpeg/png/gif/pdf/txt/md/zip/xlsx/docx），
   上传口用 accept 预过滤 + 失败透传后端原话（类型不符这类要说出原因）。 */
const ATTACH_ACCEPT = ".jpg,.jpeg,.png,.gif,.pdf,.txt,.md,.zip,.xlsx,.docx";

async function onFilesChosen(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement;
  sendError.value = "";
  if (!input.files?.length) return;
  attaching.value = true;
  try {
    for (const file of input.files) {
      if (sendAttachments.value.length >= MAX_ATTACHMENTS) {
        sendError.value = `附件最多 ${MAX_ATTACHMENTS} 个`;
        break;
      }
      const form = new FormData();
      form.append("file", file);
      const ref = await api.postForm<{ id: string; name: string; size: number }>("/files", form);
      sendAttachments.value = [...sendAttachments.value, ref];
    }
  } catch (err) {
    sendError.value = err instanceof Error ? err.message : "附件上传失败，请重试";
  } finally {
    attaching.value = false;
    input.value = "";
  }
}

function removeAttachment(id: string): void {
  sendAttachments.value = sendAttachments.value.filter((a) => a.id !== id);
}

function fmtSize(n: number): string {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

async function downloadAttachment(a: AttachmentRef): Promise<void> {
  await api.download(`/files/${a.id}`, a.name);
}

async function submitSend() {
  sendError.value = "";
  sending.value = true;
  try {
    await api.post("/messages", {
      text: sendText.value,
      recipientIds: sendRecipients.value,
      attachmentIds: sendAttachments.value.map((a) => a.id),
    });
    sendOpen.value = false;
    box.value = "sent";
    page.value = 1;
    await Promise.all([loadBox(), loadUnread()]);
  } catch (e) {
    sendError.value = e instanceof Error ? e.message : "发送失败";
  } finally {
    sending.value = false;
  }
}

async function removeMessage(row: MessageRow) {
  await api.delete(`/messages/${row.id}`);
  await Promise.all([loadBox(), loadUnread()]);
}

/* 删除二次确认：删了收件人就看不了，先问再动 */
const deleteConfirmOpen = ref(false);
const deleteTarget = ref<MessageRow | null>(null);
const deleting = ref(false);

function askRemove(row: MessageRow) {
  deleteTarget.value = row;
  deleteConfirmOpen.value = true;
}

async function confirmRemove() {
  if (!deleteTarget.value) {
    return;
  }
  deleting.value = true;
  try {
    await removeMessage(deleteTarget.value);
    deleteConfirmOpen.value = false;
    deleteTarget.value = null;
  } finally {
    deleting.value = false;
  }
}

onMounted(() => {
  void loadBox();
  void loadUnread();
});

/* 空态判定：双视角共用（0 条即空；demo 数据稀疏时常态出现） */
const isEmpty = computed(() => !loading.value && rows.value.length === 0);
</script>

<template>
  <main class="messages">
    <!-- 工具行通栏（users 页同款）：左=视角分段，右=主操作写消息。
         原写消息独占一行清退（页头到表格的空心带由此而来） -->
    <div class="messages__toolbar">
      <UiSegmented
        v-model="box"
        :options="BOX_OPTIONS"
        label="站内信视角"
      >
        <!-- 未读数 = 文字右上角红点角标（铃铛同形态），不再拼括号文字；
             0 条不渲染。插槽只是开了个口子，角标本体是小圆点 -->
        <template #option="{ option }">
          <span class="segmented__label">
            {{ option.label }}
            <UiCountBadge v-if="option.value === 'received' && unread > 0" dot class="messages__dot-pos" />
          </span>
        </template>
      </UiSegmented>
      <span class="messages__spacer" aria-hidden="true"></span>
      <button
        v-if="canSend"
        class="btn btn--primary"
        type="button"
        @click="openSend"
      ><UiIcon name="send" :size="16" class="btn__icon" />写消息</button>
    </div>

    <UiDataTable
      framed
      v-if="renderedBox === 'received'"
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
        <UiIconButton
          icon="trash"
          label="删除"
          size="sm"
          tone="danger"
          @click="askRemove(asRow(row))"
        />
      </template>
      <template #empty>
        <UiEmpty
          icon="send"
          title="还没有收到消息"
          desc="有人给你发站内信时，会出现在这里"
        />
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
      <template #empty>
        <UiEmpty
          icon="send"
          title="还没有发送过消息"
          desc="点右上角「写消息」，选好对象就能发"
        >
          <template v-if="canSend" #action>
            <button class="btn btn--primary btn--sm" type="button" @click="openSend">
              <UiIcon name="send" :size="16" class="btn__icon" />写一条消息
            </button>
          </template>
        </UiEmpty>
      </template>
    </UiDataTable>

    <!-- 翻页（双视角共用一份数据状态）：复杂格式（页码 + 每页条数 + 跳页），
         表格下方居右；always = 单页时保留「每页条数」选择器 -->
    <div class="messages__pager">
      <span class="messages__pager-total">共 {{ total }} 条</span>
      <UiPagination
        v-model:page="page"
        v-model:page-size="size"
        :page-sizes="[10, 20, 50]"
        :total-pages="Math.max(1, Math.ceil(total / size))"
        show-jump
        always
        label="站内信分页"
        @update:page="() => void loadBox()"
        @update:page-size="() => { page = 1; void loadBox(); }"
      />
    </div>

    <!-- 消息详情：居中 Modal（正对内容平视），打开即写强制回执 -->
    <UiModal v-model:open="readOpen" title="消息详情" size="md" ok-text="关闭" cancel-text="">
      <template v-if="reading">
        <div class="messages__detail">
          <p class="messages__detail-meta">
            来自：{{ reading.fromDisplayName }} · {{ (reading.sentAt ?? "").replace("T", " ").slice(0, 16) }}
          </p>
          <hr class="messages__divider" />
          <p class="messages__text">{{ reading.text }}</p>
          <template v-if="reading.attachments?.length">
            <div class="messages__attach">
              <h4 class="messages__attach-title">附件（{{ reading.attachments.length }}）</h4>
              <ul class="messages__attach-list">
                <li v-for="a in reading.attachments" :key="a.id">
                  <button class="messages__file" type="button" @click="downloadAttachment(a)">
                    <UiIcon name="paperclip" :size="16" />
                    <span>{{ a.name }}</span>
                    <span class="messages__meta">{{ fmtSize(a.size) }}</span>
                  </button>
                </li>
              </ul>
            </div>
          </template>
        </div>
      </template>
    </UiModal>

    <!-- 写消息抽屉：三块铺满高度（消息内容 / 附件 / 发送对象） -->
    <UiDrawer v-model:open="sendOpen" title="写消息" side="right" size="xl">
      <div class="messages__send">
        <section class="messages__block">
          <p class="messages__block-title">消息内容</p>
          <UiTextarea
            v-model="sendText"
            :rows="5"
            placeholder="纯文本，最多 5000 字"
          />
        </section>

        <section class="messages__block">
          <p class="messages__block-title">附件（{{ sendAttachments.length }}/{{ MAX_ATTACHMENTS }}）</p>
          <ul v-if="sendAttachments.length" class="messages__filelist">
            <li v-for="a in sendAttachments" :key="a.id" class="messages__filelist-row">
              <UiIcon name="paperclip" :size="16" />
              <span class="messages__filelist-name">{{ a.name }}</span>
              <span class="messages__meta">{{ fmtSize(a.size) }}</span>
              <UiIconButton icon="trash" label="移除附件" size="sm" @click="removeAttachment(a.id)" />
            </li>
          </ul>
          <label class="messages__upload">
            <input type="file" multiple hidden :accept="ATTACH_ACCEPT" @change="onFilesChosen" />
            <UiIcon name="paperclip" :size="16" />
            {{ attaching ? "上传中…" : "添加附件" }}
          </label>
          <p class="messages__hint">支持 jpg / png / gif / pdf / txt / md / zip / xlsx / docx<template v-if="uploadLimitMb">，单个 ≤ {{ uploadLimitMb }} MB</template></p>
        </section>

        <section class="messages__block messages__block--recipients">
          <p class="messages__block-title">发送对象（已选 {{ sendRecipients.length }} 人）</p>
          <div class="messages__picker">
            <div class="messages__picker-tree">
              <UiTree
                :items="directoryTreeItems"
                :selected="selectedDept"
                checkable
                :checked="[...sendRecipients]"
                label="部门树"
                @update:selected="onTreeSelected"
                @update:checked="onTreeChecked"
              />
            </div>
            <div class="messages__picker-users">
              <label v-for="u in visibleUsers" :key="u.id" class="choice messages__recipient">
                <input
                  class="choice__input"
                  type="checkbox"
                  :checked="sendRecipients.includes(u.id)"
                  @change="toggleUser(u.id)"
                />
                <span class="choice__mark" aria-hidden="true"></span>
                <span class="choice__text">{{ u.displayName }}<span class="messages__meta">（{{ u.username }}）</span></span>
              </label>
              <p v-if="!visibleUsers.length" class="messages__meta">该部门暂无人员</p>
            </div>
          </div>
        </section>

        <p v-if="sendError" class="messages__error" role="alert">{{ sendError }}</p>
      </div>
      <template #footer>
        <button class="btn btn--outline" type="button" @click="sendOpen = false">取消</button>
        <button
          class="btn btn--primary"
          type="button"
          :disabled="sending || attaching || !sendText || !sendRecipients.length"
          @click="submitSend"
        >{{ sending ? "发送中…" : "发送" }}</button>
      </template>
    </UiDrawer>

    <!-- 回执弹窗（挂在每条已发消息上） -->
    <UiModal v-model:open="receiptsOpen" :title="receiptsTitle" ok-text="关闭" cancel-text="">
      <!-- 三段式：信息内容 / 附件列表 / 回执名单，段间分割线明确切分
           ——发件人一次看全「发了什么 + 谁看了」（走查裁定 2026-12-16） -->
      <template v-if="receiptMessage">
        <div class="messages__receipts">
          <p class="messages__detail-meta">发送于 {{ (receiptMessage.sentAt ?? "").replace("T", " ").slice(0, 16) }}</p>
          <hr class="messages__divider" />
          <p class="messages__text">{{ receiptMessage.text }}</p>
          <template v-if="receiptMessage.attachments?.length">
            <div class="messages__attach">
              <h4 class="messages__attach-title">附件（{{ receiptMessage.attachments.length }}）</h4>
              <ul class="messages__attach-list">
                <li v-for="a in receiptMessage.attachments" :key="a.id">
                  <button class="messages__file" type="button" @click="downloadAttachment(a)">
                    <UiIcon name="paperclip" :size="16" />
                    <span>{{ a.name }}</span>
                    <span class="messages__meta">{{ fmtSize(a.size) }}</span>
                  </button>
                </li>
              </ul>
            </div>
          </template>
          <p v-else class="messages__meta">无附件</p>
          <hr class="messages__divider" />
          <div class="messages__receipt-group">
            <h4 class="messages__receipt-title">已读（{{ receiptRead.length }}）</h4>
            <div class="messages__receipt-chips">
              <span
                v-for="item in receiptRead"
                :key="item.displayName"
                class="messages__receipt-chip"
                :title="'已读于 ' + (item.readAt ?? '').replace('T', ' ').slice(0, 16)"
              >{{ item.displayName }}</span>
              <span v-if="!receiptRead.length" class="messages__meta">暂无</span>
            </div>
          </div>
          <div class="messages__receipt-group">
            <h4 class="messages__receipt-title">未读（{{ receiptUnread.length }}）</h4>
            <div class="messages__receipt-chips">
              <span
                v-for="item in receiptUnread"
                :key="item.displayName"
                class="messages__receipt-chip messages__receipt-chip--unread"
              >{{ item.displayName }}</span>
              <span v-if="!receiptUnread.length" class="messages__meta">暂无</span>
            </div>
          </div>
        </div>
      </template>
    </UiModal>

    <!-- 删除二次确认：误触代价 = 收件人不可再查看 -->
    <UiModal
      v-model:open="deleteConfirmOpen"
      title="删除消息"
      size="sm"
      ok-text="删除"
      ok-type="danger"
      :ok-loading="deleting"
      @ok="confirmRemove"
    >
      <p>删除后收件人将无法再查看这条消息。确定删除吗？</p>
    </UiModal>
  </main>
</template>

<style scoped>
.messages {
  /* 三级间距制 L3：块间节奏走容器 gap，不用 margin。容器 padding
     归壳层（shell__content 四边 48），页面根不再自带。 */
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.messages__spacer {
  flex: 1;
}
/* 工具行通栏（users 页同款）：左=视角分段，右=主操作写消息 */
.messages__toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
/* 未读红点角标：叠在分段文字右上角（铃铛同形态）。segmented__label
   是框架组件内部元素，页面作用域要 :deep 才命中 */
.messages__tabs :deep(.segmented__label) {
  position: relative;
}
.messages__dot-pos {
  /* 定位归装配层；视觉（大小/底色/圆角）全交 UiCountBadge dot ——
     v3.13.1 收编手搓红点（装配层不再自造点样式） */
  position: absolute;
  top: -3px;
  right: -9px;
}

/* 读信文字：hover 品牌色提示可点（触发不明显 → 光标语义补足） */
.messages__read {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  color: var(--text-body);
  cursor: pointer;
  text-align: left;
}
.messages__read:hover {
  color: var(--text-brand);
}

.messages__action {
  border: 0;
  background: none;
  padding: 0;
  color: var(--text-secondary);
  cursor: pointer;
}
.messages__action:hover {
  color: var(--color-error-text);
}
.messages__meta {
  color: var(--text-secondary);
  font-size: var(--fs-sm);
}
.messages__divider {
  border: 0;
  border-top: var(--border-width) solid var(--border-subtle);
  /* 上下间距由父栈 gap 负责——全站 reset 清掉了 hr 默认边距，
     自己补 margin 会与容器 gap 叠加成双倍 */
  margin: 0;
}
.messages__text {
  white-space: pre-wrap;
  word-break: break-word;
}

.messages__send {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.messages__block {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.messages__block--recipients {
  flex: 1;
  min-height: 0;
}
.messages__hint {
  color: var(--text-faint);
  font-size: var(--fs-sm);
}
.messages__block-title {
  margin: 0;
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  color: var(--text-secondary);
}
.messages__upload {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: var(--border-width) dashed var(--border-subtle);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: var(--fs-ui);
}
.messages__upload:hover {
  color: var(--text-body);
  border-color: var(--border-default);
}
.messages__filelist {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.messages__filelist-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-ui);
}

/* 选人：左树右名单。去盒改线（shadcn 扁平分隔）：竖分割线贯通
   上下（上接标题横线、下沿到底部边沿），横线贯通左右——因此
   分割线容器不带 gap 与内边距，内边距全部收进各栏内部。 */
.messages__picker {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(140px, 2fr) minmax(0, 3fr);
  border-top: var(--border-width) solid var(--border-subtle);
}
.messages__picker-tree {
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-3) var(--space-2) var(--space-3) 0;
}
.messages__picker-users {
  min-height: 0;
  overflow-y: auto;
  border-left: var(--border-width) solid var(--border-subtle);
  padding: var(--space-3) 0 var(--space-3) var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.messages__recipient {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-ui);
  color: var(--text-body);
  cursor: pointer;
}
.messages__error {
  color: var(--color-error-text);
  font-size: var(--fs-ui);
}
.messages__receipt-title {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
/* 回执 chip 流：成排小胶囊代替一人一行——人多时流式换行 + 限高滚动，
   弹窗高度恒定（走查裁定 2026-12-16：chip 流方案 A） */
.messages__receipt-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  max-height: 180px;
  overflow-y: auto;
}
.messages__receipt-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  background: var(--surface-subtle);
  color: var(--text-secondary);
  font-size: var(--fs-sm);
}
.messages__receipt-chip--unread::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--badge-count-bg);
}
.messages__receipt-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

/* 翻页条两段式：总数居左、控件居右（四页统一口径） */
.messages__pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
.messages__pager-total {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}

/* 消息详情 Modal */
/* 弹窗内页面自有栈：UiModal 的 body 是框架所有，间距归页面包一层管 */
.messages__detail,
.messages__receipts {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.messages__attach,
.messages__receipt-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.messages__detail-meta {
  /* 元信息刻意弱化：muted 档 + 小一号——「想看能看清，不注意看不到」
     （走查裁定 2026-12-17）；发送时间与收件视角的「来自」行同用此档 */
  color: var(--text-muted);
  font-size: var(--fs-sm);
}
.messages__attach-title {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.messages__attach-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.messages__file {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  border: 0;
  background: none;
  padding: 0;
  color: var(--text-body);
  font-size: var(--fs-ui);
  cursor: pointer;
}
.messages__file:hover {
  color: var(--text-brand);
}
</style>

<style>
/* UiDrawer 根节点是 <Teleport to="body">：传送出去的根不继承本页的
   作用域 id，scoped :deep 写得再对也匹配不上抽屉体（规则在场、选择器
   不命中）。这里用全局规则 + :has 锚定：只命中装着选人区的那个抽屉
   体，去掉体底内边距，让选人区竖分割线直落页脚上沿——各栏内边距
   收在各栏内部，线与线相接。 */
.drawer__body:has(.messages__picker) {
  padding-bottom: 0;
}

</style>
