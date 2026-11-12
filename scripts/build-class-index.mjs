#!/usr/bin/env node
/**
 * 类名索引生成器
 * ─────────────────────────────────────────────────────────
 * 用法：
 *   node scripts/build-class-index.mjs          → 重新生成
 *   node scripts/build-class-index.mjs --check  → 只校验是否同步
 *
 * 数据来源是 src/styles 下随包发布的样式表，产物是：
 *   src/styles/classes.json    机器可读清单（**随包发布**，使用方可直接查）
 *   docs/classes.json          同一份内容的副本，文档站用
 *   docs/classes.html          页面里 <!-- CLASSES:BEGIN/END --> 之间的表格
 *
 * ⚠️ 为什么要发一份进包：使用方拿到的是 18 个 CSS 文件，没有任何索引 ——
 *    想确认「有没有现成的类」只能通读或用 grep 猜关键词。结果就是
 *    「规范里预置了，但用户不知道，于是自己再写一遍」。
 *    这份 JSON 只有几十 KB，配合包内 README 的速查表，是发现性的根治。
 *
 * 为什么必须生成：手写速查表一定会在某次改样式后失真，而失真的速查表
 * 比没有更糟 —— 读者照着写类名，结果没效果。以样式表为唯一来源，
 * `--check` 可以在校验流程里发现漂移。
 *
 * 分组只认 `====` 包起来的大分节（如「4. 按钮」）。
 * `----` 之类的小注释当成该类的说明文字，不再单独成组。
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STYLE_DIR = path.join(ROOT, "src", "styles");
const DOCS_DIR = path.join(ROOT, "docs");
const JSON_OUT = path.join(DOCS_DIR, "classes.json");
/* 随包发布的同一份清单。src/styles 的复制规则是 *.css / *.json，
   所以放在这里会自动进 dist-package 与 npm 包。 */
const PKG_JSON_OUT = path.join(STYLE_DIR, "classes.json");
const PAGE = path.join(DOCS_DIR, "classes.html");
const CHECK = process.argv.includes("--check");

const BEGIN = "<!-- CLASSES:BEGIN -->";
const END = "<!-- CLASSES:END -->";

/* 随包发布的样式表。tokens / fonts 不产生类名，index / latin 只是入口。 */
const SOURCES = [
  { file: "base.css", kind: "基础", fallback: "基础元素" },
  { file: "layout.css", kind: "布局", fallback: "布局" },
  { file: "components.css", kind: "组件", fallback: "组件" },
  { file: "components-structure.css", kind: "组件", fallback: "结构组件" },
  { file: "components-overlay.css", kind: "组件", fallback: "浮层组件" },
  { file: "components-content.css", kind: "组件", fallback: "内容组件" },
  { file: "text.css", kind: "文字", fallback: "行内文字" },
  { file: "prose.css", kind: "长文", fallback: "长文排版" },
  { file: "utilities.css", kind: "行为", fallback: "行为工具类" },
];

/** 去掉注释但保留换行，行号不变 */
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

function commentLines(body) {
  return body
    .split("\n")
    .map((l) => l.replace(/^[\s*=/-]+|[\s*=/-]+$/g, "").trim())
    .filter(Boolean);
}

/** 说明文字：压成一行。
 *
 * 拼接规则按行尾字符决定要不要补空格：
 *   行尾是中文（含中文标点）→ 直接接下一行
 *   行尾是拉丁字母 / 数字 / 代码符号 → 补一个空格，避免两段黏成一个词
 * 否则「…col-grow-5」+「等分不需要…」会拼成
 * 「…col-grow-5 等分不需要…」，读起来像漏了句号。
 */
function commentText(body) {
  /* 中文汉字 + 中文标点 + 全角符号 */
  const CJK = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]$/;
  return commentLines(body).reduce(
    (acc, line, i) => (i === 0 ? line : acc + (CJK.test(acc) ? "" : " ") + line),
    "",
  ).replace(/\s+/g, " ").trim();
}

