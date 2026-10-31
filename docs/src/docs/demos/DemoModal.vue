<template>
  <!-- 触发按钮：每个形式都从「点一下」开始，否则页面上什么都看不见 -->
  <div class="cdemo__row cdemo__row--inline">
    <button class="btn btn--primary" type="button" @click="open = true">
      {{ triggerText }}
    </button>
    <span v-if="hintText" class="mdemo__hint">{{ hintText }}</span>
  </div>

  <!-- ① 确认：最小用法。不可逆操作用 danger + ok-type -->
  <UiModal
    v-if="variant === 'confirm'"
    v-model:open="open"
    title="删除这条记录？"
    description="删除后无法恢复，相关联的 3 条附件会一起移除。"
    ok-text="删除"
    ok-type="danger"
    :before-close="closeConfirm"
  >
    记录「2026-10 采购单」将从列表中永久移除。
  </UiModal>

  <!-- ② 表单：字段、校验、提交。确定按钮不自动关闭，
       提交成功后由这里置 open = false -->
  <UiModal
    v-else-if="variant === 'form'"
    v-model:open="open"
    title="新建联系人"
    description="填写后保存到当前客户的联系人列表。"
    size="md"
    ok-text="保存"
    cancel-text="取消"
    :ok-loading="saving"
    initial-focus="#contact-name"
    @ok="submitForm"
  >
    <UiInput
      id="contact-name"
      v-model="form.name"
      label="姓名"
      required
      placeholder="请输入姓名"
      :error="errors.name"
    />
    <div style="margin-top: var(--space-4)">
      <UiInput
        v-model="form.phone"
        label="手机号"
        type="tel"
        required
        placeholder="11 位手机号"
        :error="errors.phone"
      />
    </div>
    <div style="margin-top: var(--space-4)">
      <UiSelect
        v-model="form.role"
        label="角色"
        :options="ROLE_OPTIONS"
        placeholder="请选择角色"
      />
    </div>
    <div style="margin-top: var(--space-4)">
      <UiTextarea v-model="form.note" label="备注" optional :rows="3" placeholder="选填" />
    </div>
    <p v-if="submitFailed" class="mdemo__hint mdemo__hint--error" style="margin-top: var(--space-4)">
      保存失败：{{ submitFailed }}。修改后可以再次提交。
    </p>
  </UiModal>

  <!-- ③ 异步提交：按钮转圈，期间 Esc / 遮罩 / X / 取消全部失效 -->
  <UiModal
    v-else-if="variant === 'loading'"
    v-model:open="open"
    title="发布这份规范？"
    description="发布后所有使用方都能看到这一版。"
    ok-text="确认发布"
    :ok-loading="saving"
    @ok="fakeSubmit"
  >
    <p class="sub">点「确认发布」后会模拟一次 1.2 秒的请求。请求期间试试按 Esc、
      点遮罩、点右上角 X —— 都不会关。</p>
  </UiModal>

  <!-- ④ 长内容：头部与底部固定，中间独立滚动，滚到底不带动页面 -->
  <UiModal
    v-else-if="variant === 'long'"
    v-model:open="open"
    title="服务条款"
    description="滚动区只看这一块，头部和底部始终可见。"
    size="lg"
    ok-text="我已阅读"
    cancel-text="关闭"
  >
    <p v-for="n in 18" :key="n" class="sub" style="margin-bottom: var(--space-3)">
      {{ n }}. 这是第 {{ n }} 段条款正文，用来把内容撑到需要滚动的高度。
      正文区独立滚动，头部标题和底部按钮不会跟着滚走。
    </p>
  </UiModal>

  <!-- ⑤ 尺寸四档 -->
  <UiModal
    v-else-if="variant.startsWith('size-')"
    v-model:open="open"
    :title="`尺寸 ${variant.slice(5)}`"
    :size="(variant.slice(5) as ModalSize)"
    ok-text="知道了"
  >
    <p class="sub">{{ SIZE_NOTE[variant.slice(5)] }}</p>
    <p class="sub" style="margin-top: var(--space-3)">
      拖动浏览器窗口或缩小视口，可以看到窄屏下它会贴到底部、从下往上滑出。
    </p>
  </UiModal>

  <!-- ⑥ 嵌套：弹窗里再开一层，最多两层 -->
  <UiModal
    v-else-if="variant === 'nested'"
    v-model:open="open"
    title="选择负责人"
    description="点「浏览全部成员」会打开第二层弹窗。"
    ok-text="确定"
  >
    <UiInput v-model="picked" label="负责人" placeholder="点下面的按钮挑选" />
    <div class="cdemo__row cdemo__row--inline" style="margin-top: var(--space-4)">
      <button class="btn btn--outline btn--sm" type="button" @click="inner = true">
        浏览全部成员
      </button>
    </div>

    <UiModal v-model:open="inner" title="成员列表" size="sm" ok-text="关闭" @ok="inner = false">
      <div class="mdemo__members">
        <button
          v-for="member in MEMBERS"
          :key="member"
          class="btn btn--outline btn--sm"
          type="button"
          @click="pickMember(member)"
        >{{ member }}</button>
      </div>
    </UiModal>
  </UiModal>

  <!-- ⑦ 标题插槽：用 #title 替换默认标题，放图标与状态徽章 -->
  <UiModal
    v-else-if="variant === 'title-slot'"
    v-model:open="open"
    ok-text="我已知晓"
    cancel-text="取消"
  >
    <template #title>
      <span class="dialog-title">
        <UiIcon name="alert-triangle" :size="20" />
        <span>删除这条记录？</span>
        <span class="tag tag--error">不可恢复</span>
      </span>
    </template>
    记录「2026-10 采购单」将从列表中永久移除，相关联的 3 条附件会一起删除。
  </UiModal>

  <!-- ⑧ 自定义底部：整块替换，但 ok-loading 仍然锁住所有关闭途径 -->
  <UiModal
    v-else-if="variant === 'footer-slot'"
    v-model:open="open"
    title="调整配额"
    description="三个操作的主次由底部自己排：保存实心、重置描边、稍后设置是文字按钮。"
    :ok-loading="saving"
  >
    <UiInput v-model="quota" label="每月调用上限" suffix="万次" />
    <template #footer>
      <button class="btn btn--text" type="button" :disabled="saving" @click="open = false">
        稍后设置
      </button>
      <button class="btn btn--outline" type="button" :disabled="saving" @click="resetQuota">
        重置为默认
      </button>
      <button
        class="btn btn--primary"
        :class="{ 'btn--loading': saving }"
        type="button"
        @click="saveQuota"
      >保存</button>
    </template>
  </UiModal>

  <!-- ⑨ 键盘与焦点：打开时焦点落在第一个输入框，不是右上角的 X -->
  <UiModal
    v-else-if="variant === 'keyboard'"
    v-model:open="open"
    title="焦点落在哪"
    description="打开后直接就能打字，不用先按 Tab。"
    ok-text="关闭"
    @ok="open = false"
  >
    <UiInput v-model="focusProbe" label="第一个字段" placeholder="打开时焦点应该在这里" />
    <div style="margin-top: var(--space-4)">
      <UiInput v-model="focusProbe2" label="第二个字段" placeholder="按 Tab 到这里" />
    </div>
    <p class="sub" style="margin-top: var(--space-4)">
      在弹窗里连续按 Tab：焦点只在弹窗内循环，不会跑到背后的页面。
      按 Esc 关闭后，焦点回到「打开对话框」按钮。
    </p>
  </UiModal>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import {
  UiIcon,
  UiInput,
  UiModal,
  UiSelect,
  UiTextarea,
  type ModalCloseReason,
  type ModalSize,
} from "@/vue";

