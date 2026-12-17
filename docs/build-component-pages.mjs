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
      /* button 排在最前：它是页面上的主要动作，也是表单的提交出口。
         读者从「表单」进来第一眼该看到它，而不是先翻过十四个字段。 */
      "button",
      "field", "input", "textarea", "select", "switch", "checkbox-group",
      "radio-group", "segmented", "filter-chips", "stepper", "upload",
      "slider", "card-select", "multi-select", "date-picker",
      /* tree 归表单：最强的场景是权限树 —— 要 label、必填标记、错误提示，
         内部包 UiField 的组模式。判断依据是「读者会在哪一类里找它」，
         不是「它跟谁技术上最近」。 */
      "tree",
    ],
  },
  {
    id: "overlay",
    title: "浮层与反馈",
    /* lightbox 归这里：它是全屏浮层，与 modal / drawer 同一类交互契约
       （焦点陷阱、滚动锁、Esc、焦点还原）。
       alert 归这里的「反馈」半边：它不是浮层，但读者找「错误提示 /
       常驻通知」先翻的是反馈类 —— 与 toast 是一组（toast 管即时，
       alert 管常驻）。 */
    slugs: ["modal", "drawer", "lightbox", "popover", "tooltip", "toast", "alert", "tabs", "pagination"],
  },
  {
    id: "structure",
    title: "结构与导航",
    slugs: [
      "site-header", "site-footer", "page-head", "card", "prose",
      "side-nav", "breadcrumb", "list", "steps", "step-tabs", "back-to-top",
      /* desc-list 排在这里而不是「表单字段」：它不出现在表单里，
         是详情页的正文结构 —— 与 page-head / card 是同一类。
         判据仍是「读者会在哪一类里找它」：查详情页骨架的人看「结构」。
         timeline 同理 —— 它是「一页里的时间叙事」，不是控件。
         carousel 同理 —— 它是「一块内容的翻页容器」：首页 hero、
         商品图集、人员介绍都从这里进，没有谁去「表单」里找轮播。
         separator 同理 —— 它是页面结构里的分隔件；scroll-area 是
         内容区的容器件，都归结构。 */
      "separator", "scroll-area", "desc-list", "timeline", "carousel",
    ],
  },
  {
    id: "content",
    title: "内容占位",
    slugs: ["empty", "skeleton"],
  },
  {
    /* 「数据展示」不是「其他」的垃圾桶入口：这几个组件回答的是
       「还剩多久」「一个数从 A 变到 B」「这个任务走到哪了」，
       读者找 KPI 卡、订单超时、上传进度会来这里，不会去表单里翻。 */
    id: "data",
    title: "数据展示",
    slugs: ["data-table", "countdown", "number-animation", "progress", "badge", "count-badge"],
  },
  {
    id: "theme",
    title: "主题与语言",
    slugs: ["brand-picker", "dark-mode-toggle", "locale-provider"],
  },
  {
    id: "common",
    title: "通用",
    slugs: ["icon", "icon-button", "visually-hidden"],
  },
  {
    /* 「其他」显式定义，不靠 leftovers 兜底。
       ⚠️ leftovers 的顺序取决于「未被任何分类收进去的页面按什么排」，
          加一个页面就可能让它插到任意位置。显式列出才能保证：
          已有的表格不会被新组件挤走位置。
       ⚠️ UiCollapseItem 与 UiCollapse 共用一页（见 component-docs.mjs
          的 MERGED_INTO），所以这里只有 collapse，没有 collapse-item。 */
    id: "other",
    title: "其他",
    slugs: ["table", "collapse", "avatar", "calendar"],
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
  /* 还原转义竖线：切分时 \| 被当作普通字符保留，到这里还原成 |，
     否则页面上会出现反斜杠。 */
  return inline(text.trim().replace(/\\\|/g, "|"));
}

/** 把一段已渲染成 HTML 的文字退成纯文本，用于 caption / aria-label。
    `<code>preset</code>` 要变成 `preset` —— 否则读屏会把标签名念出来。 */
