<template>
  <!-- 设备采购申请单（演示数据：审批后台，与「列表页」「详情页」区块同一叙事宇宙：
       这里提交申请 → 列表排审核队列 → 详情处理一张单）。
       整页平铺不套卡片，组与组之间用分割线；
       验证失败保留已填内容，提交中锁定按钮，完成后 Toast 反馈。 -->
  <form class="purchase-form stack" @submit.prevent="onSubmit">
    <UiPageHead fluid compact title="新建采购申请" lead="带星号的必填；验证失败不会清空已填内容。">
      <template #meta><span>演示环境 · 不发起真实请求</span></template>
    </UiPageHead>

    <p class="purchase-form__group">申请信息</p>
    <UiInput
      v-model="form.title"
      label="申请标题"
      required
      placeholder="一句话说清采购什么"
      hint="最多 80 字，审批列表的事项列会显示"
      :error="errors.title"
      @update:model-value="errors.title = ''"
    />
    <div class="row">
      <div class="col">
        <UiSelect
          v-model="form.type"
          label="采购类型"
          required
          placeholder="选择类型"
          :options="typeOptions"
          :error="errors.type"
          @update:model-value="errors.type = ''"
        />
      </div>
      <div class="col">
        <UiSelect
          v-model="form.applicant"
          label="申请人"
          placeholder="默认当前登录人"
          :options="applicants"
        />
      </div>
    </div>
    <UiCheckboxGroup v-model="form.extras" label="配套需求" direction="row" :options="extraOptions" />

    <hr class="divider" />

    <p class="purchase-form__group">申请内容</p>
    <UiTextarea
      v-model="form.reason"
      label="申请事由"
      required
      :rows="6"
      :maxlength="2000"
      show-count
      placeholder="写清采购背景、用途与比价情况"
      :error="errors.reason"
      @update:model-value="errors.reason = ''"
    />

    <hr class="divider" />

    <p class="purchase-form__group">附件与偏好</p>
    <!-- 上传组件只负责选择与拖入：拿到 File[] 后，上传请求在真实项目里自己接 -->
    <UiUpload
      label="报价附件"
      hint="报价单、比价表等，单个不超过 10 MB"
      accept=".pdf,.xlsx,.jpg,.png"
      multiple
      size="sm"
      @select="onFiles"
    />
    <div class="row fields--h">
      <UiDatePicker
        v-model="form.expectedAt"
        label="期望到货"
        hint="留空则不限"
        class="purchase-form__date"
      />
      <UiSwitch v-model="form.urgent" label="加急办理" />
      <UiSwitch v-model="form.skipCompare" label="无需比价" />
    </div>

    <div class="row row--end">
      <div class="col-auto">
        <button
          type="submit"
          class="btn btn--primary"
          :class="{ 'btn--loading': submitting }"
          :disabled="submitting"
        >
          {{ submitting ? "提交中…" : "提交申请" }}
        </button>
      </div>
      <div class="col-auto">
        <button type="button" class="btn btn--outline" :disabled="submitting" @click="saveDraft">
          存草稿
        </button>
      </div>
      <div class="col-auto">
        <button type="button" class="btn btn--text" :disabled="submitting" @click="onCancel">
          取消
        </button>
      </div>
    </div>
  </form>

  <!-- 提示容器整页一个：本页所有提示都在它里面渲染 -->
  <UiToast />
</template>

<script setup lang="ts">
import { onBeforeUnmount, reactive, ref } from "vue";
import {
  UiCheckboxGroup,
  UiDatePicker,
  UiInput,
  UiPageHead,
  UiSelect,
  UiSwitch,
  UiTextarea,
  UiToast,
  UiUpload,
  useToast,
} from "@/vue";
import type { SelectOption } from "@/vue";