/** 组标题：横幅注释里紧跟分隔线的那一行。
    以 ⚠️ 开头的是提醒而非分节名，返回空串交给调用方兜底。 */
function bannerTitle(body) {
  const lines = commentLines(body);
  if (!lines.length) return "";
  const first = lines[0];
  if (first.startsWith("⚠")) return "";
  return first.slice(0, 40);
}

/**
 * 收集所有注释：行号、是否大分节（含 ==== 分隔行）、标题或说明。
 */
function collectComments(raw) {
  const out = [];
  const re = /\/\*([\s\S]*?)\*\//g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    const body = m[1];
    const line = raw.slice(0, m.index).split("\n").length;
    const banner = /^[\s]*=+/m.test(body);
    const title = banner ? bannerTitle(body) : "";
    /* 文件开头的横幅讲的是「这个文件放什么」，不是分节名。
       把它当组标题，紧挨着的一两条规则就会单独成组。 */
    const isHeader = title && out.length === 0 && line <= 3;
    if (title && !isHeader) {
      out.push({ line, banner: true, text: title });
    } else {
      const text = commentText(body);
      if (text) out.push({ line, banner: false, text });
    }
  }
  return out;
}

/** 把 CSS 拆成规则：选择器 + 起始行 + 所处 @media */
function parseRules(css) {
  const clean = stripComments(css);
  const rules = [];
  let i = 0;
  let depth = 0;
  let buffer = "";
  let media = "";
  let line = 1;
  /* 选择器第一行所在行号。规则的行号必须取「读选择器时」的位置，
     不能等遇到 { 才记 —— 那时已经跨过选择器，报出来的行号会偏后。 */
  let preludeLine = 1;

  while (i < clean.length) {
    const ch = clean[i];
    if (ch === "\n") {
      line++;
      /* ⚠️ 换行必须和空格一样压成单个空格。
         之前只处理了 space / \t / \r，LF 换行被直接跳过，于是跨行的选择器
         （`.a,\n.b`）在 LF 工作区产出 `.a,.b`、在 CRLF 工作区产出 `.a, .b` ——
         `--check` 的结果取决于这台机器的换行符，表现为「什么都没改却报不同步」。
         现在两种换行产出同一份索引。 */
      if (buffer && !buffer.endsWith(" ")) buffer += " ";
      i++;
      continue;
    }
    if (ch === " " || ch === "\t" || ch === "\r") {
      /* 选择器里的空白不能直接丢：`tr.hl td` 丢掉空格会变成 `tr.hltd`，
         凭空造出一个不存在的类。压成单个空格即可。 */
      if (buffer && !buffer.endsWith(" ")) buffer += " ";
      i++;
      continue;
    }

    if (ch === "{") {
      const prelude = buffer.trim();
      buffer = "";
      if (!prelude) { depth++; i++; continue; }

      if (prelude.startsWith("@media")) {
        media = prelude.replace(/^@media\s*/, "");
        depth++;
        i++;
        continue;
      }
      if (prelude.startsWith("@")) {
        let d = 1;
        i++;
        while (i < clean.length && d > 0) {
          if (clean[i] === "{") d++;
          else if (clean[i] === "}") d--;
          else if (clean[i] === "\n") line++;
          i++;
        }
        continue;
      }
      rules.push({ prelude, media, line: preludeLine });
      i++;
      continue;
    }

    if (ch === "}") {
      if (depth > 0) depth--;
      if (depth === 0) media = "";
      buffer = "";
      i++;
      continue;
    }

    if (ch === ";") { buffer = ""; i++; continue; }

    /* 缓冲区为空表示这是选择器的第一个字符 */
    if (!buffer) preludeLine = line;
    buffer += ch;
    i++;
  }
  return rules;
}

/* 只认选择器里出现的类名，避免把 font-family 里的 ".woff2" 当类 */
const CLASS_RE = /\.(-?[a-zA-Z_][a-zA-Z0-9_-]*)/g;
const classesIn = (prelude) => new Set([...prelude.matchAll(CLASS_RE)].map((m) => m[1]));

