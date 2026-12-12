<template>
  <UiAlert v-if="variant === 'info'" tone="info" title="系统将于周日 02:00 维护">
    维护期间预计停机 30 分钟，请提前保存正在编辑的内容。
  </UiAlert>

  <UiAlert v-else-if="variant === 'success'" tone="success" title="已保存">
    变更已生效，成员下次登录时使用新权限。
  </UiAlert>

  <UiAlert v-else-if="variant === 'warning'" tone="warning" title="存储空间剩余 8%">
    达到上限后将无法上传附件，请清理过期文件或扩容。
  </UiAlert>

  <UiAlert v-else-if="variant === 'error'" tone="error" title="保存失败">
    登录名已被占用，换一个再试。
  </UiAlert>

  <!-- error + 动作区：提示停在原地，用户需要马上处理。
       重试真的做事 —— 点了把失败态换成成功态（演示态翻转，
       真实项目里换成你的重试请求 + 按结果换语气）。 -->
  <UiAlert
    v-else-if="variant === 'actions' && !retried"
    tone="error"
    title="有 2 条记录同步失败"
  >
    失败原因：网络超时。重试只处理失败的那两条。
    <template #actions>
      <button type="button" class="btn btn--sm" @click="retried = true">重试</button>
    </template>
  </UiAlert>

  <UiAlert v-else-if="variant === 'actions'" tone="success" title="已重新同步">
    2 条失败记录全部补齐，结果与在线数据一致。
  </UiAlert>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiAlert } from "@/vue";

/* ============================================================
   UiAlert 演示岛（单形式：一个语气一个岛）
   error 用打断式播报（role=alert），其余礼貌播报（role=status）。
   ============================================================ */

defineProps<{ variant: string }>();

/* 动作区演示的交互态：能点就必须真能点 */
const retried = ref(false);
</script>
