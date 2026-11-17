<template>
  <Teleport to="body">
    <!-- tabindex="-1"：关闭提示后把焦点收回到区域。
         提示条被移除时，焦点会掉到 body —— 键盘用户再按 Tab 从页面开头
         重新走一遍。区域本身不在 Tab 顺序里（-1），只是可编程聚焦。 -->
    <div ref="regionEl" class="toast-region" role="region" :aria-label="regionLabel" tabindex="-1">
      <!-- aria-live="polite" 而不是 assertive：
           assertive 会打断读屏用户正在读的内容，只有紧急错误才该用 -->
      <!-- ⚠️ 这一层要 position: relative：离场中的条目用
           position: absolute 脱离布局，好让下面的条目立刻上移。
           没有定位祖先时它会相对 .toast-region 定位（那是 fixed），
           横向位置会错。 -->
      <div class="toast-stack" aria-live="polite" aria-atomic="false">
        <!-- ⚠️ TransitionGroup 而不是 Transition：队列里同时有多条，
             加一条 / 删一条都是列表级变化。用 Transition 包 v-for
             只会对第一个子节点生效。
             ⚠️ 动画时长必须与 CSS 里的 --toast-motion 一致 ——
                列表项的移除动画要等它播完才真正移除，否则条目会
                在淡出到一半时突然消失。 -->
        <TransitionGroup name="toast">
        <div
          v-for="item in toast.items.value"
          :key="item.id"
          class="toast"
          :class="`toast--${item.tone}`"
          :role="item.tone === 'error' ? 'alert' : 'status'"
          @mouseenter="toast.pause(item.id)"
          @mouseleave="toast.resume(item.id)"
          @focusin="toast.pause(item.id)"
          @focusout="toast.resume(item.id)"
        >
          <div class="toast__text">
            <!-- 两段式：短标题 + 一句说明。没有 description 时保持单行 ——
                 单行提示加粗反而更吵，所以标题样式只在两段式里用。
                 ⚠️ 用 div 不用 span：.toast__desc 靠 margin-top 拉开与标题的
                    距离，行内元素上 margin-top 不生效。 -->
            <template v-if="item.description">
              <div class="toast__title">{{ item.message }}</div>
              <div class="toast__desc">{{ item.description }}</div>
            </template>
            <template v-else>{{ item.message }}</template>
          </div>
          <button
            v-if="closable"
            type="button"
            class="toast__close"
            :aria-label="closeLabel"
            @click="dismissFrom($event, item.id)"
          >
            <UiIcon name="x" :size="16" />
          </button>
        </div>
        </TransitionGroup>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, ref } from "vue";
import UiIcon from "./UiIcon.vue";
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

   ⚠️ 悬停暂停同时挂在 mouseenter 与 focusin 上。只做悬停的话，
      键盘用户 Tab 到「关闭」按钮上时计时照走 —— 他可能正在读，
      提示就消失了。这几条属无障碍要求，不是锦上添花。

   ⚠️ 暂停状态由队列（useToast）持有，组件只发信号。
      DOM 上假装暂停没法阻止已经排好的 setTimeout。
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
const regionEl = ref<HTMLElement | null>(null);

/* 关闭一条提示。用键盘（Enter / Space）关掉时，按钮随提示一起消失，
   焦点会掉到 body。这里把焦点收回到区域上 —— 鼠标点击不抢焦点，
   只在「元素内部有焦点」时才收回。 */
function dismissFrom(event: MouseEvent, id: number): void {
  const fromKeyboard = document.activeElement === event.currentTarget;
  toast.dismiss(id);
  if (fromKeyboard) {
    void nextTick(() => regionEl.value?.focus({ preventScroll: true }));
  }
}
</script>