/* ---------- 演示索引：只算 <pre> 之外的真实渲染 ---------- */
function demoIndex() {
  const index = new Map();
  /* 排除自身：这个页面列的就是全部类，把它算作「有演示」没有意义，
     而且它的外层容器会把整页文本当成片段。 */
  for (const file of fs.readdirSync(DOCS_DIR)
    .filter((f) => f.endsWith(".html") && f !== "classes.html")
    .sort()) {
    const body = fs.readFileSync(path.join(DOCS_DIR, file), "utf8").replace(/<pre[\s\S]*?<\/pre>/g, " ");
    for (const m of body.matchAll(/class="([^"]*)"/g)) {
      for (const name of m[1].split(/\s+/)) {
        if (!name) continue;
        if (!index.has(name)) index.set(name, new Set());
        index.get(name).add(file.replace(/\.html$/, ""));
      }
    }
  }

  /* Vue 组件渲染出来的结构在静态 HTML 里没有 class 属性，
     但确实每页都看得见（页头、页脚就在页面顶上和底下）。
     扫一遍组件源码，把这些类记到「组件」页名下。 */
  const vueDir = path.join(ROOT, "src", "vue", "components");
  if (fs.existsSync(vueDir)) {
    for (const file of fs.readdirSync(vueDir).filter((f) => f.endsWith(".vue"))) {
      const body = fs.readFileSync(path.join(vueDir, file), "utf8").replace(/<style[\s\S]*?<\/style>/g, " ");
      for (const m of body.matchAll(/class="([^"]*)"/g)) {
        for (const name of m[1].split(/\s+/)) {
          if (!name || name.includes("{") || name.includes("}")) continue;
          if (!index.has(name)) index.set(name, new Set());
          index.get(name).add("components");
        }
      }
      /* :class="{ 'a': cond }" 里的键也是真实类名 */
      for (const m of body.matchAll(/:class="([^"]*)"/g)) {
        for (const t of m[1].matchAll(/'([a-z][a-z0-9_-]*)'/g)) {
          const name = t[1];
          if (!name.includes("-") && !name.includes("_") && name !== "is-active") continue;
          if (!index.has(name)) index.set(name, new Set());
          index.get(name).add("components");
        }
      }
    }
  }
  return index;
}

const demos = demoIndex();

const groups = [];
const seen = new Set();

for (const src of SOURCES) {
  const file = path.join(STYLE_DIR, src.file);
  if (!fs.existsSync(file)) continue;
  const raw = fs.readFileSync(file, "utf8");
  const comments = collectComments(raw);
  const rules = parseRules(raw);

  const groupOf = new Map();
  const groupOrder = [];

  for (const rule of rules) {
    const names = classesIn(rule.prelude);
    if (!names.size) continue;

    /* 该规则之前最近的注释：大分节决定组，任意注释都可当说明 */
    let banner = null;
    let note = "";
    for (const c of comments) {
      if (c.line > rule.line) break;
      if (c.banner) { banner = c.text; note = ""; }
      else note = c.text;
    }
    const title = banner || src.fallback;
    if (!groupOf.has(title)) {
      groupOf.set(title, []);
      groupOrder.push(title);
    }

    for (const name of names) {
      if (seen.has(name)) continue;
      seen.add(name);
      groupOf.get(title).push({
        name,
        /* 说明整段保留，不做截断 —— 注释是写给下一个读代码的人的，
           截在「而且这」这种地方等于把信息毁了。表格靠 CSS 换行。 */
        note,
        kind: src.kind,
        file: src.file,
        line: rule.line,
        selector: rule.prelude.replace(/\s+/g, " ").slice(0, 80),
        media: rule.media,
        demos: [...(demos.get(name) || [])],
        snippet: "",
      });
    }
  }

  /* 第一个分节注释之前的那几条规则没有组名，落到 fallback 里。
     它们其实是下一节的成员，并入后面的组，不要单独成组。 */
  const local = groupOrder
    .filter((t) => groupOf.get(t).length)
    .map((t) => ({ title: t, kind: src.kind, file: src.file, classes: groupOf.get(t) }));
  if (local.length > 1 && local[0].title === src.fallback) {
    local[1].classes = [...local[0].classes, ...local[1].classes];
    local.shift();
  }
  groups.push(...local);
}