/* ============================================================
   UiModal 演示岛（按形式拆开）
   ------------------------------------------------------------
   组件页「① 外观」里每种形式配一段可复制代码，所以演示也必须
   一形式一个岛 —— 一个岛渲染全部形式时，右侧代码对不上具体哪一块。

   ⚠️ 所有演示都从「点按钮」开始：弹窗是浮层，不点开就什么都看不见。
   ⚠️ 这里不做真实网络请求，用 setTimeout 模拟。演示里出现假请求，
      比演示「点一下就成功」更能说明 ok-loading 的用处。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    variant?:
      | "confirm"
      | "form"
      | "loading"
      | "long"
      | "size-sm"
      | "size-md"
      | "size-lg"
      | "size-full"
      | "nested"
      | "title-slot"
      | "footer-slot"
      | "keyboard";
  }>(),
  { variant: "confirm" },
);

const open = ref(false);
const inner = ref(false);

/* ---------- 确认 ---------- */
function closeConfirm(reason: ModalCloseReason): boolean {
  /* 删除是不可逆操作，所以不拦。这里只是演示 beforeClose 的返回 true 分支；
     真正用它的是「未保存拦截」，见组件页 ⑤ 边界的写法。 */
  void reason;
  return true;
}

/* ---------- 表单 ---------- */
const form = reactive({ name: "", phone: "", role: "", note: "" });
const errors = reactive({ name: "", phone: "" });
const saving = ref(false);
const submitFailed = ref("");

