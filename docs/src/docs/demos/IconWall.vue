<template>
  <div>
    <template v-for="group in groups" :key="group.title">
      <h3 class="icon-group">{{ group.label }}</h3>
      <div class="icon-wall">
        <button
          v-for="name in group.names"
          :key="name"
          type="button"
          class="icon-cell"
          :class="{ 'is-copied': copied === name }"
          :data-name="name"
          :title="`复制 ${name}`"
          @click="copy(name)"
        >
          <UiIcon :name="name" :size="24" :brand="set === 'brand'" />
          <span class="nm">{{ copied === name ? "已复制" : name }}</span>
        </button>
      </div>
    </template>
    <p v-if="error" class="sub">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { UiIcon } from "@/vue";

/* ============================================================
   图标墙 —— 文档站「图标」页第 06 / 07 节
   ------------------------------------------------------------
   列表来自 src/icons/manifest.json，不手写 400 个格子。

   ⚠️ 格子里的图标必须由 UiIcon 渲染，不能手写 <svg><use>：
      实心变体（-filled）在 <use> 写法下会被 .icon 的 stroke 描一圈边，
      比真实使用时胖一号 —— 展示的样子和用上去的样子不一致。

   复制要真能复制：navigator.clipboard 在非安全上下文（局域网 http）
   会拒绝，退回临时 textarea + execCommand；失败时不静默，格子上
   直接写「复制失败」。
   ============================================================ */

const props = withDefaults(defineProps<{ set?: "ui" | "brand" }>(), { set: "ui" });

interface WallGroup {
  title: string;
  label: string;
  names: string[];
}

const groups = ref<WallGroup[]>([]);
const error = ref("");
const copied = ref("");

let timer = 0;

function flash(name: string): void {
  copied.value = name;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => (copied.value = ""), 1200);
}

async function copy(name: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(name);
      flash(name);
      return;
    }
  } catch {
    /* 落到下面的兜底 */
  }

  try {
    const area = document.createElement("textarea");
    area.value = name;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:-1000px;opacity:0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    if (!ok) throw new Error("copy failed");
    flash(name);
  } catch {
    error.value = `复制「${name}」失败，请手动选中复制。`;
  }
}

function sorted(names: string[]): string[] {
  return names.slice().sort();
}

onMounted(async () => {
  try {
    const res = await fetch("../src/icons/manifest.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const m = await res.json();

    if (props.set === "brand") {
      const names = sorted(m.icons?.brand ?? []);
      groups.value = names.length
        ? [{ title: "brand", label: `品牌 logo · ${names.length}`, names }]
        : [];
      return;
    }

    const cats = m.categories ?? {};
    groups.value = Object.keys(cats)
      .filter((k) => cats[k]?.length)
      .map((k) => ({ title: k, label: `${k} · ${cats[k].length}`, names: cats[k] }));
  } catch (e) {
    error.value = `图标清单加载失败：${e instanceof Error ? e.message : String(e)}`;
  }
});

onBeforeUnmount(() => window.clearTimeout(timer));
</script>
