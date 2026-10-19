<template>
  <Teleport to="body">
    <div class="toast-region" role="region" :aria-label="regionLabel">
      <!-- aria-live="polite" 而不是 assertive：
           assertive 会打断读屏用户正在读的内容，只有紧急错误才该用 -->
      <div aria-live="polite" aria-atomic="false">
        <div
          v-for="item in toast.items.value"
          :key="item.id"
          class="toast"
          :class="`toast--${item.tone}`"
          :role="item.tone === 'error' ? 'alert' : 'status'"
        >
          <span class="toast__text">{{ item.message }}</span>
          <button
            v-if="closable"
            type="button"
            class="toast__close"
            :aria-label="closeLabel"
            @click="toast.dismiss(item.id)"
          >
            <svg
              class="icon icon--16"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useToast } from "../composables/useToast";

/* ============================================================
   UiToast —— 轻提示容器
   ─────────────────────────────────────────────────────────
   在应用根布局里放**一次**即可。之后任何地方调
   useToast().success(...) 都会往这里推。

   ⚠️ 不要每个页面各放一个 —— 会出现多条容器叠加、
      以及卸载后提示丢在队列里的问题。

   aria-live 用 polite：Toast 是「顺带告知」，不该打断用户。
   错误级用 role="alert" 单独提升，这是唯一需要打断的场景。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 是否显示关闭按钮，默认 true */
    closable?: boolean;
    /** 区域的可访问名称 */
    regionLabel?: string;
    /** 关闭按钮的可访问名称 */
    closeLabel?: string;
  }>(),
  {
    closable: true,
    regionLabel: "通知",
    closeLabel: "关闭提示",
  },
);

const toast = useToast();
</script>
