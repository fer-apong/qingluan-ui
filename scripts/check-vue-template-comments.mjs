#!/usr/bin/env node
/* ============================================================
   .vue 模板「单根被注释破坏」检查
   ------------------------------------------------------------
   本来只有一个根元素的组件，如果在那个元素**之前**加一条 HTML
   注释，Vue 会把它当成另一个根节点，组件于是变成 fragment：

     · 页面上看起来完全正常 —— 渲染照旧，样式照旧
     · 但 `wrapper.classes()` 返回空数组、`wrapper.element` 不是
       预期的那个元素、`v-bind="$attrs"` 的自动继承也失效
     · 只在单测与 SSR 断言里暴露，而报错还指向断言本身

   ⚠️ 判据必须是「注释是否把单根变成了多根」，不能是「模板里有没有
      注释」—— 后者会把 UiPopover（触发器 + Teleport，本来就是两个根）、
      UiSteps / UiBreadcrumb / UiPagination（v-if 单根）这些**本来就该是
      fragment** 的组件全报出来。
      第一版按「注释在第一个标签之前」判定时，10 个组件全是误报；
      第二版手写标签计数器时，把注释里的 `<label>` 当成真实标签、又把
      `</template>` 数进去，判定仍然失准。
     现在直接用 @vue/compiler-sfc 的 AST —— 与 Vue 自己的判断完全一致，
      不自己写解析器。

   用法：
     node scripts/check-vue-template-comments.mjs
     node scripts/check-vue-template-comments.mjs --list   只列出
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "@vue/compiler-sfc";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const COMPONENTS = path.join(ROOT, "src", "vue", "components");
const LIST_ONLY = process.argv.includes("--list");

const files = fs
  .readdirSync(COMPONENTS)
  .filter((f) => f.endsWith(".vue"))
  .sort();

/* AST 节点类型（@vue/compiler-core 的 NodeTypes）：
   1=ELEMENT 2=TEXT 3=COMMENT 5=INTERPOLATION 12=IF 等。
   这里只关心「注释」与「元素」。 */
const NODE_ELEMENT = 1;
const NODE_COMMENT = 3;

const problems = [];

for (const file of files) {
  const rel = `src/vue/components/${file}`;
  const source = fs.readFileSync(path.join(COMPONENTS, file), "utf8");

  const { descriptor, errors } = parse(source, { filename: file });
  if (errors.length || !descriptor.template?.ast) continue;

  const children = descriptor.template.ast.children ?? [];

  /* 有没有前导注释？没有就跳过 —— 绝大多数组件走这条路 */
  const firstMeaningful = children.find(
    (c) => c.type === NODE_ELEMENT || c.type === NODE_COMMENT,
  );
  if (!firstMeaningful || firstMeaningful.type !== NODE_COMMENT) continue;

  /* 非注释的顶层节点数是几个？只有 1 个才可能被「注释把单根变成多根」。 */
  const elementRoots = children.filter((c) => c.type === NODE_ELEMENT);
  if (elementRoots.length !== 1) continue;

  /* ⚠️ 根元素带 v-if 的组件不算问题。
     UiBreadcrumb / UiSteps / UiPagination / UiSkeleton 都是这个形状：
     根元素 `<nav v-if="items.length > 0">`。v-if 为真时 DOM 里只有一个
     元素，`wrapper.classes()` 照常工作；为假时根本没有元素可取 ——
     那时「fragment」已经是组件的契约，测试也按这个写。
     给这种组件报错等于要求它把注释挪走，而挪走没有任何收益。

     判断方式：根元素的 props 里有 name === "if"。 */
  const root = elementRoots[0];
  const hasConditional= (root.props ?? []).some((p) => p.name === "if");
  if (hasConditional) continue;

  const line = source.slice(0, firstMeaningful.loc.start.offset).split("\n").length;
  problems.push(
    `${rel}:${line} 根元素之前的注释把「单根组件」变成了 fragment —— ` +
      `单测里 wrapper.classes() 会全空。把注释移进根元素内部`,
  );
}

if (LIST_ONLY) {
  console.log(`\n检查 ${files.length} 个 .vue 组件`);
  if (problems.length) {
    console.log("\n有问题：");
    for (const p of problems) console.log(`  · ${p}`);
  } else {
    console.log("全部通过。");
  }
  console.log("");
  process.exit(0);
}

if (problems.length) {
  console.error(`\n✗ .vue 模板单根被注释破坏（${problems.length} 项）：`);
  for (const p of problems) console.error(`  · ${p}`);
  console.error(
    "\n本来只有一个根元素的组件，在它前面加 HTML 注释会变成 fragment：\n" +
      "页面看不出来，但单测的 wrapper.classes() / attributes() 会全部落空。\n" +
      "把注释移进根元素内部即可（内部的注释完全正常）。\n",
  );
  process.exit(1);
}

console.log(`✓ .vue 模板结构完整（${files.length} 个组件，单根未被注释破坏）`);
