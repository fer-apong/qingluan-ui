#!/usr/bin/env node
/* ============================================================
   组件页内容规范检查
   ------------------------------------------------------------
   查三件事，都是「结构完整但内容空着」这一类：

     ① 每个演示标记后面必须紧跟一个代码块
        演示与代码必须同源（DEVELOPMENT.md §2 第 2 条）。只挂演示不写代码，
        读者拿不到能复制的片段；只写代码不挂演示，代码是没验证过的。
        生成器把「演示 + 紧邻代码块」渲染成左右并排，这条规则与那个
        配对逻辑是同一件事的两面。

     ② 演示岛与注册表双向对账
        页面上的每个演示（组件页的 <!-- demo: --> 与手写页的 data-demo）
        都必须在 demos/index.ts 注册 —— 名字写错时页面只留一个空 div，
        控制台一条警告，构建照常成功。
        反向同理：FORM_DEMOS 是静态 import，注册了却没人挂载的名字
        照常打进入口 chunk —— 死代码，一样静默。两个方向都对上，
        「页面上的每个名字在注册表里、注册表里的每个名字在页面上」才闭环。

     ③ 六段齐全且 ⑤ 边界非空
        「边界」空着等于这个组件没做完（DEVELOPMENT.md §9 硬规矩 1）。

   用法：
     node scripts/check-component-pages.mjs
     node scripts/check-component-pages.mjs --list   只列出，不判失败
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = path.join(ROOT, "docs-dev", "components");
const ROOT_DOCS = path.join(ROOT, "docs");
const REGISTRY = path.join(ROOT, "docs", "src", "docs", "demos", "index.ts");
const LIST_ONLY = process.argv.includes("--list");

/* 演示标记后面允许先出现这些「不算内容」的行，再要求代码块。
   只允许空行：说明文字一旦插在中间，那段代码就不再属于上面那个演示。 */
const DEMO_RE = /<!--\s*demo:\s*([a-z0-9-]+)\s*-->/g;
/* 排版标记：必须在演示标记的**上一行**。写反顺序或写错值时演示会退回
   左右分栏 —— 对横向需要空间的演示（标签多、表格宽）就是内容被裁掉。
   这里查两件事：标记值只能是 stack；标记后面必须紧跟演示标记。 */
const LAYOUT_RE = /<!--\s*demo-layout:\s*([\w-]+)\s*-->/g;
const SECTIONS = ["①", "②", "③", "④", "⑤", "⑥"];

function read(file) {
  return fs.readFileSync(file, "utf8");
}

/* ---------- 演示岛注册表：从 index.ts 里取 `名字: 组件` 与 `"名字": 组件` ---------- */
function registeredDemos() {
  const text = read(REGISTRY);
  const names = new Set();
  for (const m of text.matchAll(/^\s{2}"?([a-z0-9-]+)"?\s*:/gm)) names.add(m[1]);
  /* 部分岛由工厂生成（modalVariants / drawerVariants），源码里没有字面量 ——
     从调用处的键取，保持「注册名只有一份真相」。
     键可能带引号（size-sm）也可能不带（confirm），两种都要认。
     ⚠️ 新增一个 <名字>Variants 工厂时，把名字加进下面的前缀列表。 */
  for (const prefix of ["modal", "drawer", "popover"]) {
    /* 从 `<prefix>Variants({` 起，截到下一个 `})` 为止。
       不用一条大正则：转义层次一错就静默匹配不到，而这里正需要它准。 */
    const start = text.indexOf(`${prefix}Variants({`);
    if (start === -1) continue;
    const end = text.indexOf("})", start);
    if (end === -1) continue;
    const block = text.slice(start, end);
    for (const m of block.matchAll(/^\s*"?([a-z0-9-]+)"?\s*:/gm)) {
      names.add(`${prefix}-${m[1]}`);
    }
  }
  return names;
}

const files = fs
  .readdirSync(SRC_DIR)
  .filter((f) => f.endsWith(".md") && f !== "README.md")
  .sort();