/* 片段：找用到该类的真实元素，简化成 tag + class + 文本 */
const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr"]);

function findSnippet(page, cls) {
  const body = fs.readFileSync(path.join(DOCS_DIR, `${page}.html`), "utf8")
    .replace(/<pre[\s\S]*?<\/pre>/g, " ");
  const tagRe = /<([a-zA-Z][a-zA-Z0-9]*)\b([^>]*\bclass="([^"]*)"[^>]*)>([\s\S]*?)<\/\1>/g;
  let best = null;
  let m;
  while ((m = tagRe.exec(body)) !== null) {
    if (!m[3].split(/\s+/).includes(cls)) continue;
    const inner = m[4].replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    /* 文本短就带上（看得出这是什么内容），长了就换成省略号 ——
       截一半的句子比省略号更难读。 */
    const shown = inner && inner.length <= 16 ? inner : "…";
    const snippet = `<${m[1]} class="${m[3].trim()}">${shown}</${m[1]}>`;
    /* 同一个类出现多次时，取子元素最少、文本最短的那处。
       `.container` 这类外层容器在每页都包着全部内容，直接取第一处
       会把整页文本塞进表格；取子元素最少、文字最短的才是典型用法。 */
    const childCount = (m[4].match(/<[a-zA-Z]/g) || []).length;
    const score = childCount * 1000 + inner.length * 2 + snippet.length;
    if (!best || score < best.score) best = { text: snippet, score };
  }

  /* 空元素（input / img）没有闭合标签，上面的成对匹配抓不到，
     单独按开始标签再找一次。 */
  if (!best) {
    for (const tag of VOID_TAGS) {
      const re = new RegExp(`<${tag}\\b[^>]*\\bclass="([^"]*)"[^>]*>`, "g");
      let t;
      while ((t = re.exec(body)) !== null) {
        if (!t[1].split(/\s+/).includes(cls)) continue;
        const snippet = `<${tag} class="${t[1].trim()}" …>`;
        if (!best || snippet.length < best.text.length) best = { text: snippet, score: snippet.length };
      }
    }
  }
  return best ? best.text : "";
}

const all = [];
for (const g of groups) {
  for (const c of g.classes) {
    c.snippet = c.demos.length ? findSnippet(c.demos[0], c.name) : "";
    all.push(c);
  }
}

const withDemo = all.filter((c) => c.demos.length).length;
const missingDemo = all.filter((c) => !c.demos.length).map((c) => c.name).sort();

/* ---------- 渲染表格 ---------- */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* 注释里的 `**强调**` 转成 <b>。
   ⚠️ 必须在 esc() 之后调用 —— 先转义再插标签，顺序反了 <b> 会被转义掉。
   CSS 注释是写给读源码的人看的，在那里写 Markdown 星号没有错；
   但类名速查页是纯 HTML，不解析 Markdown，不转就会原样露出星号
   （实测 3 处：u-fixed、side-nav__flyout、step-tabs__list--wrapped）。 */
const escNote = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");