function cellText(html) {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** 属性值转义。caption 里可能有中文引号与 &，直接塞进 aria-label 会破坏属性。 */
function escapeAttr(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * 按未转义的 | 切一行表格。
 *
 * ⚠️ 不能用 String.split("|")：类型列里写的是 `"text" \| "email"`，
 *    裸切会把一个格子拆成好几格，整张表的列数错位 —— 实测 input 页的
 *    属性表因此串行。反斜杠转义是 Markdown 表格里表示「这是内容里的
 *    竖线」的标准写法，必须认。
 */
function splitRow(line) {
  const out = [];
  let cur = "";
  for (let k = 0; k < line.length; k++) {
    const ch = line[k];
    if (ch === "\\" && line[k + 1] === "|") {
      cur += "\\|";   // 保留转义，交给 cell() 还原
      k += 1;
      continue;
    }
    if (ch === "|") {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  /* 去掉首尾两个空片段（行以 | 开头和结尾） */
  if (out.length > 2 && out[0].trim() === "") out.shift();
  if (out.length > 1 && out[out.length - 1].trim() === "") out.pop();
  return out;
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
  /* 最近的 h2/h3，给表格的 caption 用（见表格分支里的说明） */
  let lastHeading = "";
  /* 下一个演示的排版方式。由 `<!-- demo-layout: stack -->` 指定，
     写在演示标记上一行 —— 放在两行中间会破坏「演示后紧跟代码块」的检查。 */
  let pendingLayout = "";

  while (i < lines.length) {
    const line = lines[i];

    /* 演示排版标记：显式指定，不猜演示名。
       演示本身横向需要空间时（标签多、表格宽），左右分栏会把内容裁掉或
       压出隐藏的横向滚动 —— 这类演示改上下排：演示占满整行，代码在下面。 */
    const layoutMatch = line.trim().match(/^<!--\s*demo-layout:\s*([\w-]+)\s*-->$/);
    if (layoutMatch) {
      pendingLayout = layoutMatch[1] === "stack" ? " stack" : "";
      i += 1;
      continue;
    }

    /* 演示占位：<!-- demo: input --> → 挂载点。
       必须放在最前面：段落分支会把任意非空行吞掉，放后面就轮不到它。
       用 trim() 是因为 CRLF 文件读进来行尾带 
。 */
    const demoMatch = line.trim().match(/^<!--\s*demo:\s*([\w-]+)\s*-->$/);
    if (demoMatch) {
      const cls = pendingLayout ? `demo${pendingLayout}` : "demo";
      html.push(`<div class="${cls}"><div data-demo="${demoMatch[1]}"></div></div>`);
      pendingLayout = "";
      i += 1;
      continue;
    }

    /* 代码块。
       ⚠️ 必须认「列表项里缩进的围栏」。文档里解释某条 CSS 时普遍写成

         - 说明文字：
           ```css
           .x { … }
           ```

       只认行首围栏的话，这几行会落进段落分支，渲染成一行带字面反引号的
       正文 —— 看起来像「示例被吞了」，而构建照样成功。
       围栏的缩进量同时用来去掉代码内容的公共缩进。 */
    const fence = line.match(/^(\s*)```(\w*)\s*$/);
    if (fence) {
      const indent = fence[1].length;
      const lang = fence[2];
      const buf = [];
      i += 1;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        buf.push(indent ? lines[i].replace(new RegExp(`^ {0,${indent}}`), "") : lines[i]);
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
      /* 记下最近的 h2/h3 —— 表格的 caption 取它（见表格分支） */
      if (level === 2 || level === 3) lastHeading = text;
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
      const header = splitRow(line).map(cell);
      i += 2;
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(splitRow(lines[i]).map(cell));
        i += 1;
      }
      /* ⚠️ 列数必须与表头一致。多了或少了都说明切分出错（典型是内容里的
         竖线没转义），而页面看起来只是「某一行对不齐」—— 不拦会一路带到
         产物里。这里直接抛错，不生成半张歪表。 */
      const ragged = rows.findIndex((r) => r.length !== header.length);
      if (ragged !== -1) {
        throw new Error(
          `表格列数不一致：表头 ${header.length} 列，第 ${ragged + 1} 个数据行是 ` +
            `${rows[ragged].length} 列（内容里的竖线要写成反斜杠加竖线）`,
        );
      }
      /* 表格的四类无障碍属性由生成器一次做对，而不是留给事后再补：
           · caption  取最近的 h2/h3 —— 组件页的表都以所在小节为主题
                      （「属性」「事件与插槽」），比编造「表格 3」有用
           · scope    表头补 col。首列保持 <td>，不谎称行标题
           · tabindex 滚动容器可聚焦（WCAG 2.1.1），缺了键盘够不到被裁的列
           · role/aria-label  聚焦时念得出这是哪张表
         check-tables.mjs 守这四条。

         另外：≤9 行的表自动开卡片模式并补 data-label（≥10 行不卡片化，
         判据与 CSS 的行数闸门一致）。组件页里绝大多数表都是 3–5 行的
         短表，手机上一张卡看一条记录，比横滚好读。 */
      const captionText = cellText(lastHeading || "表格");
      const cards = rows.length < 10;
      const plainHeader = header.map((c) => cellText(c));

      const thead = `<thead><tr>${header
        .map((c) => `<th scope="col">${c}</th>`)
        .join("")}</tr></thead>`;

      /* 卡片模式的标签按列序号映射（组件页没有 colspan / rowspan）。
         ⚠️ 表头为空的列（`| | 按钮 tone | … |`，第一列是对照维度名）
            不生成 data-label —— 空标签在卡片里只剩一个「：」。
            这类列在卡片里靠位置表达，本来也不需要标签。 */
      const tbody = rows
        .map(
          (r) =>
            `<tr>${r
              .map((c, i) => {
                const label = plainHeader[i] ?? "";
                const attr = cards && label ? ` data-label="${escapeAttr(label)}"` : "";
                return `<td${attr}>${c}</td>`;
              })
              .join("")}</tr>`,
        )
        .join("");

      html.push(
        `<div class="tablewrap" tabindex="0" role="region" aria-label="${escapeAttr(captionText)}">` +
          // ≥10 行不给 table--cards（卡片化闸门在 CSS 里同条件关闭），
          // 但 .table 基座钩子必须有：窄容器滚动保底（min-width 640）
          // 挂在这个类上，裸表会被中文长文本列压成一字宽竖排。
          `<table class="table${cards ? " table--cards" : ""}">` +
          `<caption class="u-sr-only">${captionText}</caption>` +
          `${thead}<tbody>${tbody}</tbody></table></div>`,
      );
      continue;
    }

    /* 列表（有序 / 无序），支持一层嵌套与续行
       ------------------------------------------------------------
       ⚠️ 续行必须支持。文档里的条目普遍写成两行（源码里手动折行），
          续行不以列表标记开头，只靠缩进表示「还属于上一项」。
          早先这里只吃「以标记开头的行」，续行于是被当成独立段落 ——
          生成结果是一条只有半句的 <li> 加一段带前导空格的 <p>，
          视觉上就像「单词换行提前了」。实测全库 107 处。 */
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const tag = ordered ? "ol" : "ul";
      const items = [];   // { text, children: string[] }

      /* 续行拼接：中文之间不留空格，西文之间留一个。
         文档里两种都有（「该几位，」+「也不知道」 vs `code` + 英文）。 */
      const CJK_END = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]$/;

      while (i < lines.length) {
        const row = lines[i];
        const bullet = row.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);

        if (bullet) {
          const indent = bullet[1].length;
          const text = bullet[3].trim();
          if (indent >= 2 && items.length > 0) {
            items[items.length - 1].children.push(text);
          } else {
            items.push({ text, children: [] });
          }
          i += 1;
          continue;
        }

        /* 续行：非空、缩进 ≥2、且不是代码块围栏 —— 接到上一项 */
        if (row.trim() !== "" && /^\s{2,}\S/.test(row) && !/^\s*```/.test(row) && items.length > 0) {
          const last = items[items.length - 1];
          const extra = row.trim();
          if (last.children.length > 0) {
            const idx = last.children.length - 1;
            const prev = last.children[idx];
            last.children[idx] = prev + (CJK_END.test(prev) ? "" : " ") + extra;
          } else {
            last.text += (CJK_END.test(last.text) ? "" : " ") + extra;
          }
          i += 1;
          continue;
        }

        break;
      }

      const rendered = items
        .map((item) => {
          const kids = item.children.length
            ? `<ul>${item.children.map((c) => `<li>${inline(c)}</li>`).join("")}</ul>`
            : "";
          return `<li>${inline(item.text)}${kids}</li>`;
        })
        .join("");
      html.push(`<${tag} class="md-list">${rendered}</${tag}>`);
      continue;
    }

    /* 空行 */
    if (line.trim() === "") {
      i += 1;
      continue;
    }

    /* 段落：连续非空行合并。
       拼接规则与列表续行一致：中文紧跟中文时不留空格（源码里的手动折行
       不该在页面上变成可见的缝），其余情况留一个空格 —— 「……循环；」+
       「Esc 关闭后……」这种跨行处，少了空格会粘成「循环；Esc」。 */
    const CJK_END = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]$/;
    const ASCII_START = /^[A-Za-z0-9`$@#<]/;
    const buf = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,4})\s/.test(lines[i]) &&
      !/^\s*```/.test(lines[i]) &&
      !/^\s*\|/.test(lines[i]) &&
      !/^\s*([-*]|\d+\.)\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^---+\s*$/.test(lines[i])
    ) {
      buf.push(lines[i]);
      i += 1;
    }
    /* 列表续行在源码里带缩进，拼进 <p> 时会留下多余空白（行首整段右移、
       中文之间出现双空格）。逐行 trim 后再按上面的规则拼接，不再全局压
       空白 —— 免得动到行内代码里原样保留的空格。 */
    const joined = buf
      .map((l) => l.trim())
      .reduce((acc, cur) => {
        if (!acc) return cur;
        const noSpace = CJK_END.test(acc) && !ASCII_START.test(cur);
        return acc + (noSpace ? "" : " ") + cur;
      }, "");

    /* 表题：紧跟一张表的短标签，形如「TabItem：」「SegmentedOption 的字段：」。
       它引出下面那张表，不是正文。

       判据三条同时成立：以冒号结尾、够短、**不含句读**（，。；、）。
       最后一条是主要防线：把「四个方向 × 三种对齐 = 12 种组合，全部可用：」
       这类完整句子挡在外面 —— 那是句子，压到 12px 会读成注释。
       长度只作兜底（40 字），因为「options 数组里每一项（SegmentedOption）
       的字段：」这种带类型名的表题本身就有三十多字。

       为什么在生成期判定而不是只用 CSS 选择器：判据含「文字长度」与
       「有没有逗号」，CSS 读不到这些。只按 :has(+ .tablewrap) 判断的话，
       几句长说明也会被一起压成 12px。

       ⚠️ 中间的空白行要跳过：Markdown 里表题与表格之间通常空一行。 */
    let nextIdx = i;
    while (nextIdx < lines.length && lines[nextIdx].trim() === "") nextIdx += 1;
    const nextBlock = lines[nextIdx] ?? "";
    const plainText = joined.replace(/`/g, "").trim();
    const isCaption =
      /^\s*\|/.test(nextBlock) &&
      /[：:]\s*$/.test(plainText) &&
      plainText.length <= 40 &&
      !/[，,。；;、]/.test(plainText);

    html.push(`<p class="sub${isCaption ? " sub--caption" : ""}">${inline(joined)}</p>`);
  }

  /* ---------- 演示与代码配对 ----------
     Markdown 里写成「演示标记，紧接着一个代码块」时，渲染成左右两栏：
     左边是活的演示，右边是产出它的代码。窄屏（或侧栏占位后内容变窄）
     自动堆成上下。

     为什么按「相邻」而不是新语法：作者本来就要在演示下面写这段代码，
     再引入一个成对标记只是多一个必须记住的东西。相邻关系已经表达了
     「这段代码就是上面那个演示」。

     ⚠️ 只在「演示 + 紧邻代码块」这个组合上生效。演示后面若还有说明
        文字，就不配对 —— 那种情况代码属于后面的段落，不属于演示。 */
  const DEMO_RE = /^<div class="demo( stack)?">(.*)<\/div>$/;
  /* 演示里含浮层的（popover / dropdown / 日期面板）要额外加一个修饰类：
     浮层面板是 fixed 定位，装在 .demo-pair 的 overflow: hidden 里会被
     裁掉下半截，看起来像「菜单只显示了几项」。
     用显式标记而不是猜演示名 —— 猜错的表现是「某一页突然不裁、某一页
     被裁」，很难在构建时发现。 */
  const FLOATING_RE = /data-demo="(popover[^"]*|select[^"]*|multi-select[^"]*|date-picker[^"]*)"/;
  const paired = [];
  for (let k = 0; k < html.length; k++) {
    const item = html[k];
    const next = html[k + 1];
    const demoMatch = DEMO_RE.exec(item);
    if (demoMatch && next && /^<pre(\s|>)/.test(next)) {
      /* 剥掉外层的 .demo 包裹，只留里面的挂载点。
         用捕获组取内容，不要用 replace —— 交替正则里 $ 只作用于最后一个
         分支，写不对会少删一个 </div>，结果代码块被嵌进演示格里（实测过）。 */
      const floating = FLOATING_RE.test(demoMatch[2]) ? " demo-pair--floating" : "";
      /* stack：演示占满整行，代码在下面。用于横向需要空间的演示 ——
         左右分栏时标签会被裁进隐藏滚动条，读者根本看不到后半截。 */
      const stack = demoMatch[1] ? " demo-pair--stack" : "";
      paired.push(
        `<div class="demo-pair${floating}${stack}">` +
          `<div class="demo-pair__demo"><div class="demo">${demoMatch[2]}</div></div>` +
          `<div class="demo-pair__code">${next}</div>` +
          `</div>`,
      );
      k += 1;   // 吃掉那个 <pre>
      continue;
    }
    paired.push(item);
  }

  return { html: paired.join("\n"), title };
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
<!-- data-docs-page-style：这几条只属于本页，软导航切页时随内容一起换
     （见 docs-nav.ts）。前三条是全站共享的，不带这个标记。 -->
<link rel="stylesheet" href="components-page.css" data-docs-page-style>
<!-- 演示岛的两套舞台样式。演示组件用 .demo__grid / .cdemo__row 这类
     类摆位，规则都在 docs/demo 下 —— 不引进来，演示会以浏览器默认
     排版直接堆叠（块级、无间距、无内边距），看起来像「样式坏了」。 -->
<link rel="stylesheet" href="../demo/form.css" data-docs-page-style>
<link rel="stylesheet" href="../demo/components.css" data-docs-page-style>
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

/* 未被任何分类收进去的页面并进已有的「其他」，不另起一组 ——
   另起会得到两个 id 都是 other 的分组，而侧栏用 `cat-${id}` 做子项 id，
   两个分组的展开状态会互相串。 */
const leftovers = pages.filter((p) => !used.has(p.slug));
if (leftovers.length > 0) {
  const other = navGroups.find((g) => g.id === "other");
  const items = leftovers.map((p) => ({ slug: p.slug, title: p.navTitle }));
  if (other) other.items.push(...items);
  else navGroups.push({ id: "other", title: "其他", items });
  console.warn(
    `⚠ ${leftovers.length} 个组件页没有分类，已并入「其他」：` +
      leftovers.map((p) => p.slug).join("、"),
  );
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
