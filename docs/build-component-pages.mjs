#!/usr/bin/env node
/* ============================================================
   组件页生成器：Markdown（唯一源）→ 文档站页面
   ------------------------------------------------------------
   输入：docs-dev/components/*.md（六段契约，维护者写）
   输出：docs/components/*.html（使用者看）
         docs/src/docs/component-nav.ts（侧栏数据）

   为什么要有这一层：
     同一份组件说明如果既写 Markdown 又写一遍 HTML，两份迟早分叉 ——
     这个仓库已经踩过「演示一份、代码块另一份」。让 Markdown 当唯一源，
     站点页由它生成，改一处两边同步。

   零依赖：不引 markdown-it / marked。只支持六段文档用到的语法
   （标题、段落、列表、表格、代码块、行内代码、粗体、链接）。

   用法：
     node docs/build-component-pages.mjs
     node docs/build-component-pages.mjs --check   只校验产物是否最新
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "docs-dev", "components");
const OUT_DIR = path.join(ROOT, "docs", "components");
const NAV_FILE = path.join(ROOT, "docs", "src", "docs", "component-nav.ts");

const CHECK = process.argv.includes("--check");

/* 分组：决定侧栏分类与页面顺序。组件页没有分组信息时落到「其他」。 */
const CATEGORIES = [
  {
    id: "form",
    title: "表单字段",
    slugs: [
      "field", "input", "textarea", "select", "switch", "checkbox-group",
      "radio-group", "segmented", "filter-chips", "stepper", "upload",
      "slider", "card-select", "multi-select", "date-picker",
    ],
  },
  {
    id: "overlay",
    title: "浮层与反馈",
    slugs: ["modal", "drawer", "popover", "tooltip", "toast", "tabs", "pagination"],
  },
  {
    id: "structure",
    title: "结构与导航",
    slugs: [
      "site-header", "site-footer", "page-head", "card", "prose",
      "side-nav", "breadcrumb", "list", "steps", "step-tabs", "back-to-top",
    ],
  },
  {
    id: "content",
    title: "内容占位",
    slugs: ["empty", "skeleton"],
  },
  {
    id: "theme",
    title: "主题与语言",
    slugs: ["theme-picker", "theme-toggle", "locale-provider"],
  },
  {
    id: "common",
    title: "通用",
    slugs: ["icon", "icon-button", "visually-hidden"],
  },
];

/* ---------- 极简 Markdown 渲染 ---------- */

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 行内：`code`、**bold**、[text](url)。顺序很重要 —— 先 code 再 bold。 */
function inline(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="link-brand">$1</a>');
  /* 反引号里的内容已经被转义，不需要再处理 */
  return out;
}

/** 表格单元格：允许行内语法，但 | 分隔由调用方切好 */
function cell(text) {
  return inline(text.trim());
}

function slugify(text, level, index) {
  const ascii = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii ? `${level}-${ascii}` : `${level}-${index}`;
}

/**
 * 渲染 Markdown 主体。
 * 六段文档用到的语法：h1/h2、段落、有序/无序列表、表格、代码块、
 * 引用块、水平线。够用即可，不追求完整 CommonMark。
 */