function renderRows(list) {
  /* 同一组里连续的几个类常共用一段注释（.col-grow-1 … 12 就是如此）。
     逐行重复会让表格变成复读流水账，所以相同的说明只留在第一条，
     其余用「同上」占位 —— 但仍写进 data-note，搜索照样能命中。 */
  let prevNote = "";
  return list.map((c) => {
    const demo = c.demos.length
      ? c.demos.slice(0, 3).map((p) => `<a href="${p}.html">${p}</a>`).join(" · ")
      : '<span class="cs-none">未演示</span>';
    const snippet = c.snippet
      ? `<code class="cs-snippet">${esc(c.snippet)}</code>`
      : "";
    const repeat = c.note && c.note === prevNote;
    if (c.note) prevNote = c.note;
    const noteCell = !c.note
      ? '<span class="cs-none">—</span>'
      : repeat
        ? '<span class="cs-none">同上</span>'
        : escNote(c.note);
    /* data-note 保持纯文本（搜索匹配用），不带标签 */
    /* 每行四个字段，列名固定 —— 卡片模式的 data-label 直接写死，
       不用从表头再推断一遍。 */
    return `        <tr data-name="${c.name}" data-note="${esc(c.note)}"${c.demos.length ? "" : ' data-undemo="1"'}>
          <td data-label="类名" class="mono cs-name">.${c.name}</td>
          <td data-label="说明与写法" class="cs-note">${noteCell}${snippet ? `<br>${snippet}` : ""}</td>
          <td data-label="演示页" class="cs-demo">${demo}</td>
          <td data-label="来源" class="mono cs-src">${c.file}:${c.line}${c.media ? `<br><span class="cs-media">@media ${esc(c.media)}</span>` : ""}</td>
        </tr>`;
  }).join("\n");
}

const blocks = groups.map((g) => {
  /* 表格的无障碍属性一次做对：caption 取分组标题、表头补 scope、
     滚动容器可聚焦。check-tables.mjs 守着这四条 ——
     这页有 50 张表，靠人事后补必然漏。 */
  return `    <h3 class="cs-group" id="g-${g.classes[0].name}">${esc(g.title)} <span>${g.classes.length} 个 · ${g.kind}</span></h3>
    <div class="tablewrap" tabindex="0" role="region" aria-label="${esc(g.title)} 类名">
      <table class="cs-table table--cards">
        <caption class="u-sr-only">${esc(g.title)} 类名</caption>
        <thead>
          <tr><th scope="col">类名</th><th scope="col">说明与写法</th><th scope="col">演示页</th><th scope="col">来源</th></tr>
        </thead>
        <tbody>
${renderRows(g.classes)}
        </tbody>
      </table>
    </div>`;
}).join("\n\n");

/* 分组跳转索引。50 个分组散在 4000 多行里，没有索引就只能靠搜索；
   而搜索是按类名找，想「先看看有哪些组」时用不上。

   ⚠️ 按「源文件」分两级，不把 50 组平铺：components.css 的 20 组带
      1.–19. 的节号，其余 7 个文件的分组没有节号。平铺时那些编号
      失去了语境（读者不知道「4」是谁的第 4 节），而且看起来像漏号。
      分组后编号回到它真实的语境，跳号也能就地说明。

   跳号不补、不重排：节号对应源码横幅注释的字面文本，索引改了就与源码
   对不上。缺的 16 是「移动端：触摸目标放大」——那是媒体查询，只覆盖
   已有类、不定义新类，所以索引里没有它。 */
const groupsByFile = (() => {
  const map = new Map();
  for (const g of groups) {
    const file = g.classes[0].file;
    if (!map.has(file)) map.set(file, []);
    map.get(file).push(g);
  }
  return map;
})();

/* 文件级说明。只写「这一层是什么」，不重复组名。 */
const FILE_NOTES = {
  "layout.css": "布局：容器、栅格、区块节奏",
  /* 节号从源码横幅注释来，缺 16。补一句说明，否则读者会以为漏了一节。 */
  "components.css":
    "表单与交互组件。节号取自源码横幅注释；第 16 节「移动端：触摸目标放大」只覆盖已有类的媒体查询、不定义新类，故不在表中",
  "components-structure.css": "结构与导航类组件",
  "components-overlay.css": "浮层：对话框、抽屉、浮层、轻提示",
  "components-content.css": "内容展示类组件",
  "text.css": "行内文字工具",
  "prose.css": "长文排版",
  "utilities.css": "行为工具类",
};

