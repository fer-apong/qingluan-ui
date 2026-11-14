<template>
  <!-- 四档尺寸 -->
  <div v-if="variant === 'size'" class="ademo__row">
    <UiAvatar size="xs" name="张三" />
    <UiAvatar size="sm" name="李四" />
    <UiAvatar size="md" name="王五" />
    <UiAvatar size="lg" name="赵六" />
  </div>

  <!-- 两种形状 -->
  <div v-else-if="variant === 'shape'" class="ademo__row">
    <UiAvatar size="lg" name="张三" shape="circle" />
    <UiAvatar size="lg" name="张三" shape="square" />
    <UiAvatar size="md" name="产品组" shape="square" />
    <UiAvatar size="sm" name="研发组" shape="square" />
  </div>

  <!-- 三种状态：图片 / 首字 / 无名字 -->
  <div v-else-if="variant === 'fallback'" class="ademo__row">
    <UiAvatar :src="photo" name="张三" />
    <UiAvatar name="李四" />
    <UiAvatar />
    <UiAvatar :src="broken" name="王五" />
  </div>

  <!-- 可点击 + 下拉菜单：用 UiPopover 包一层 -->
  <div v-else-if="variant === 'menu'" class="ademo__row">
    <div class="ademo__menu">
      <UiPopover :items="menu" placement="bottom-end" as="div" @select="onPick">
      <template #trigger>
        <UiAvatar :src="photo" name="张三" size="md" interactive />
      </template>
      </UiPopover>
    </div>
    <span class="sub">选中：{{ picked }}</span>
  </div>

  <!-- 表格行内 -->
  <div v-else class="ademo__narrow">
    <div class="tablewrap" tabindex="0" role="region" aria-label="成员列表">
      <table class="table table--cards">
        <caption class="u-sr-only">成员列表</caption>
        <thead>
          <tr><th scope="col">成员</th><th scope="col">角色</th><th scope="col">最近活跃</th></tr>
        </thead>
        <tbody>
          <tr v-for="m in members" :key="m.name">
            <th scope="row" data-label="成员">
              <span class="ademo__who">
                <UiAvatar :src="m.photo" :name="m.name" size="sm" />
                <span>{{ m.name }}</span>
              </span>
            </th>
            <td data-label="角色">{{ m.role }}</td>
            <td data-label="最近活跃">{{ m.seen }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiAvatar, UiPopover } from "@/vue";
import type { PopoverEntry } from "@/vue";
import heroWorkspace960 from "../../../demo/hero-workspace-960.webp";

/* ============================================================
   UiAvatar 演示岛
   ------------------------------------------------------------
   五个变体：
     size      四档尺寸
     shape     圆形 / 方形
     fallback  图片 / 首字 / 无名字 / 加载失败
     menu      可点击 + 下拉菜单（UiPopover 包一层）
     table     表格行内

   ⚠️ menu 那个是重点：头像自己不实现菜单，用 UiPopover 的
      #trigger 插槽。这样方向键导航、aria-haspopup、焦点管理
      全由 Popover 负责，不用在头像里重写一遍。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "size" | "shape" | "fallback" | "menu" | "table";
  }>(),
  { variant: "size" },
);

/* 演示图用仓库已有的电脑桌面照 —— 不引外部图片，避免断链。
   ⚠️ 必须 import：写成运行时字符串 Vite 看不见，构建后那个路径 404，
   头像会全部退回首字，看起来像「图片加载失败」的缺陷。 */
const photo = heroWorkspace960;
/* 故意给一个不存在的地址，演示加载失败后的首字回退 */
const broken = "../demo/does-not-exist.webp";

const menu: PopoverEntry[] = [
  { type: "item", id: "profile", label: "个人资料" },
  { type: "item", id: "settings", label: "账号设置" },
  { type: "divider" },
  { type: "item", id: "logout", label: "退出登录", danger: true },
];

const picked = ref("—");
function onPick(id: string | number): void {
  const hit = menu.find((m) => "id" in m && m.id === id);
  picked.value = hit && "label" in hit ? String(hit.label) : String(id);
}

const members = [
  { name: "陈晓", photo: "", role: "前端", seen: "2 分钟前" },
  { name: "李维", photo: "", role: "后端", seen: "1 小时前" },
  { name: "周韵", photo: "", role: "设计", seen: "昨天" },
];
</script>

<style scoped>
.ademo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
}
.ademo__narrow {
  max-width: 560px;
}
/* 菜单触发器：焦点落在 UiPopover 的触发容器上，不在头像自己身上。
   ⚠️ 必须用 :deep() —— UiPopover 是多根组件，scoped 的 data-v 属性
      落不到触发容器上，普通选择器选中不了它。 */
.ademo__menu :deep([role="button"]) {
  display: inline-flex;
  border-radius: var(--radius-full);
  cursor: pointer;
}
.ademo__menu :deep([role="button"]:focus-visible) {
  outline: 0;
  box-shadow: var(--focus-ring);
}

/* 头像与名字同一格：头像不参与文字基线对齐，用 flex 居中 */
.ademo__who {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
</style>