const ROLE_OPTIONS = [
  { value: "owner", label: "负责人" },
  { value: "finance", label: "财务对接" },
  { value: "tech", label: "技术支持" },
];

function submitForm(): void {
  submitFailed.value = "";
  errors.name = form.name.trim() ? "" : "请填写姓名";
  errors.phone = /^1\d{10}$/.test(form.phone.trim()) ? "" : "请填写 11 位手机号";
  if (errors.name || errors.phone) return;

  saving.value = true;
  window.setTimeout(() => {
    saving.value = false;
    open.value = false;
  }, 900);
}

/* ---------- 异步提交 ---------- */
function fakeSubmit(): void {
  saving.value = true;
  window.setTimeout(() => {
    saving.value = false;
    open.value = false;
  }, 1200);
}

/* ---------- 尺寸 ---------- */
const SIZE_NOTE: Record<string, string> = {
  sm: "sm · 400px。一句话确认：删除、退出、覆盖保存。放不下表格或两个字段以上的表单。",
  md: "md · 560px。默认档。短表单、说明、两三个字段的编辑。",
  lg: "lg · 760px。两列表单、表格、需要并排对照的内容。",
  full: "full · 最大 1120px。需要同时看到大量数据的编辑，接近满屏。",
};

/* ---------- 嵌套 ---------- */
const picked = ref("");
const MEMBERS = ["张明", "李岩", "王珂", "赵航"];

function pickMember(name: string): void {
  picked.value = name;
  inner.value = false;
}

/* ---------- 自定义底部 ---------- */
const quota = ref("50");
const DEFAULT_QUOTA = "50";

function resetQuota(): void {
  quota.value = DEFAULT_QUOTA;
}

function saveQuota(): void {
  saving.value = true;
  window.setTimeout(() => {
    saving.value = false;
    open.value = false;
  }, 900);
}

/* ---------- 键盘 ---------- */
const focusProbe = ref("");
const focusProbe2 = ref("");

/* 触发按钮的文字随形式变 —— 每个形式的入口动作不同，
   一律写「打开」会让人分不清点哪个 */
const triggerText = (() => {
  const map: Record<string, string> = {
    confirm: "删除记录",
    form: "新建联系人",
    loading: "发布规范",
    long: "查看服务条款",
    nested: "选择负责人",
    "title-slot": "删除记录（带图标标题）",
    "footer-slot": "调整配额",
    keyboard: "打开对话框",
  };
  return map[props.variant] ?? `打开 ${props.variant.slice(5)} 尺寸`;
})();

const hintText = (() => {
  const map: Record<string, string> = {
    loading: "提交中所有关闭途径都会失效",
    nested: "两层上限",
    "title-slot": "#title 替换标题，可以放图标与徽章",
    "footer-slot": "三个操作，主次由底部自己排",
  };
  return map[props.variant] ?? "";
})();
</script>