const groupIndex = `<details class="cs-index">
      <summary>分组索引（${groups.length} 组 · ${groupsByFile.size} 个样式表）</summary>
${[...groupsByFile.entries()]
  .map(([file, list]) => {
    const note = FILE_NOTES[file] ? `<span class="cs-index__note">${esc(FILE_NOTES[file])}</span>` : "";
    const items = list
      .map(
        (g) =>
          `          <li><a href="#g-${g.classes[0].name}">${esc(g.title)}</a> <span class="cs-none">${g.classes.length}</span></li>`,
      )
      .join("\n");
    return `      <div class="cs-index__file">
        <div class="cs-index__file-name">${esc(file)} <span class="cs-none">${list.length} 组</span>${note}</div>
        <ul class="cs-index__list">
${items}
        </ul>
      </div>`;
  })
  .join("\n")}
    </details>`;

const generated = `${BEGIN}
    <p class="cs-summary" data-total="${all.length}" data-undemo="${missingDemo.length}">
      共 <b>${all.length}</b> 个类，其中 <b>${withDemo}</b> 个在左侧各页有真实演示，
      <b class="cs-none">${missingDemo.length}</b> 个暂无演示（标为「未演示」）。
      本表由 <span class="mono">scripts/build-class-index.mjs</span> 从样式表生成，
      与源码逐行对应。
    </p>

${groupIndex}

${blocks}
${END}`;

const json = JSON.stringify({
  /* 不写生成日期：写了之后 --check 每到第二天就会报「不同步」，
     而内容其实没变。 */
  stats: { total: all.length, withDemo, withoutDemo: missingDemo.length },
  groups,
  missingDemo,
}, null, 2) + "\n";

/* 随包发布的那份只留「查类名」需要的字段。
   demos / snippet / line / media 是文档站自用（哪页有演示、示例片段、
   媒体查询），对使用方是噪声，而且占了大半体积（253 KB → 约 60 KB）。
   字段名保持与文档站那份一致，方便两边用同一套心智查找。 */
const pkgJson = JSON.stringify({
  stats: { total: all.length },
  groups: groups.map((g) => ({
    title: g.title,
    kind: g.kind,
    file: g.file,
    classes: g.classes.map((c) => ({
      name: c.name,
      selector: c.selector,
      kind: c.kind,
      note: c.note,
      file: c.file,
    })),
  })),
}, null, 2) + "\n";
fs.writeFileSync(PKG_JSON_OUT, pkgJson);

if (CHECK) {
  const prevJson = fs.existsSync(JSON_OUT) ? fs.readFileSync(JSON_OUT, "utf8") : "";
  const prevPkgJson = fs.existsSync(PKG_JSON_OUT) ? fs.readFileSync(PKG_JSON_OUT, "utf8") : "";
  const prevPage = fs.existsSync(PAGE) ? fs.readFileSync(PAGE, "utf8") : "";
  const nextPage = prevPage.includes(BEGIN) && prevPage.includes(END)
    ? prevPage.slice(0, prevPage.indexOf(BEGIN)) + generated + prevPage.slice(prevPage.indexOf(END) + END.length)
    : prevPage;
  const problems = [];
  if (prevJson !== json) problems.push("docs/classes.json 与样式表不同步");
  if (prevPkgJson !== pkgJson) problems.push("src/styles/classes.json（随包发布）与样式表不同步");
  if (prevPage !== nextPage) problems.push("docs/classes.html 的表格与样式表不同步");
  if (problems.length) {
    console.error("✗ " + problems.join("；"));
    console.error("  运行 node scripts/build-class-index.mjs 重新生成");
    process.exit(1);
  }
  console.log(`✓ 类名索引已同步（${all.length} 个类，${withDemo} 个有演示）`);
  process.exit(0);
}

fs.writeFileSync(JSON_OUT, json);


const page = fs.readFileSync(PAGE, "utf8");
if (!page.includes(BEGIN) || !page.includes(END)) {
  console.error(`✗ ${path.relative(ROOT, PAGE)} 缺少 ${BEGIN} / ${END} 标记`);
  process.exit(1);
}
fs.writeFileSync(
  PAGE,
  page.slice(0, page.indexOf(BEGIN)) + generated + page.slice(page.indexOf(END) + END.length),
);
console.log(`类名索引已生成：${all.length} 个类，${withDemo} 个有演示，${missingDemo.length} 个未演示`);