function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let i = 0;
  let h2 = 0;
  let h3 = 0;
  let title = "";

  while (i < lines.length) {
    const line = lines[i];

    /* 演示占位：<!-- demo: input --> → 挂载点。
       必须放在最前面：段落分支会把任意非空行吞掉，放后面就轮不到它。
       用 trim() 是因为 CRLF 文件读进来行尾带 
。 */
    const demoMatch = line.trim().match(/^<!--\s*demo:\s*([\w-]+)\s*-->$/);
    if (demoMatch) {
      html.push(`<div class="demo"><div data-demo="${demoMatch[1]}"></div></div>`);
      i += 1;
      continue;
    }

    /* 代码块 */
    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      const lang = fence[1];
      const buf = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        buf.push(lines[i]);
        i += 1;
      }
      i += 1;
      const cls = lang ? ` class="lang-${lang}"` : "";
      html.push(`<pre${cls}>${escapeHtml(buf.join("\n"))}</pre>`);
      continue;
    }

    /* 标题 */
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      if (level === 1) {
        title = text;
        html.push(`<h1>${inline(text)}</h1>`);
      } else if (level === 2) {
        h2 += 1;
        html.push(`<h2 id="${slugify(text, "h2", h2)}">${inline(text)}</h2>`);
      } else if (level === 3) {
        h3 += 1;
        html.push(`<h3 id="${slugify(text, "h3", h3)}">${inline(text)}</h3>`);
      } else {
        html.push(`<h4>${inline(text)}</h4>`);
      }
      i += 1;
      continue;
    }

    /* 水平线 */
    if (/^---+\s*$/.test(line)) {
      html.push('<hr class="rule">');
      i += 1;
      continue;
    }

    /* 引用块 */
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      html.push(`<div class="note">${inline(buf.join(" "))}</div>`);
      continue;
    }

    /* 表格：表头行 + 分隔行 */
    if (line.includes("|") && /^\s*\|/.test(line) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? "")) {
      const rows = [];
      const header = line
        .split("|")
        .slice(1, -1)
        .map(cell);
      i += 2;
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(
          lines[i]
            .split("|")
            .slice(1, -1)
            .map(cell),
        );
        i += 1;
      }
      const thead = `<thead><tr>${header.map((c) => `<th>${c}</th>`).join("")}</tr></thead>`;
      const tbody = rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
        .join("");
      html.push(`<div class="tablewrap"><table>${thead}<tbody>${tbody}</tbody></table></div>`);
      continue;
    }

    /* 列表（有序 / 无序），支持一层嵌套 */
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const tag = ordered ? "ol" : "ul";
      const items = [];
      while (i < lines.length && /^(\s*)([-*]|\d+\.)\s+/.test(lines[i])) {
        const match = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
        const indent = match[1].length;
        const text = match[3];
        if (indent >= 2 && items.length > 0) {
          /* 嵌套：接到上一项末尾 */
          items[items.length - 1] += `<ul><li>${inline(text)}</li></ul>`;
        } else {
          items.push(`<li>${inline(text)}</li>`);
        }
        i += 1;
      }
      /* 嵌套时上一项的内联内容后面直接接 ul，需要拆开 */
      const rendered = items
        .map((item) => item.replace(/<\/li><ul>/g, "<ul>").replace(/<\/ul><\/ul>/g, "</ul>"))
        .join("");
      html.push(`<${tag} class="md-list">${rendered}</${tag}>`);
      continue;
    }

    /* 空行 */
    if (line.trim() === "") {
      i += 1;
      continue;
    }

    /* 段落：连续非空行合并 */
    const buf = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,4})\s/.test(lines[i]) &&
      !/^```/.test(lines[i]) &&
      !/^\s*\|/.test(lines[i]) &&
      !/^\s*([-*]|\d+\.)\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^---+\s*$/.test(lines[i])
    ) {
      buf.push(lines[i]);
      i += 1;
    }
    html.push(`<p class="sub">${inline(buf.join(" "))}</p>`);
  }

  return { html: html.join("\n"), title };
}

/* ---------- 页面模板 ---------- */

/** 组件页在 docs/components/ 下，所有资源路径比根页面多一级 */
function pageTemplate({ title, html, slug }) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · 组件 · 通用 UI 规范</title>
<link rel="stylesheet" href="../../src/styles/index.css">
<link rel="stylesheet" href="../docs.css">
<link rel="stylesheet" href="../nav.css">
<link rel="stylesheet" href="components-page.css">
</head>
<body>

<div class="container">

  <div class="head">
    <!-- 标题由 Markdown 的 h1 提供，这里只留面包屑 ——
         两边都渲染 h1 会让页面出现两行同样的标题。 -->
    <p class="crumb"><a href="../components.html" class="link-brand">组件</a> / ${escapeHtml(title)}</p>
  </div>

  <div class="component-doc" data-component="${slug}">
${html}
  </div>

</div>
<!-- 页脚与页头同源：链接和版本号在 docs/src/docs/site.ts -->
<div id="docs-footer"></div>

<script type="module" src="../src/docs/main.ts"></script>
</body>
</html>
`;
}

/* ---------- 主流程 ---------- */

