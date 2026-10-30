#!/usr/bin/env node
/* ============================================================
   组件文档覆盖率检查
   ------------------------------------------------------------
   对账两件事：

   ① 每个导出的 Ui* 组件，在 docs-dev/components/ 有对应页面
   ② 每个组件页有完整的六段契约：① 外观 / ② 基础用法 /
      ③ 属性 / ④ 事件与插槽 / ⑤ 边界 / ⑥ 交互与键盘
      且第 ⑥ 段不能为空

   为什么要做成脚本：参考文档里写着「缺一段视为未完成」，但靠人
   检查一定会漏 —— 这个仓库的原则是「能算的不要靠记」。

   解析逻辑在 scripts/lib/component-docs.mjs —— 与
   gen-dev-inventory.mjs 共用。两份各写一遍正则的后果是「检查说达标、
   清单说缺段」，两个脚本互相矛盾之后人就都不信了。

   用法：
     node scripts/check-components.mjs           检查
     node scripts/check-components.mjs --list    列出缺什么，不判失败
   ============================================================ */

import { collectInventory } from "./lib/component-docs.mjs";

const LIST_ONLY = process.argv.includes("--list");

const { rows, missing, orphans, total } = collectInventory();
const ok = rows.filter((r) => r.problems.length === 0).length;

if (LIST_ONLY) {
  console.log(`\n组件总数：${total}`);
  console.log(`达标：${ok}`);
  if (missing.length || orphans.length) {
    console.log("\n待补：");
    for (const e of missing) console.log(`  · ${e.name}（${e.file}）：${e.problems.join("；")}`);
    for (const o of orphans) {
      console.log(`  · docs-dev/components/${o} 没有对应的导出组件（已移除或改名？）`);
    }
  } else {
    console.log("全部达标。");
  }
  console.log("");
  process.exit(0);
}

const errors = [
  ...missing.map((e) => `${e.name}（${e.file}）：${e.problems.join("；")}`),
  ...orphans.map((o) => `docs-dev/components/${o} 没有对应的导出组件（已移除或改名？）`),
];

if (errors.length) {
  console.error(`\n✗ 组件文档未达标（${errors.length} 项）：`);
  for (const e of errors) console.error(`  · ${e}`);
  console.error("\n每个组件页必须有六段：① 外观 ② 基础用法 ③ 属性 ④ 事件与插槽");
  console.error("⑤ 边界 ⑥ 交互与键盘。要求见 docs-dev/components/README.md。\n");
  process.exit(1);
}

console.log(`✓ 组件文档齐全（${total} 个组件，六段完整）`);
