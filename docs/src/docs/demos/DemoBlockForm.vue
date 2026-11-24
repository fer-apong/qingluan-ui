<template>
  <!-- 内容发布表单（演示数据：新闻后台）。
       整页平铺不套卡片，组与组之间用分割线；
       验证失败保留已填内容，提交中锁定按钮，完成后 Toast 反馈。 -->
  <form class="publish-form stack" @submit.prevent="onSubmit">
    <UiPageHead fluid compact title="新建新闻" lead="带星号的必填；验证失败不会清空已填内容。">
      <template #meta><span>演示环境 · 不发起真实请求</span></template>
    </UiPageHead>

    <p class="publish-form__group">基础信息</p>
    <UiInput
      v-model="form.title"
      label="标题"
      required
      placeholder="一句话说清这条新闻"
      hint="最多 80 字，前台列表会截断"
      :error="errors.title"
      @update:model-value="errors.title = ''"
    />
    <div class="row">
      <div class="col">
        <UiSelect
          v-model="form.channel"
          label="频道"
          required
          placeholder="选择频道"
          :options="channels"
          :error="errors.channel"
          @update:model-value="errors.channel = ''"
        />
      </div>
      <div class="col">
        <UiSelect
          v-model="form.author"
          label="作者"
          placeholder="默认当前登录人"
          :options="authors"
        />
      </div>
    </div>
    <UiCheckboxGroup v-model="form.tags" label="标签" direction="row" :options="tagOptions" />

    <hr class="divider" />

    <p class="publish-form__group">正文</p>
    <UiTextarea
      v-model="form.content"
      label="正文"
      required
      :rows="6"
      :maxlength="5000"
      show-count
      placeholder="先写结论，再写背景与细节"
      :error="errors.content"
      @update:model-value="errors.content = ''"
    />

    <hr class="divider" />

    <p class="publish-form__group">发布设置</p>
    <div class="row fields--h">
      <UiDatePicker
        v-model="form.publishAt"
        label="定时发布"
        hint="留空则立即发布"
        class="blockdemo__date"
      />
      <UiSwitch v-model="form.pinned" label="置顶展示" />
      <UiSwitch v-model="form.comments" label="允许评论" />
    </div>

    <div class="row row--end">
      <div class="col-auto">
        <button
          type="submit"
          class="btn btn--primary"
          :class="{ 'btn--loading': submitting }"
          :disabled="submitting"
        >
          {{ submitting ? "发布中…" : "发布" }}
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
  useToast,
} from "@/vue";
import type { SelectOption } from "@/vue";

/* ============================================================
   内容发布表单（新增 / 编辑）
   ------------------------------------------------------------
   装配要点：
     · 长表单按语义分组：组与组之间用分割线（hr.divider），
       组名用一行小标（.publish-form__group），底部操作区常驻
     · 字段横排（容器加 .fields--h）：标签居左列、控件居右列，
       开关与日期同行，操作按钮靠右（.row--end）
     · 验证在提交时集中做：errors 与 form 分开，失败不清空已填内容
     · 提交中锁全部按钮（防双击），完成后 Toast 反馈
     · 编辑态 = 把接口数据整包 reactive 进来，模板零改动

   接真实数据要改三处：
     form 的初值（编辑态换成接口数据）、onSubmit 里的 setTimeout
     （换成接口调用）、存草稿与取消的行为。
   ============================================================ */

const channels: SelectOption[] = [
  { value: "product", label: "产品动态" },
  { value: "tech", label: "技术方案" },
  { value: "event", label: "活动公告" },
];
const authors: SelectOption[] = [
  { value: "chen", label: "陈晓" },
  { value: "li", label: "李维" },
  { value: "zhou", label: "周韵" },
];
const tagOptions = [
  { value: "release", label: "发版" },
  { value: "guide", label: "教程" },
  { value: "hire", label: "招聘" },
];

/* 编辑态从这里换：把接口返回整包 assign 进来，模板不用动 */
const form = reactive({
  title: "",
  channel: "",
  author: "",
  tags: [] as (string | number)[],
  content: "",
  publishAt: "",
  pinned: false,
  comments: true,
});

/* 验证消息与数据分开放：输入时即时清掉自己的标错（见模板上的
   @update:model-value），完整校验只在提交时做一次 */
const errors = reactive({ title: "", channel: "", content: "" });

function validate(): boolean {
  errors.title = form.title.trim() ? "" : "请填写标题";
  errors.channel = form.channel ? "" : "请选择频道";
  errors.content = form.content.trim() ? "" : "正文不能为空";
  return !errors.title && !errors.channel && !errors.content;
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
    toast.success("发布成功", { description: `《${form.title}》已进入审核队列` });
  }, 800);
}

function saveDraft(): void {
  toast.info("草稿已保存", { description: "演示环境：只存在内存里" });
}

function onCancel(): void {
  Object.assign(form, {
    title: "",
    channel: "",
    author: "",
    tags: [],
    content: "",
    publishAt: "",
    pinned: false,
    comments: true,
  });
  errors.title = "";
  errors.channel = "";
  errors.content = "";
  toast.info("已清空，可重新填写");
}

/* 组件卸载时清掉未关闭的提示：提示队列是全局单例，不随组件销毁 */
onBeforeUnmount(() => toast.clear());
</script>

<style scoped>
/* 小节标题：一套里没有现成的类，样式随本文件走 */
.publish-form__group {
  margin: 0;
  color: var(--text-secondary);
  font-weight: var(--fw-medium);
}

/* 短值控件不全宽：日期字段定宽，同一行才放得下后面的开关。
   三件顶对齐，各自的内容从行首排布。 */
.blockdemo__date {
  width: 264px;
  flex: none;
  align-self: flex-start;
}
</style>
