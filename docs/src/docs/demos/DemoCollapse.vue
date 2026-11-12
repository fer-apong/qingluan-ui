<template>
  <!-- 基础：三项，第一个默认展开 -->
  <UiCollapse v-if="variant === 'basic'" :default-expanded="['bronze']">
    <UiCollapseItem name="bronze" title="青铜">青铜会员：每月 1 次免费配送。</UiCollapseItem>
    <UiCollapseItem name="silver" title="白银">白银会员：每月 3 次免费配送，优先客服。</UiCollapseItem>
    <UiCollapseItem name="gold" title="黄金">黄金会员：无限次免费配送，专属客户经理。</UiCollapseItem>
  </UiCollapse>

  <!-- 手风琴：同时只开一项 -->
  <UiCollapse v-else-if="variant === 'accordion'" accordion v-model:expanded="single">
    <UiCollapseItem name="dyn" title="动态类型">变量不需要声明类型，运行时才检查。</UiCollapseItem>
    <UiCollapseItem name="static" title="静态类型">编译期就能发现类型错误，重构更安全。</UiCollapseItem>
    <UiCollapseItem name="none" title="无类型">没有类型系统，一切靠约定与测试。</UiCollapseItem>
  </UiCollapse>

  <!-- 右侧摘要：extra 插槽 -->
  <UiCollapse v-else-if="variant === 'extra'" :default-expanded="['zhang']">
    <UiCollapseItem name="zhang" title="张三">
      <template #extra>本周 58 小时</template>
      周一至周五均有提交，周三最晚到 22:40。
    </UiCollapseItem>
    <UiCollapseItem name="li" title="李四">
      <template #extra>本周 41 小时</template>
      有两天调休，代码评审参与度高。
    </UiCollapseItem>
    <UiCollapseItem name="wang" title="王五">
      <template #extra>本周 52 小时</template>
      主要在修复线上问题。
    </UiCollapseItem>
  </UiCollapse>

  <!-- 禁用 -->
  <UiCollapse v-else-if="variant === 'disabled'" :default-expanded="[1]">
    <UiCollapseItem :name="1" title="可展开">这一项正常。</UiCollapseItem>
    <UiCollapseItem :name="2" title="已归档（不可展开）" disabled>
      这一项不会出现。
    </UiCollapseItem>
    <UiCollapseItem :name="3" title="也可展开">这一项也正常。</UiCollapseItem>
  </UiCollapse>

  <!-- 标题前图标 -->
  <UiCollapse v-else-if="variant === 'icon'" :default-expanded="['ship']">
    <UiCollapseItem name="ship" title="配送方式">
      <template #icon>
        <UiIcon name="truck" :size="18" aria-hidden="true" />
      </template>
      默认顺丰，偏远地区转邮政。
    </UiCollapseItem>
    <UiCollapseItem name="refund" title="售后政策">
      <template #icon>
        <UiIcon name="rotate-clockwise" :size="18" aria-hidden="true" />
      </template>
      七天无理由，运费由买家承担。
    </UiCollapseItem>
    <UiCollapseItem name="lock" title="账号安全">
      <template #icon>
        <UiIcon name="lock" :size="18" aria-hidden="true" />
      </template>
      支持两步验证与登录设备管理。
    </UiCollapseItem>
  </UiCollapse>

  <!-- 标题层级：h3，进标题导航 -->
  <UiCollapse v-else-if="variant === 'heading'" :default-expanded="['a']">
    <UiCollapseItem name="a" title="配送方式" title-tag="h3">
      默认顺丰，偏远地区转邮政。
    </UiCollapseItem>
    <UiCollapseItem name="b" title="售后政策" title-tag="h3">
      七天无理由，运费由买家承担。
    </UiCollapseItem>
  </UiCollapse>

  <!-- 受控：外部按钮控制开合 -->
  <div v-else>
    <div class="cdemo__row">
      <button type="button" class="btn btn--outline btn--sm" @click="toggleAll">
        {{ allOpen ? "全部收起" : "全部展开" }}
      </button>
      <span class="sub mono">expanded = {{ JSON.stringify(controlled) }}</span>
    </div>
    <!-- v-model 需要可写：controlled 是 ref，按钮直接改它 -->
    <UiCollapse v-model:expanded="controlled">
      <UiCollapseItem name="x" title="第一项">受控：外部改 expanded，这里跟着变。</UiCollapseItem>
      <UiCollapseItem name="y" title="第二项">点上面的按钮试试。</UiCollapseItem>
    </UiCollapse>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { UiCollapse, UiCollapseItem, UiIcon } from "@/vue";

/* ============================================================
   UiCollapse 演示岛
   ------------------------------------------------------------
   六个变体：
     basic      基础（第一项默认展开）
     accordion  手风琴（同时只开一项）
     extra      右侧摘要（#extra 插槽）
     disabled   禁用某项
     heading    标题层级 h3（进标题导航）
     controlled 受控（外部按钮切换全部）

   ⚠️ 折叠状态是真的：点标题能开合。折叠时内容仍在 DOM 里
      （v-show 语义，不是 v-if）—— 演示里能验证这一点。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "basic" | "accordion" | "extra" | "icon" | "disabled" | "heading" | "controlled";
  }>(),
  { variant: "basic" },
);

const names = ["x", "y"];

/* 手风琴是单值：string | number | null */
const single = ref<string | null>("dyn");

/* 受控用「数组」形态：按钮把 expanded 在「全开」与「全收」之间切。
   ⚠️ 不能用 computed —— v-model 会往回写，computed 只读会报警告。
      「按钮改状态、组件跟随」用 ref 更直白。 */
const controlled = ref<string[]>(names);
const allOpen = computed(() => controlled.value.length > 0);
function toggleAll() {
  controlled.value = controlled.value.length ? [] : [...names];
}
</script>

<style scoped>
.cdemo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}
</style>