const demos = registeredDemos();
const usedDemos = new Set(); // 页面上真正挂载的名字（组件页 + 手写页），供反向对账
const problems = [];
const stats = { pages: 0, demos: 0, paired: 0 };

for (const file of files) {
  const rel = `docs-dev/components/${file}`;
  const text = read(path.join(SRC_DIR, file));
  stats.pages += 1;

  /* ① 演示后面紧跟代码块，且排版标记写法正确 */
  for (const m of text.matchAll(LAYOUT_RE)) {
    if (m[1] !== "stack") {
      problems.push(
        `${rel}：未知的排版标记 demo-layout:${m[1]} —— 只支持 stack（上下排）`,
      );
    }
    /* 标记后面（跳过空行）必须紧跟演示标记，否则那个标记不起作用：
       生成器读的是「演示标记之前最后一次看到的 layout」。 */
    const after = text.slice(m.index + m[0].length);
    const nextLine = after.replace(/^(?:[ \t]*\r?\n)+/, "").split(/\r?\n/, 1)[0] ?? "";
    if (!/^<!--\s*demo:\s*[a-z0-9-]+\s*-->$/.test(nextLine.trim())) {
      problems.push(
        `${rel}：demo-layout 标记后面必须紧跟演示标记 —— 它不生效时演示会退回左右分栏`,
      );
    }
  }

  for (const m of text.matchAll(DEMO_RE)) {
    stats.demos += 1;
    usedDemos.add(m[1]);
    const after = text.slice(m.index + m[0].length);
    /* 跳过空行，看下一行是不是代码围栏 */
    const nextLine = after.replace(/^(?:[ \t]*\r?\n)+/, "").split(/\r?\n/, 1)[0] ?? "";
    if (/^```/.test(nextLine)) {
      stats.paired += 1;
    } else {
      problems.push(
        `${rel}：演示 "${m[1]}" 后面没有紧跟代码块 —— 读者拿不到能复制的片段`,
      );
    }

    /* ② 演示岛必须注册 */
    if (!demos.has(m[1])) {
      problems.push(`${rel}：演示 "${m[1]}" 没有在 demos/index.ts 注册，页面会留一块空白`);
    }
  }

  /* ③ 六段齐全、边界非空 */
  const headings = [...text.matchAll(/^##\s+(.+)$/gm)].map((x) => x[1].trim());
  for (const sec of SECTIONS) {
    if (!headings.some((h) => h.startsWith(sec))) {
      problems.push(`${rel}：缺少第 ${sec} 段`);
    }
  }
  /* 取 ⑤ 与 ⑥ 之间的正文。⚠️ 不能写 (?=^##\s+⑥|\s*$) ——
     `\s*$` 在 m 标志下会命中任意行尾，把捕获组截成空串。 */
  const boundary = /^##\s+⑤[^\n]*\n([\s\S]*?)^##\s+⑥/m.exec(text);
  if (boundary) {
    const body = boundary[1]
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\s+/g, "");
    if (body.length < 10) {
      problems.push(`${rel}：第 ⑤ 段「边界」是空的 —— 视为该组件未完成`);
    }
  }
}

if (LIST_ONLY) {
  console.log(
    `\n${stats.pages} 页，${stats.demos} 个演示，${stats.paired} 个配了代码块`,
  );
  console.log(problems.length ? `\n${problems.join("\n")}` : "\n全部合规。");
  process.exit(0);
}

/* ---------- 手写页面的演示：注册全查，配代码块只查教学页 ----------
   基础 / 体系 / 指南这几页是手写 HTML，演示直接写
   `<div data-demo="名字"></div>`。这类页面不走 Markdown 生成器，
   上面那套 DEMO_RE 管不到它们 —— 实测 typesetting.html 第一版九个
   演示只有活的效果、一段代码都没有，而 check 全部通过，
   因为检查只扫 docs-dev/components/。

   两条规则的覆盖面刻意不同：

   ② 注册检查覆盖每一页 docs/*.html。data-demo 写错名字时页面只留
      一个空 div、控制台一条警告、构建照常成功，只能在这里拦。

   「演示后面必须紧跟 <pre>」只查「教学型」页面。
   index.html（首页）是「接上之后长这样」的展示；
   form.html / components.html 等规范页的演示是整体外观示例，
   代码块按章节分散写，不是「一个演示配一段代码」。
   这两类都不该套用这条规则 —— 否则为了过检查得给展示型演示硬凑代码。

   typesetting.html / i18n.html / pages.html 属于教学型：每个演示都要能复制。
   pages.html 尤其要紧 —— 它的演示就是「可复制的骨架」本身，
   演示与代码不一致等于教错。 */
const DEMO_HTML_RE = /data-demo="([a-z0-9-]+)"/g;
const TEACHING_PAGES = new Set([
  "typesetting.html",
  "i18n.html",
  "pages.html",
  /* 区块页：演示就是可复制的装配代码本身，「演示 + 紧跟代码块」更不能破 */
  "block-form.html",
  "block-login.html",
]);
const htmlPages = fs
  .readdirSync(ROOT_DOCS)
  .filter((f) => f.endsWith(".html"))
  .sort();
stats.htmlPages = htmlPages.length;

for (const file of htmlPages) {
  const rel = `docs/${file}`;
  const text = read(path.join(ROOT_DOCS, file));
  for (const m of text.matchAll(DEMO_HTML_RE)) {
    stats.specDemos = (stats.specDemos ?? 0) + 1;
    usedDemos.add(m[1]);
    /* ② 演示岛必须在 demos/index.ts 注册 —— 每一页都查 */
    if (!demos.has(m[1])) {
      problems.push(`${rel}：演示 "${m[1]}" 没有在 demos/index.ts 注册，页面会留一块空白`);
    }
    if (!TEACHING_PAGES.has(file)) continue;
    /* 从演示挂载点往后：跳过它自己的 </div> 与外层包裹的 </div>，
       再跳过空行，下一段必须是 <pre>。 */
    const after = text.slice(m.index + m[0].length);
    const stripped = after
      .replace(/^[^<]*/, "")          // 挂载标签自身的收尾与文本
      .replace(/^(?:<\/div>\s*)+/, "") // 一层或多层包裹盒（.tsdemo / .demo）
      .replace(/^(?:\s*\r?\n)+/, "");
    if (!/^<pre[\s>]/.test(stripped)) {
      problems.push(
        `${rel}：演示 "${m[1]}" 后面没有紧跟代码块 —— 手写页面同样要「演示 + 可复制代码」成对`,
      );
    }
  }
}

/* ---------- 反向对账：注册了却没有任何页面挂载 ----------
   FORM_DEMOS 是静态 import：注册表里没人按名字挂载的条目，其组件
   照常打进入口 chunk —— 死代码，构建不报错、页面也看不出。
   （组件本体仍被 variant 工厂引用时，删注册行不影响它继续被用。） */
for (const name of demos) {
  if (!usedDemos.has(name)) {
    problems.push(
      `demos/index.ts：演示 "${name}" 注册了但没有任何页面挂载 —— 从注册表删掉这一行，或补上挂载点`,
    );
  }
}

if (problems.length) {
  console.error(`\n✗ 组件页内容规范（${problems.length} 项）：`);
  for (const p of problems) console.error(`  · ${p}`);
  console.error(
    "\n  规则：每个 <!-- demo: xxx --> 后面必须紧跟一个 ```vue 代码块；\n" +
      "  演示岛要在 docs/src/docs/demos/index.ts 注册；六段齐全，⑤ 边界不能空。\n" +
      "  docs/*.html 的 data-demo 同样要注册；注册了却没人挂载的名字要删掉或补挂载点。\n" +
      "  示例见 docs-dev/components/input.md。\n",
  );
  process.exit(1);
}

console.log(
  `✓ 组件页内容规范（${stats.pages} 页 / ${stats.demos} 个演示全部配代码块，六段齐全；` +
    `${stats.htmlPages} 个手写页 / ${stats.specDemos ?? 0} 个挂载点已对注册，` +
    `${demos.size} 个注册名全部有人挂载）`,
);