if (!fs.existsSync(SRC_DIR)) {
  console.error(`✗ 找不到 ${path.relative(ROOT, SRC_DIR)}`);
  process.exit(1);
}

const files = fs
  .readdirSync(SRC_DIR)
  .filter((f) => f.endsWith(".md") && f !== "README.md")
  .sort();

/* 导航里不要组件英文名（「UiField 字段容器」→「字段容器」）。
   页面标题仍保留全名 —— 那里需要说明它是哪个组件。 */
function navTitleOf(title, slug) {
  const stripped = title.replace(/^Ui[A-Za-z0-9]+\s+/, "").trim();
  return stripped || slug;
}

const pages = files.map((file) => {
  const slug = path.basename(file, ".md");
  const markdown = fs.readFileSync(path.join(SRC_DIR, file), "utf8");
  const { html, title } = renderMarkdown(markdown);
  const full = title || slug;
  return { slug, title: full, navTitle: navTitleOf(full, slug), html };
});

/* 生成导航数据：分类 + 每类的组件 */
const bySlug = new Map(pages.map((p) => [p.slug, p]));
const used = new Set();
const navGroups = [];

for (const category of CATEGORIES) {
  const items = category.slugs
    .filter((slug) => bySlug.has(slug))
    .map((slug) => {
      used.add(slug);
      const page = bySlug.get(slug);
      return { slug, title: page.navTitle };
    });
  /* 只保留 id / title / items —— slugs 是生成器的中间数据，不该进产物 */
  if (items.length > 0) navGroups.push({ id: category.id, title: category.title, items });
}

const leftovers = pages.filter((p) => !used.has(p.slug));
if (leftovers.length > 0) {
  navGroups.push({
    id: "other",
    title: "其他",
    items: leftovers.map((p) => ({ slug: p.slug, title: p.navTitle })),
  });
}

const navSource = `/* ============================================================
   组件页导航数据 —— 由 docs/build-component-pages.mjs 生成
   ------------------------------------------------------------
   不要手改。改组件页请编辑 docs-dev/components/*.md 后重新生成：
     node docs/build-component-pages.mjs
   ============================================================ */

export interface ComponentNavItem {
  slug: string;
  title: string;
}

export interface ComponentNavGroup {
  id: string;
  title: string;
  items: ComponentNavItem[];
}

export const COMPONENT_NAV: ComponentNavGroup[] = ${JSON.stringify(navGroups, null, 2)};
`;

/* ---------- 写出（或校验） ---------- */

fs.mkdirSync(OUT_DIR, { recursive: true });

const problems = [];

for (const page of pages) {
  const outFile = path.join(OUT_DIR, `${page.slug}.html`);
  const content = pageTemplate(page);
  if (CHECK) {
    if (!fs.existsSync(outFile)) {
      problems.push(`缺少产物：docs/components/${page.slug}.html`);
    } else if (fs.readFileSync(outFile, "utf8") !== content) {
      problems.push(`产物过期：docs/components/${page.slug}.html`);
    }
  } else {
    fs.writeFileSync(outFile, content);
  }
}

/* 清掉源已删除的旧产物 */
const expected = new Set(pages.map((p) => `${p.slug}.html`));
for (const file of fs.readdirSync(OUT_DIR)) {
  if (!file.endsWith(".html")) continue;
  if (!expected.has(file)) {
    if (CHECK) {
      problems.push(`多余的产物：docs/components/${file}（源已删除）`);
    } else {
      fs.unlinkSync(path.join(OUT_DIR, file));
    }
  }
}

if (CHECK) {
  if (problems.length > 0) {
    console.error(`\n✗ 组件页未同步（${problems.length} 项）：`);
    for (const p of problems) console.error(`  · ${p}`);
    console.error("\n运行 node docs/build-component-pages.mjs 重新生成。\n");
    process.exit(1);
  }
  console.log(`✓ 组件页已同步（${pages.length} 个）`);
} else {
  fs.writeFileSync(NAV_FILE, navSource);
  console.log(`✓ 生成 ${pages.length} 个组件页 → docs/components/`);
  console.log(`✓ 导航数据 → docs/src/docs/component-nav.ts（${navGroups.length} 个分组）`);
}
