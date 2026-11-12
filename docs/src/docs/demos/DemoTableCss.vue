<template>
  <!--
    这个演示岛**故意不挂 UiTable**。

    它要演示的是「不用组件、只靠 .tablewrap + .table 两个类」这条路
    能不能得到一样的结果。如果这里写成 <UiTable>，读者看到的就不是
    他抄走的那段代码了 —— 而那条路正是本演示存在的理由。
  -->
  <div v-if="variant === 'plain'" class="tablewrap" tabindex="0" role="region" aria-label="手写表格：构建产物体积">
    <table class="table">
      <caption class="u-sr-only">手写表格：构建产物体积</caption>
      <thead>
        <tr>
          <th scope="col">文件</th>
          <th scope="col" class="num">体积</th>
          <th scope="col">说明</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row" class="mono">main.css</th>
          <td class="num">276.3 KB</td>
          <td>全站样式入口</td>
        </tr>
        <tr>
          <th scope="row" class="mono">main.js</th>
          <td class="num">452.5 KB</td>
          <td>文档站运行时</td>
        </tr>
        <tr class="hl">
          <th scope="row" class="mono">合计</th>
          <td class="num">728.8 KB</td>
          <td>未压缩</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- 手写 + 卡片模式：窄到 640 以下变卡片，靠 data-label -->
  <div v-else class="tdemo__narrow">
    <div class="tablewrap" tabindex="0" role="region" aria-label="手写表格：属性表">
      <table class="table table--cards">
        <caption class="u-sr-only">手写表格：属性表</caption>
        <thead>
          <tr>
            <th scope="col">属性</th>
            <th scope="col">类型</th>
            <th scope="col">默认</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" data-label="属性" class="mono">preset</th>
            <td data-label="类型" class="mono">string</td>
            <td data-label="默认" class="mono">—</td>
          </tr>
          <tr>
            <th scope="row" data-label="属性" class="mono">rows</th>
            <td data-label="类型" class="mono">number</td>
            <td data-label="默认" class="mono">3</td>
          </tr>
          <tr>
            <th scope="row" data-label="属性" class="mono">columns</th>
            <td data-label="类型" class="mono">number</td>
            <td data-label="默认" class="mono">4</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
/* ============================================================
   UiTable 的手写版演示岛
   ------------------------------------------------------------
   ⚠️ 这里**不用 UiTable**。演示的是纯类名路径：只用 .tablewrap +
      .table（以及 .table--cards）手写 HTML，与 Vue 组件得到同样的
      外观与同样的无障碍属性。演示里换成组件，读者抄走的代码就与
      看到的东西不一致了 —— 这是仓库「演示即用法」那条规矩的反面。

   ⚠️ 无障碍属性必须手写全：caption、scope、tabindex、role、aria-label。
      这四条正是组件替你做的部分 —— 也是手写路径唯一的代价。
      组件页的 ⑤ 边界里写明了这一点。
   ============================================================ */

withDefaults(defineProps<{ variant?: "plain" | "cards" }>(), { variant: "plain" });
</script>

<style scoped>
/* 560 宽刚好 2 张 240px 的卡 —— 1 张演示不到「横排」。 */
.tdemo__narrow { max-width: 560px; }
</style>
