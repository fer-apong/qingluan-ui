<template>
  <UiPopover
    class="icon-btn"
    role="menu"
    placement="bottom-end"
    :offset="8"
    :aria-label="triggerLabel"
    :title="triggerLabel"
  >
    <template #trigger>
      <UiIcon name="language" :size="20" />
    </template>

    <div class="dropdown__label" role="presentation">{{ t("lang.label") }}</div>

    <!-- 语言名用各自语言书写（简体中文 / English），不翻译 ——
         菜单是给「正在找自己语言的人」看的，不是给当前语言看的 -->
    <button
      v-for="item in LANGS"
      :key="item.id"
      type="button"
      role="menuitemradio"
      class="dropdown__item"
      :aria-checked="locale === item.id"
      @click="choose(item.id)"
    >
      <span class="lang-menu__name">{{ item.name }}</span>
      <UiIcon
        v-if="locale === item.id"
        class="lang-menu__check"
        name="check"
        :size="16"
      />
    </button>
  </UiPopover>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { setUiLocale, UiIcon, UiPopover, useUiLocale } from "@/vue";
import { useSiteT, type SiteLocale } from "./site-i18n";

/* ============================================================
   文档站语言菜单（工具条右上角）
   ------------------------------------------------------------
   仿 UiBrandPicker 的图标按钮 → 弹层菜单 → 可勾选当前项。
   早期是 zh/en 两态循环按钮，循环形态在只有两种语言时体验最短，
   但第三门语言出现就失效 —— 改菜单后加语言只是加一个数组项。

   选中一项做四件事：
     ① setUiLocale()          组件内置文案 + 站点壳文案（同一状态源，
                              见 site-i18n.ts）
     ② localStorage           键 ui-docs-lang，刷新与软导航后保持
     ③ <html lang>            字体选择与读屏语言
   之后调 window.DocsI18n.apply() 换页面正文，并发 docs:langchange
   事件让 main.ts 重建复制按钮 / 页内目录 / 组件索引（layout 页的
   生成文字自听这个事件重画）。

   ⚠️ 菜单项是「切换状态」不是「执行动作」：role="menuitemradio" +
      aria-checked，与主色菜单同一条约定。
   ============================================================ */

const LANGS: Array<{ id: SiteLocale; name: string }> = [
  { id: "zh-CN", name: "简体中文" },
  { id: "en", name: "English" },
];

const { locale, t } = useSiteT();

const triggerLabel = computed(() => {
  const current = LANGS.find((item) => item.id === locale.value);
  return t("lang.current").replace("{name}", current?.name ?? "");
});

function choose(id: SiteLocale): void {
  if (id === locale.value) return;
  setUiLocale(id);
  try {
    localStorage.setItem("ui-docs-lang", id);
  } catch {
    /* 隐身模式等存不了就存不了：本次会话内切换已经生效 */
  }
  document.documentElement.lang = id;
  (window as unknown as { DocsI18n?: { apply(): void } }).DocsI18n?.apply();
  document.dispatchEvent(new CustomEvent("docs:langchange"));
}
</script>

<style scoped>
@layer shell {
  .lang-menu__name {
    flex: 1;
  }
  .lang-menu__check {
    margin-left: auto;
  }
}
</style>