/* ============================================================
   设备采购申请单（新增 / 编辑）
   ------------------------------------------------------------
   装配要点：
     · 长表单按语义分组：组与组之间用分割线（hr.divider），
       组名用一行小标（.purchase-form__group），底部操作区常驻
     · 字段横排（容器加 .fields--h）：标签居左列、控件居右列，
       日期与开关同行，操作按钮靠右（.row--end）
     · 验证在提交时集中做：errors 与 form 分开，失败不清空已填内容
     · 提交中锁全部按钮（防双击），完成后 Toast 反馈
     · 附件用 UiUpload：组件只管选择与拖入，拿到 File[] 后上传
       请求自己接；与详情页的附件只读清单是一对——一个录入、一个查看
     · 编辑态 = 把接口数据整包 reactive 进来，模板零改动
     · 明细行项目不在本表单录入：故事上由附件里的比价单承载
       （表单内的行编辑交互是另一个量级的装配，暂未收编）

   接真实数据要改三处：
     form 的初值（编辑态换成接口数据）、onSubmit 里的 setTimeout
     （换成接口调用）、存草稿与取消的行为；附件在 @select 回调里
     拿到 File[]，换成你的上传请求。
   ============================================================ */

const typeOptions: SelectOption[] = [
  { value: "device", label: "设备" },
  { value: "consumable", label: "耗材" },
  { value: "service", label: "服务" },
];
/* 人物池与列表页、详情页同一套（审批后台宇宙） */
const applicants: SelectOption[] = [
  { value: "liran", label: "李冉" },
  { value: "chenxiao", label: "陈晓" },
  { value: "wutong", label: "吴桐" },
];
const extraOptions = [
  { value: "install", label: "含安装" },
  { value: "training", label: "含培训" },
  { value: "warranty", label: "含延保" },
];

/* 编辑态从这里换：把接口返回整包 assign 进来，模板不用动 */
const form = reactive({
  title: "",
  type: "",
  applicant: "",
  extras: [] as (string | number)[],
  reason: "",
  expectedAt: "",
  urgent: false,
  skipCompare: false,
});

/* 验证消息与数据分开放：输入时即时清掉自己的标错（见模板上的
   @update:model-value），完整校验只在提交时做一次 */
const errors = reactive({ title: "", type: "", reason: "" });

function validate(): boolean {
  errors.title = form.title.trim() ? "" : "请填写申请标题";
  errors.type = form.type ? "" : "请选择采购类型";
  errors.reason = form.reason.trim() ? "" : "申请事由不能为空";
  return !errors.title && !errors.type && !errors.reason;
}

const toast = useToast();
const submitting = ref(false);

function onSubmit(): void {
  if (!validate()) {
    toast.error("请先修正标错的字段");
    return;
  }
  submitting.value = true;
  /* 模拟请求。真实项目换成接口调用，成功 / 失败分支保持这个形状 */
  window.setTimeout(() => {
    submitting.value = false;
    toast.success("提交成功", { description: `《${form.title}》已进入审批队列` });
  }, 800);
}

/* 演示只提示数量；真实项目在这里把文件传给你的对象存储 / 文件服务 */
function onFiles(files: File[]): void {
  toast.info(`已选择 ${files.length} 个文件`, { description: "演示环境：不真实上传" });
}

function saveDraft(): void {
  toast.info("草稿已保存", { description: "演示环境：只存在内存里" });
}

function onCancel(): void {
  Object.assign(form, {
    title: "",
    type: "",
    applicant: "",
    extras: [],
    reason: "",
    expectedAt: "",
    urgent: false,
    skipCompare: false,
  });
  errors.title = "";
  errors.type = "";
  errors.reason = "";
  toast.info("已清空，可重新填写");
}

/* 组件卸载时清掉未关闭的提示：提示队列是全局单例，不随组件销毁 */
onBeforeUnmount(() => toast.clear());
</script>

<style scoped>
/* 小节标题：一套里没有现成的类，样式随本文件走 */
.purchase-form__group {
  margin: 0;
  color: var(--text-secondary);
  font-weight: var(--fw-medium);
}

/* 短值控件不全宽：日期字段定宽，同一行才放得下后面的开关。
   三件顶对齐，各自的内容从行首排布。 */
.purchase-form__date {
  width: 264px;
  flex: none;
  align-self: flex-start;
}
</style>
