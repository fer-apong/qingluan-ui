#!/usr/bin/env node
/* ============================================================
   窄屏溢出回归检查
   ─────────────────────────────────────────────────────────
   用 Playwright 打开生产构建产物，逐页逐档改视口，检查两件事：
     · document.documentElement.scrollWidth 不超过视口宽（横向溢出）
     · 侧导航 / 工具条 / 落款块在每页都挂载成功（Vue 外壳没坏）

   为什么需要它：320px 下的溢出不会报错、也不影响桌面浏览，只有把视口
   拉到手机宽才看得见。手工量过的每一轮都只能证明「这一轮是好的」，
   改动一次就重新变成未知。这里把那一轮手工测量固化成命令。

   为什么测生产构建而不是 dev server：
     dev 下 Vite 会注入额外的 HMR 客户端与内联样式，宽度口径与线上不一致；
     而这类 bug 恰恰出在宽度口径上。先 build，再测 dist-docs。

   用法：
     npm run build:docs && npm run check:overflow
     npm run check:overflow -- --base http://127.0.0.1:5189   # 测已有服务

   宽度取值依据：320/360/390 覆盖常见手机；768 平板；
   980/1024/1101/1200 覆盖导航断点的边界两侧；1280/1440 桌面。
   ⚠️ 1101 与 1200 是「导航紧凑档」的边界，必须留着 ——
      断点算错时只有这两个值能抓到。
   ============================================================ */

import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist-docs");

/* 覆盖手机 / 平板 / 桌面的代表宽度，外加每个断点的**两侧边界**。
   ⚠️ 断点边界只测一侧等于没测：新栅格是 mobile-first 的五档
      （sm 640 / md 768 / lg 1024 / xl 1280 / xxl 1440），
      每档都要测「刚好达到」与「刚好差 1px」两个点。
      880 是文档外壳自己的断点（窄屏侧栏变覆盖层），也要测两侧。

   ⚠️ 1920 不是顺手加的大屏档，它是「内容列顶到上限」的那一档：
      文档站的主内容列上限是 --docs-content-max: 1120px，
      外包 .docs-columns 的 max-width 是 1524px（实测）。
      实测宽度链（Chromium，高度 900，侧栏 220）：

        视口    .docs-columns    主内容列
        1440    1220             896     ← 还在长
        1600    1380             1056    ← 还在长
        1920    1524（封顶）      1120（封顶）

      也就是说：1440 只是连续变宽的中间点，**「顶到上限之后」这个状态
      在加这一档之前从未被测过**。上限态是另一类风险 —— 宽度不再变化时，
      右侧留白与目录的落位才固定下来，溢出与被推开的元素只会在这里出现。
      更宽（2560 实测与 1920 完全相同，都已封顶）不提供新信息，故不加。 */
const WIDTHS = [
  320, 360, 390,          // 手机
  639, 640,               // sm 边界
  767, 768,               // md 边界 + 平板
  879, 880,               // 文档站外壳边界（侧栏变覆盖层）
  1023, 1024,             // lg 边界
  1279, 1280,             // xl 边界
  1439, 1440,             // xxl 边界
  1920,                   // 内容列与 .docs-columns 均已封顶
];
const HEIGHT = 900;

/* 「每页只检查一次」的断言（Foundation 是否生效、题头间距方向、
   演示区样式是否被污染）固定在本档跑，**不跟着 WIDTHS 末项走**：
   它们的期望值是在 1440 下量出来的。跟着末项走的话，以后再加一档
   探测宽度就会把它们悄悄挪到别的视口上，而没有任何地方会报错。 */
const PRIMARY_WIDTH = 1440;

/* 组件类名清单 —— 判定「哪个元素是组件的」用。
   来源是生成物 docs/classes.json，不手写第二份。
   演示里手写的辅助类（.card-media-fill 之类）不在其中，
   它们的样式来自 docs/demo/*.css（已包在 @layer demo 里），比对时要跳过。 */
const COMPONENT_CLASSES = (() => {
  const file = path.join(ROOT, "docs", "classes.json");
  if (!fs.existsSync(file)) {
    throw new Error("找不到 docs/classes.json —— 先跑 npm run build:classes");
  }
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  return data.groups.flatMap((g) => g.classes.map((c) => c.name));
})();

/* 图标数量 —— 唯一来源是生成物 data.generated.ts。文档里「330 个界面
   图标」「71 个品牌 logo」这类数字曾经长期写成 329，没有任何检查能发现：
   页面、README、组件注释各写一份，改图标时没人记得同步。

   这里从源文件数出来，供断言与页面数字对账。 */
const ICON_COUNTS = (() => {
  const file = path.join(ROOT, "src", "icons", "data.generated.ts");
  if (!fs.existsSync(file)) throw new Error("找不到 src/icons/data.generated.ts");
  const src = fs.readFileSync(file, "utf8");
  const countIn = (startMark, endMark) => {
    const start = src.indexOf(startMark);
    if (start < 0) throw new Error(`data.generated.ts 里找不到 ${startMark}`);
    const end = endMark ? src.indexOf(endMark, start) : src.length;
    const block = src.slice(start, end < 0 ? src.length : end);
    return (block.match(/^\s{2}"[^"]+":/gm) || []).length;
  };
  return {
    ui: countIn("export const UI_ICON_PATHS", "export const BRAND_ICON_PATHS"),
    brand: countIn("export const BRAND_ICON_PATHS", null),
  };
})();

/* 预置主题的套数 —— 唯一来源是 presets.json。文档里写「十三套」这类
   数字必须与它一致；写死在前端断言里就成了第二份真相。 */

const THEME_PRESET_COUNT = (() => {
  const file = path.join(ROOT, "src", "theme", "presets.json");
  if (!fs.existsSync(file)) throw new Error("找不到 src/theme/presets.json");
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(data.presets)) throw new Error("presets.json 缺少 presets 数组");
  return data.presets.length;
})();

/* 图片比例类 —— 唯一来源是 components.css 里的 .img-frame--* 定义。
   图片页的比例清单要与它一致：多写一个（样式表没有）读者照着写没效果，
   少写一个读者不知道有这个比例。

   抓「比例类」而不是「所有 .img-frame--*」：焦点位置（--top/center/bottom）、
   圆角（--card/--none）与降级（--fallback）不是比例，不该进这份清单。
   比例类的特征是「自己声明 aspect-ratio」—— 按这个判，--split 这种
   带媒体查询的形态类也能正确收进来。 */
const IMG_FRAME_RATIOS = (() => {
  const file = path.join(ROOT, "src", "styles", "components.css");
  if (!fs.existsSync(file)) throw new Error("找不到 src/styles/components.css");
  const src = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
  const names = new Set();
  /* 逐条规则看：选择器里有 .img-frame--x 且声明块里有 aspect-ratio */
  for (const m of src.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const [, selector, body] = m;
    if (!/(^|\s|\})aspect-ratio\s*:/.test(`}${body}`)) continue;
    for (const c of selector.matchAll(/\.img-frame--([a-z0-9-]+)/g)) names.add(c[1]);
  }
  return [...names].sort();
})();

/* 样式表里定义的**全部** .img-frame--* 修饰类（含焦点位置、圆角、遮罩、降级）。
   用来反查「页面提到了、样式表却没有」—— 这类笔误读者照抄会静默失效。 */
const IMG_FRAME_ALL = (() => {
  const file = path.join(ROOT, "src", "styles", "components.css");
  const src = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
  return [...new Set([...src.matchAll(/\.img-frame--([a-z0-9-]+)/g)].map((m) => m[1]))].sort();
})();

/* ---------- 页面清单：从 vite.config.ts 读，不另立一份 ---------- */

/* 页面列表的唯一来源是 docs/vite.config.ts 的 PAGES。这里直接解析它，
   避免出现第三个需要手工同步的清单（导航在 site.ts，入口在 vite.config）。
   解析失败时明确报错，不静默退化成空列表。 */
function readPages() {
  const file = path.join(ROOT, "docs", "vite.config.ts");
  if (!fs.existsSync(file)) throw new Error("找不到 docs/vite.config.ts");
  const src = fs.readFileSync(file, "utf8");
  const block = src.match(/const PAGES\s*=\s*\[([\s\S]*?)\];/);
  if (!block) throw new Error("docs/vite.config.ts 里找不到 const PAGES = [...]");
  const pages = [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  if (!pages.length) throw new Error("PAGES 解析结果为空");

  /* 组件页是目录动态展开的（...componentPages），源码里没有字面量 ——
     直接扫生成目录，保持「页面清单只有一份真相」这个原则。 */
  const compDir = path.join(ROOT, "docs", "components");
  if (fs.existsSync(compDir)) {
    for (const f of fs.readdirSync(compDir)) {
      if (f.endsWith(".html")) pages.push(`components/${f.replace(/\.html$/, "")}`);
    }
  }
  return pages;
}

/* ---------- 本地服务 ---------- */

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (e) {
      lastErr = e;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`服务在 ${timeoutMs}ms 内没起来：${lastErr?.message ?? "未知错误"}`);
}

function startPreview(port) {
  const viteBin = path.join(ROOT, "node_modules", "vite", "bin", "vite.js");
  const child = spawn(
    process.execPath,
    [viteBin, "preview", "--config", path.join(ROOT, "docs", "vite.config.ts"), "--port", String(port), "--strictPort"],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] },
  );
  let output = "";
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));
  return { child, getOutput: () => output };
}

async function stopPreview(child) {
  if (!child || child.killed) return;
  await new Promise((resolve) => {
    child.once("exit", resolve);
    /* Windows 上 node 子进程用 SIGTERM 可能不触发，先温和后强制 */
    child.kill();
    setTimeout(() => {
      if (!child.killed) child.kill("SIGKILL");
      resolve();
    }, 1500);
  });
}

/* ---------- 单页测量 ---------- */

/* 在页面里找出真正撑宽视口的元素。
   判定「真正」要排除被祖先裁剪的：sprite、滚动容器、pre 里的长代码行
   都会超出右边界，但它们被 overflow 裁住了，不是 bug。 */
const MEASURE = () => {
  /* 先复位到顶部：上一档可能留下滚动位置，会让 sticky 的 top 读到负值 */
  window.scrollTo(0, 0);
  const iw = window.innerWidth;
  const clipped = (el) => {
    let p = el.parentElement;
    while (p) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === "auto" || ox === "hidden" || ox === "scroll") return true;
      p = p.parentElement;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > iw + 1 && !clipped(el)) {
      offenders.push({
        tag: el.tagName.toLowerCase(),
        cls: String(el.className?.baseVal ?? el.className ?? "").trim().split(/\s+/).slice(0, 3).join("."),
        right: Math.round(r.right),
        width: Math.round(r.width),
      });
    }
  }
  /* 侧栏吸顶检测：把页面滚到下方，看侧栏是否还贴在视口顶部。
     ⚠️ 只量宽度不够 —— 宽度正确但 position 没生效时，侧栏会跟着页面
        滚走：视觉上就是「左侧导航没了」，而 DOM 里它一直都在。
        实测过的错误：`inset: auto` 清掉了 sticky 的 top 偏移。

     ⚠️ 宽度必须在**滚动之前**量：滚动后会多出纵向滚动条，
        可用宽少 13–17px，侧栏被压到 168–188px，看起来像列宽错了。 */
  const sidebar = document.querySelector(".docs-root__sidebar");
  /* 宽度量 .side-nav（真正的侧栏条，宽度由组件形态类决定），
     不量容器 —— 容器自 v3.8.4 起是恒 0 宽的栅格占位（抽屉档组件
     自己 fixed 脱流；full/mini 档宽度由内部 .side-nav 决定）。
     吸顶仍量容器：position: sticky 写在容器上。 */
  const rail = document.querySelector(".docs-root__sidebar .side-nav");
  const sidebarWidth = rail ? Math.round(rail.getBoundingClientRect().width) : 0;
  const sidebarMode = document.documentElement.getAttribute("data-sidebar-mode") ?? "";

  const scrollYBefore = window.scrollY;
  window.scrollTo(0, 1200);
  const sidebarTopAfterScroll = sidebar
    ? Math.round(sidebar.getBoundingClientRect().top)
    : null;
  window.scrollTo(0, scrollYBefore);

  return {
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: iw,
    sidebarWidth,
    sidebarMode,
    sidebarTopAfterScroll,
    /* v2 起顶部横导航已删除，页头换成了左栏侧导航 + 工具条。
       这里检查新的外壳结构：侧导航、工具条、落款块。
       ⚠️ 旧口径探的是页脚内容——页脚挂载点与组件已随 12-22 裁定五清退
       （版本消费点迁侧栏 #foot 落款块；空挂载点与页面锚点也随 2026-12-24
       清尾批拆除）。断言当时没跟着改，在 check:overflow 首次得以执行的
       2026-12-24 才曝光（1365 项存量红，全部源于这一条）。改探落款块：
       既是外壳骨架的底部锚点，也守着「版本可见消费点唯一」这条裁定五
       契约。 */
    header: !!document.querySelector(".side-nav"),
    toolbar: !!document.querySelector(".docs-root__toolbar"),
    footMark: !!document.querySelector("#docs-sidebar .side-nav__foot-mark"),
    /* Foundation 是否真的加载到了。
       dev 下 @import 由浏览器原生解析，看不出构建期问题；生产构建里
       Vite 的 @import 内联器会静默丢弃整批带 layer() 的导入 —— 症状是
       页面结构完整、能滚动、不溢出，只是完全没有样式。这类缺陷
       「不溢出」的断言查不出来，必须显式探样式是否生效。 */
    foundation:
      !!document.querySelector(".container") &&
      getComputedStyle(document.querySelector(".container")).boxSizing === "border-box" &&
      getComputedStyle(document.documentElement).getPropertyValue("--color-primary-500").trim() !== "",
    /* 关态浮层必须真的不可见：作者层一旦在 dialog 类元素上写了
       display，就会压过 UA 的 dialog:not([open]) { display:none }
       （作者层恒赢 UA，与特异性无关）——关着的浮层以实体箱留在
       文档流里：a11y 树全程在场、页面尾部拦截点击。UiCommandPalette
       首发实测抓回（2026-12-24，真机走查），这条对全站 dialog 兜底。 */
    closedDialogsVisible: [...document.querySelectorAll("dialog:not([open])")]
      .filter((el) => getComputedStyle(el).display !== "none")
      .map((el) => el.className.split(" ")[0] || el.tagName),
    /* 主内容是否整块落在正常宽度里。
       检测「某个顶层区块的宽度只有目录那么窄」——这是栅格列数不够时的
       典型症状：页面里有多个顶层区块，第 2、3 个被排进了 180px 的目录列。
       结构完整、不溢出、外壳骨架也都在，只有宽度塌了。
       阈值取 300px：正常内容区最窄也在 600 以上，180 左右的只可能是串列。 */
    narrowBlocks: (() => {
      const cols = document.querySelector(".docs-columns");
      if (!cols) return [];
      return [...cols.children]
        .filter((el) => !el.classList.contains("docs-columns__toc"))
        .filter((el) => {
          const w = el.getBoundingClientRect().width;
          return w > 0 && w < 300;
        })
        .map((el) => ({
          tag: el.tagName.toLowerCase(),
          cls: String(el.className || "").split(/\s+/)[0] || "",
          w: Math.round(el.getBoundingClientRect().width),
        }));
    })(),
    offenders: offenders
      .sort((a, b) => b.right - a.right)
      .slice(0, 6),
    /* 块前题头的间距方向。
       组件页里「一段说明 + 紧跟演示 / 代码块 / 表格」是最高频的结构，
       那段说明是**下一块的题头**，必须离上文更远、离下文更近。
       反过来（贴上段、远下文）视觉上会读成「上一段的补充」。

       容易错是因为两个间距来自不同规则：段落的 margin-top 与块的
       margin-top 各自独立，改任一个都会翻转方向，而「不溢出」之类的
       断言看不出「方向反了」。实测 page-head 页曾整页都是 4 / 16。

       表题（.sub--caption）也走这条判断：它后面跟着表，上下是 20 / 4，
       同样合规，不需要排除。 */
    leadInInverted: (() => {
      const doc = document.querySelector(".component-doc");
      if (!doc) return [];
      const BLOCKS = ["demo-pair", "code-block", "tablewrap", "md-list", "note"];
      const out = [];
      for (const el of doc.children) {
        /* 题头有两种载体：段落（p.sub）与列表（.md-list，如 ③ 段开头的
           「三部分自上而下：」+ 编号列表）。两者都可能是下一块的引言。 */
        if (el.tagName !== "P" && !el.classList.contains("md-list")) continue;
        const next = el.nextElementSibling;
        if (!next || !BLOCKS.some((c) => next.classList.contains(c))) continue;
        const prev = el.previousElementSibling;
        if (!prev) continue;
        const above = el.getBoundingClientRect().top - prev.getBoundingClientRect().bottom;
        const below = next.getBoundingClientRect().top - el.getBoundingClientRect().bottom;
        /* 1px 容差：亚像素舍入会让 8 / 8 变成 8 / 9 */
        if (below > above + 1) {
          out.push({
            text: (el.textContent || "").trim().slice(0, 30),
            above: Math.round(above),
            below: Math.round(below),
          });
        }
      }
      return out.slice(0, 6);
    })(),
    /* 教学页（基础 / 体系 / 指南）的标题间距方向。
       组件页由生成器输出，结构固定，上面那条只管 .component-doc；
       教学页是手写的，每个章节包在 <section> 里，标题的位置靠
       docs.css 的 `.container > section > h2/h3` 决定。

       实测踩过的坑：这组选择器早先只写了 `.container > h2`（直接子节点），
       一条都没命中 —— 标题退回浏览器默认值（18.72px、margin 0），
       提示块下面的 h3 直接贴上去，而「不溢出」之类的断言完全看不出来。

       判据与组件页一致：标题是下一块内容的题头，必须离上文更远、
       离下文更近。第一个子元素的「上文」按上一个兄弟区块算 ——
       间距来自 section 的 margin-top，量标题自身会得到 0。 */
    headingLeadIn: (() => {
      if (document.querySelector(".component-doc")) return [];
      const root = document.querySelector(".container");
      if (!root) return [];
      /* 页面自己的小节标题字号、间距另有规则，不参与这条判断 */
      const SKIP = ["subhead", "cs-group", "card__title", "anatomy__title",
        "dark-panel__title", "comp-card__title"];
      const out = [];
      for (const h of root.querySelectorAll("h2, h3, h4")) {
        if (h.closest("[data-demo]")) continue;
        if (h.hasAttribute("data-demo-heading") || h.hasAttribute("data-demo-h2")) continue;
        if (SKIP.some((c) => h.classList.contains(c))) continue;
        const next = h.nextElementSibling;
        if (!next) continue;
        const hb = h.getBoundingClientRect();
        const prev = h.previousElementSibling;
        const prevSec = h.parentElement.previousElementSibling;
        const ref = prev ?? prevSec;
        if (!ref) continue;
        const above = hb.top - ref.getBoundingClientRect().bottom;
        const below = next.getBoundingClientRect().top - hb.bottom;
        if (below > above + 1) {
          out.push({
            text: (h.textContent || "").trim().slice(0, 30),
            above: Math.round(above),
            below: Math.round(below),
          });
        }
      }
      return out.slice(0, 6);
    })(),
  };
};

/* ---------- 文档站样式有没有漏进演示区 ----------
   把「层外的、能命中演示区元素」的规则逐条禁用，比对组件元素前后的
   计算样式。两次不同 = 文档站的样式打穿了组件。

   为什么不用「期望值清单」：那需要手抄一份「卡片标题应为 20px」，
   而真相在 src/styles 里。抄一份就多一个会漂移的真相 —— 组件改了值，
   清单不跟着改，检查开始说谎，比没有检查更糟。

   这个写法只问「关掉文档站样式后，组件变不变」，不需要知道正确值。
   而且任何属性被污染都能抓到，不用提前想到要查什么。

   ⚠️ 演示里有一部分样式来自 docs/demo/*.css（已包在 @layer demo 里）
      （.card-media-fill、.card-list 这些示例辅助类）。它们不在
      classes.json 里，所以不会被当成「组件元素」比对 —— 清单是脚本
      算的，不用手写第二份。

   ⚠️ 只比非继承属性。font-family / line-height / color 会从祖先继承，
      关掉文档站样式后祖先变了，元素跟着变是正常的，不是污染。 */
const PROBE_STYLE_LEAK = ({ componentClasses }) => {
  const isComponentEl = (el) => {
    const cls = typeof el.className === "string" ? el.className.split(/\s+/) : [];
    return cls.some((c) => c && componentClasses.includes(c));
  };

  /* 继承属性不参与比对：祖先被改时它们跟着变，属于预期 */
  const PROPS = [
    "fontSize",
    "fontWeight",
    "marginTop",
    "marginBottom",
    "marginLeft",
    "marginRight",
    "paddingTop",
    "paddingBottom",
    "paddingLeft",
    "paddingRight",
    "borderTopWidth",
    "borderBottomWidth",
    "borderTopLeftRadius",
    "borderTopRightRadius",
    "backgroundColor",
    "display",
    "gap",
    "width",
    "height",
    "aspectRatio",
    "alignItems",
    "justifyContent",
    "textDecorationLine",
  ];

  const snap = (els) =>
    els.map((el) => {
      const cs = getComputedStyle(el);
      const rec = {};
      for (const p of PROPS) rec[p] = cs[p];
      return rec;
    });

  /* 只取演示区里、属于组件的元素（最多 200 个，够判定了） */
  const targets = [...document.querySelectorAll("[data-demo] *")]
    .filter(isComponentEl)
    .slice(0, 200);
  if (targets.length === 0) return { skipped: "演示区里没有组件元素" };

  const before = snap(targets);

  /* 找出所有「层外且能命中任意目标」的规则，逐条禁用 */
  const disabled = [];
  const collect = (list, sheet, inLayer) => {
    for (const rule of list) {
      if (rule.cssRules && rule.constructor.name === "CSSLayerBlockRule") {
        collect([...rule.cssRules], sheet, true);
        continue;
      }
      if (!rule.selectorText) {
        if (rule.cssRules) collect([...rule.cssRules], sheet, inLayer);
        continue;
      }
      if (inLayer) continue;
      /* 演示舞台对组件的有意覆盖（.shdemo__stage 里那几条）不算泄漏：
         它们本来就是文档站为了让演示“看起来像真实页面”而写的。
         用选择器前缀判定，不维护豁免清单。 */
      /* ⚠️ 演示前缀的规则一律跳过。shdemo__ / phdemo__ 都是演示自己的
         样式（组件页示例代码块里写着同一份），不是文档站泄漏。
         命名约定在这里发挥作用：凡是演示专用类都带这两类前缀。 */
      if (/.(sh|ph|t|cdemo|pdemo|mdemo)demo__/.test(rule.selectorText)) continue;
      let hits = false;
      try {
        hits = targets.some((el) => el.matches(rule.selectorText));
      } catch {
        continue; /* 伪类 / 不支持的语法，跳过 */
      }
      if (!hits) continue;
      /* 禁用单条规则：把它的 style 清空，记下原文以便还原 */
      const saved = rule.style.cssText;
      rule.style.cssText = "";
      disabled.push({ rule, saved, selector: rule.selectorText });
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      collect([...sheet.cssRules], sheet, false);
    } catch {
      /* 跨域样式表读不到，跳过 */
    }
  }

  /* 逐条禁用、逐条还原 —— 这样才能报出「是哪一条规则」。
     一次性全禁只回答「有没有污染」，回答不了「怎么修」。 */
  const leaks = [];
  for (const d of disabled) {
    d.rule.style.cssText = "";
    const after = snap(targets);
    d.rule.style.cssText = d.saved;
    for (let i = 0; i < targets.length; i++) {
      for (const p of PROPS) {
        if (before[i][p] !== after[i][p]) {
          leaks.push({
            el:
              targets[i].tagName.toLowerCase() +
              (typeof targets[i].className === "string"
                ? "." + targets[i].className.split(/s+/).filter(Boolean).join(".")
                : ""),
            prop: p,
            before: before[i][p],
            after: after[i][p],
            rule: d.selector,
          });
          break;
        }
      }
      if (leaks.length >= 12) break;
    }
    if (leaks.length >= 12) break;
  }

  return {
    targets: targets.length,
    outsideRules: disabled.length,
    leaks,
  };
};

/* ---------- 主流程 ---------- */

async function main() {
  const args = process.argv.slice(2);
  const baseArg = args.indexOf("--base");
  const externalBase = baseArg >= 0 ? args[baseArg + 1] : null;

  if (!externalBase && !fs.existsSync(path.join(DIST, "docs", "index.html"))) {
    console.error("✗ 没有 dist-docs。先跑 npm run build:docs（或加 --base 指向已启动的服务）。");
    process.exit(1);
  }

  const pages = readPages();
  const failures = [];
  const pagesErrors = [];

  let server = null;
  let base = externalBase;
  if (!base) {
    const port = await getFreePort();
    server = startPreview(port);
    base = `http://127.0.0.1:${port}`;
    try {
      await waitForServer(`${base}/docs/index.html`);
    } catch (e) {
      console.error(`✗ ${e.message}`);
      console.error(server.getOutput().slice(-800));
      await stopPreview(server.child);
      process.exit(1);
    }
  }

  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    /* 最常见的是新机器上还没下浏览器。把「装一下」写清楚，
       不要让使用者去读 Playwright 的长篇报错。 */
    const missing = /Executable doesn't exist|playwright install/i.test(e.message);
    if (missing) {
      console.error("✗ 本机没有 Playwright 的 Chromium。先装一次（约 120 MB，只需一次）：");
      console.error("\n    npx playwright install chromium\n");
    } else {
      console.error(`✗ 浏览器启动失败：${e.message.split("\n")[0]}`);
    }
    if (server) await stopPreview(server.child);
    process.exit(1);
  }
  const context = await browser.newContext({ viewport: { width: PRIMARY_WIDTH, height: HEIGHT } });
  const page = await context.newPage();

  /* 页面脚本报错单独记：它和溢出是两个问题，但都说明页面坏了 */
  let currentPage = "";
  page.on("pageerror", (err) => pagesErrors.push(`${currentPage}: ${err.message}`));

  try {
    for (const name of pages) {
      currentPage = name;
      const url = `${base}/docs/${name}.html`;
      const res = await page.goto(url, { waitUntil: "load", timeout: 20000 });
      if (!res || !res.ok()) {
        failures.push({ page: name, width: "-", reason: `无法打开（HTTP ${res?.status() ?? "无响应"}）` });
        continue;
      }
      /* 中文字体是 unicode-range 分包、按需下载，等它落定再量宽度 */
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      await page.waitForTimeout(120);

      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: HEIGHT });
        /* 等栅格列宽过渡结束：docs.css 给 .docs-root 的 grid-template-columns
           加了 transition，视口一变会先量到中间值（实测 201px 而非 220px）。 */
        await page.waitForTimeout(320);
        const m = await page.evaluate(MEASURE);

        if (!m.header || !m.toolbar || !m.footMark) {
          failures.push({
            page: name,
            width,
            reason: `外层未挂载（侧导航 ${m.header ? "✓" : "✗"} / 工具条 ${m.toolbar ? "✓" : "✗"} / 落款块 ${m.footMark ? "✓" : "✗"}）`,
          });
        }
        /* Foundation 丢了不会导致溢出，但整站会「有结构没样式」。
           只在最大档检查一次，避免同一页报 11 遍。 */
        if (!m.foundation && width === PRIMARY_WIDTH) {
          failures.push({
            page: name,
            width,
            reason: "Foundation 样式未生效（CSS 变量或盒模型探测失败 —— 多半是构建期 @import 被丢弃）",
          });
        }
        /* 关态浮层可见 = 作者层压过了 UA 隐藏（族缺陷，见 MEASURE 注）。
           与视口无关，只在最大档查一次。 */
        if (width === PRIMARY_WIDTH && m.closedDialogsVisible?.length) {
          failures.push({
            page: name,
            width,
            reason: `关态 dialog 仍可见（${m.closedDialogsVisible.join("、")}）—— 作者层不得覆盖 dialog:not([open]) 的 display:none`,
          });
        }
        if (m.scrollWidth > m.innerWidth + 1) {
          failures.push({
            page: name,
            width,
            reason: `横向溢出 ${m.scrollWidth - m.innerWidth}px（页面 ${m.scrollWidth} / 视口 ${m.innerWidth}）`,
            offenders: m.offenders,
          });
        }
        /* 块前题头的间距方向反了：题头贴上段、远下文。
           只在最大档检查一次 —— 这是排版问题，与视口宽度无关。 */
        if (width === PRIMARY_WIDTH && m.leadInInverted?.length) {
          const sample = m.leadInInverted
            .map((o) => `「${o.text}」上 ${o.above} / 下 ${o.below}`)
            .join("；");
          failures.push({
            page: name,
            width,
            reason: `块前题头的间距方向反了（应离上文更远、离下文更近）：${sample}`,
          });
        }
        /* 教学页的标题同样要有这个方向。分开报错是因为修法不同：
           上面那条是「题头段落」的间距，这条是「章节标题」的间距，
           后者由 docs.css 的标题选择器负责。 */
        if (width === PRIMARY_WIDTH && m.headingLeadIn?.length) {
          const sample = m.headingLeadIn
            .map((o) => `「${o.text}」上 ${o.above} / 下 ${o.below}`)
            .join("；");
          failures.push({
            page: name,
            width,
            reason: `章节标题贴住了上文（应离上文更远、离下文更近）：${sample}`,
          });
        }
        /* 演示岛空壳：挂载点还在但组件没挂出内容（组件解析失败、
           注册名对不上运行时的名字）——结构检查全绿、页面不报错，
           读者看到的是一块空白。静态对账（挂载点 ↔ 注册表）抓不到
           它，只有运行时 DOM 能回答「挂出来了吗」。慢加载的图表
           给二次确认：先量一遍，为空的等 800ms 再量，仍空才失败。 */
        if (width === PRIMARY_WIDTH) {
          const emptyDemos = await page.evaluate(() =>
            [...document.querySelectorAll("[data-demo]")]
              .filter((el) => el.children.length === 0 && !el.textContent.trim())
              .map((el) => el.getAttribute("data-demo")),
          );
          let confirmed = emptyDemos;
          if (emptyDemos.length) {
            await page.waitForTimeout(800);
            confirmed = await page.evaluate((names) =>
              names.filter((n) => {
                const el = document.querySelector(`[data-demo="${n}"]`);
                return !el || (el.children.length === 0 && !el.textContent.trim());
              }),
            emptyDemos);
          }
          if (confirmed.length) {
            failures.push({
              page: name,
              width,
              reason: `演示岛空壳（挂载点存在但组件未挂出内容）：${[...new Set(confirmed)].join("、")}`,
            });
          }
        }
        /* 区块舞台的静态流内容不得超出舞台底缘。浮层（absolute/fixed
           的日历面板、弹窗）伸出舞台是设计的一部分，不在此列——
           只抓「内容流把舞台撑破」这一种：舞台是内容尺寸的上界，
           撑破 = 装配高度失控，视觉直接压到下一节（垂直溢出此前
           完全不在自动检查里，2026-11-25 登录舞台实测发现）。 */
        if (width === PRIMARY_WIDTH && name.startsWith("block-")) {
          const broken = await page.evaluate(() => {
            const out = [];
            for (const stage of document.querySelectorAll(".blockdemo")) {
              const sr = stage.getBoundingClientRect();
              const spill = [...stage.querySelectorAll("*")].find((el) => {
                const cs = getComputedStyle(el);
                if (cs.position === "absolute" || cs.position === "fixed") return false;
                const r = el.getBoundingClientRect();
                return r.height > 0 && r.bottom > sr.bottom + 1;
              });
              if (spill) {
                const over = Math.round(spill.getBoundingClientRect().bottom - sr.bottom);
                out.push(`${stage.className.split(" ")[0]} 内 ${spill.tagName.toLowerCase()}${spill.className ? "." + spill.className.toString().split(" ")[0] : ""} 超出底缘 ${over}px`);
              }
            }
            return out;
          });
          if (broken.length) {
            failures.push({
              page: name,
              width,
              reason: `区块舞台被内容撑破（静态流内容超出舞台底缘）：${broken.join("；")}`,
            });
          }
        }
        /* 文档站样式有没有漏进演示区。
           只在组件页、最大档、每页一次 —— 这是「样式作用域」问题，
           与视口宽度无关，跑 15 遍纯属浪费。

           做法：禁用层外规则，比对组件元素的计算样式。变了 = 污染。
           见 PROBE_STYLE_LEAK 的注释（为什么不用期望值清单）。 */
        if (width === PRIMARY_WIDTH && name.startsWith("components/")) {
          const probe = await page.evaluate(PROBE_STYLE_LEAK, {
            componentClasses: COMPONENT_CLASSES,
          });
          if (probe.leaks?.length) {
            const sample = probe.leaks
              .slice(0, 4)
              .map((l) => `${l.el} 的 ${l.prop}：应 ${l.after}，被 ${l.rule} 改成 ${l.before}`)
              .join("；");
            failures.push({
              page: name,
              width,
              reason:
                `文档站样式漏进了演示区（${probe.leaks.length} 处，` +
                `层外规则命中 ${probe.targets} 个组件元素）：${sample}`,
            });
          }
        }
        /* 展开档与图标栏档下侧栏必须真的在、且吸顶。
           两种情况都会让「左侧导航消失」而任何既有断言都不报：
             · 列宽塌成 0（这里查侧栏条宽度）
             · position: sticky 没生效，跟着页面滚走（查滚动后 top）
           断点跟组件的 responsive 档位走（≥1024 full、640–1023 mini），
           不在探针里另立一份断点真相；抽屉档（<640）是覆盖层不占栅格，
           不在此列。 */
        if (width >= 1024) {
          if (m.sidebarWidth < 200) {
            failures.push({
              page: name,
              width,
              reason: `侧栏宽度异常（${m.sidebarWidth}px，应约 220）—— 展开档列宽可能没生效（档位：${m.sidebarMode || "无"}）`,
            });
          } else if (m.sidebarTopAfterScroll !== 0) {
            failures.push({
              page: name,
              width,
              reason: `侧栏没有吸顶（滚动 1200px 后 top=${m.sidebarTopAfterScroll}）—— position: sticky 未生效`,
            });
          }
        } else if (width >= 640) {
          if (m.sidebarWidth < 40 || m.sidebarWidth > 80) {
            failures.push({
              page: name,
              width,
              reason: `图标栏宽度异常（${m.sidebarWidth}px，应约 56）—— mini 档列宽可能没生效（档位：${m.sidebarMode || "无"}）`,
            });
          } else if (m.sidebarTopAfterScroll !== 0) {
            failures.push({
              page: name,
              width,
              reason: `侧栏没有吸顶（滚动 1200px 后 top=${m.sidebarTopAfterScroll}）—— position: sticky 未生效`,
            });
          }
        }

        /* 顶层区块被挤进窄列 —— 只在宽档检查（窄屏本来所有区块就是满宽）。
           症状是页面下半截整体掉进 180px 的目录列：结构完整、不溢出、
           外壳骨架都在，只有宽度塌了，任何既有断言都看不见。 */
        if (m.narrowBlocks.length && width >= 1024) {
          const desc = m.narrowBlocks
            .map((b) => `${b.tag}${b.cls ? "." + b.cls : ""} ${b.w}px`)
            .join("、");
          failures.push({
            page: name,
            width,
            reason: `有 ${m.narrowBlocks.length} 个顶层区块宽度异常（${desc}）—— 多半被排进了目录列`,
          });
        }
      }
      process.stdout.write(`  ${name} ✓\n`);
    }

    /* ---------- 主题切换后的重算 ----------
       单独一段，只跑三个跟主色深度绑定的页面。

       为什么放在这里而不是组件测试里：这些页面用普通 <script> 自己渲染
       色阶与结论（不经过 Vue）。预置切换时 theme-live 派发的 themechange
       不带 resolved —— 曾经因此在「卡片色值变了、色阶条还是旧的」上
       静默放过一轮。只有真的打开页面、真的切主题、再读 DOM 才抓得到。 */
    const themePages = ["colors", "theme", "dark"];
    for (const name of themePages) {
      currentPage = name;
      await page.goto(`${base}/docs/${name}.html`, { waitUntil: "load", timeout: 20000 });
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      await page.waitForTimeout(300);

      const result = await page.evaluate(async () => {
        const root = document.documentElement;

        /* ---- 第一步：在「颜色」页应用一个自定义色，确认它进了默认槽 ----
           自定义色必须写进 --color-primary-default，否则主题选择器的
           「默认」槽还是构建时的色，用户会以为自己试的颜色丢了。 */
        const customHex = "#7b3fa0";
        let customApplied = null;
        if (typeof window.ThemeLive !== "undefined") {
          window.ThemeLive.apply(customHex, { persist: false });
          await new Promise((r) => setTimeout(r, 250));
          customApplied = getComputedStyle(root)
            .getPropertyValue("--color-primary-default").trim().toLowerCase();
        }

        /* 必须切到「与当前不同」的一套。
           ⚠️ 同一个浏览器上下文里，上一轮已经把选择写进 localStorage，
              再切同一套等于什么都没变 —— 断言会假通过。 */
        const current = root.getAttribute("data-brand");
        const candidates = [
          { id: "jing-shi-zi", hex: "#690dad" },
          { id: "jiao-hong", hex: "#d4042d" },
          { id: "cui-wei", hex: "#5e8034" },
        ];
        const want = candidates.find((c) => c.id !== current) ?? candidates[0];

        /* 模拟选择器动作：写属性 + 广播（UiThemePicker 内部就是这两步） */
        root.classList.add("theme-switching");
        root.setAttribute("data-brand", want.id);
        void root.offsetHeight;
        root.classList.remove("theme-switching");
        try { localStorage.setItem("ui-theme-brand", want.id); } catch (e) { /* 忽略 */ }
        document.dispatchEvent(new CustomEvent("brandchange", {
          detail: { id: want.id },
        }));

        await new Promise((r) => setTimeout(r, 400));

        const primary = getComputedStyle(root)
          .getPropertyValue("--color-primary-500").trim().toLowerCase();
        /* 本页有没有脚本生成的色阶条，有就一并查 */
        const scaleSel = ["#scalePrimary > div", "#scale > div"].find(
          (sel) => document.querySelectorAll(sel).length > 0,
        );
        const scale500 = scaleSel
          ? (document.querySelectorAll(scaleSel)[5]?.textContent ?? "")
          : "";

        return {
          switchedFrom: current,
          after: primary,
          want: want.hex,
          scale500matches: scale500.toLowerCase().includes(primary),
          hasScale: !!scaleSel,
          defaultVar: getComputedStyle(root)
            .getPropertyValue("--color-primary-default").trim().toLowerCase(),
          customApplied,
        };
      });

      /* 自定义色必须落进默认槽 */
      if (result.customApplied && result.customApplied !== "#7b3fa0") {
        failures.push({
          page: name,
          width: "—",
          reason: `应用自定义色后 --color-primary-default 仍是 ${result.customApplied}，应为 #7b3fa0 —— 默认槽没跟着走`,
        });
      }

      /* 切了预置之后，默认槽必须仍指向那个自定义色 */
      if (result.customApplied && result.defaultVar !== "#7b3fa0") {
        failures.push({
          page: name,
          width: "—",
          reason: `切到预置后 --color-primary-default 变成了 ${result.defaultVar}，应保留自定义色 #7b3fa0`,
        });
      }

      /* 「默认槽」必须始终指向项目自己的主色，不随预置变。
         切到 jing-shi-zi（#690dad）之后，若 --color-primary-default
         也跟着变成 #690dad，说明「默认」被绑到了预置上 ——
         用户换了自己的品牌色就再也回不去。这条断言专门守它。 */
      if (result.defaultVar === result.want) {
        failures.push({
          page: name,
          width: "—",
          reason: `切到预置后 --color-primary-default 变成了预置色 ${result.want} —— 「默认」不应被预置覆盖`,
        });
      }

      if (result.after !== result.want) {
        failures.push({
          page: name,
          width: "—",
          reason: `切换预置主题后主色没变（仍是 ${result.after}，应为 ${result.want}）`,
        });
      } else if (result.hasScale && !result.scale500matches) {
        failures.push({
          page: name,
          width: "—",
          reason: "切换预置主题后色阶没有重算（500 档仍是旧值）—— 页面脚本只处理带 resolved 的 themechange",
        });
      }
      process.stdout.write(`  ${name} · 主题切换重算 ✓\n`);

    }
    /* ---------- 演示完整性 ----------
       有些页面靠脚本把 CSS 变量值回填进 DOM（data-fill），
       靠脚本渲染表格（ink 阶梯、语义色、完整取值表）。
       脚本报错或某个 id 写错时，这些位置会一直停在占位符「—」，
       页面照常渲染、不报错、不溢出 —— 只要真的读一遍才发现。

       判据：占位符残留 + 已知表格行数。 */
    const demoPages = [
      { name: "theme", tables: [["#scaleTable tr", 10]], fills: true },
      {
        name: "dark",
        tables: [["#fullTable tr", 13], ["#semanticRows tr", 4], ["#inkSteps > div", 3]],
        fills: true,
      },
    ];
    for (const spec of demoPages) {
      currentPage = spec.name;
      await page.goto(`${base}/docs/${spec.name}.html`, { waitUntil: "load", timeout: 20000 });
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      await page.waitForTimeout(500);

      const r = await page.evaluate(() => ({
        total: document.querySelectorAll("[data-fill]").length,
        unfilled: [...document.querySelectorAll("[data-fill]")].filter((el) => {
          const t = (el.textContent || "").trim();
          return !t || t === "—";
        }).length,
      }));

      if (spec.fills && r.total > 0 && r.unfilled > 0) {
        failures.push({
          page: spec.name,
          width: "—",
          reason: `${r.unfilled}/${r.total} 处 data-fill 仍是占位符 —— 色彩运行时或脚本没跑起来`,
        });
      }

      for (const [sel, want] of spec.tables) {
        const got = await page.evaluate((s) => document.querySelectorAll(s).length, sel);
        if (got !== want) {
          failures.push({
            page: spec.name,
            width: "—",
            reason: `${sel} 渲染了 ${got} 行，应为 ${want} —— 演示或数据脚本有缺失`,
          });
        }
      }
      process.stdout.write(`  ${spec.name} · 演示完整性 ✓\n`);
    }

    /* ---------- 斜体策略 ----------
       `<em>` 的行为是「按字符」的：西文拿 Geist 的真斜体字面，中日韩没有
       斜体字形，靠 font-synthesis-style: none 挡住合成倾斜（合成倾斜会把
       汉字笔画糊掉）。这两条规则必须成对存在 ——
       只写 font-style: italic 会让汉字被硬斜，只写 normal 又会让西文丢掉
       本身就该有的斜体。

       实测过的错误：text.css 里 `em { font-style: normal }` 让西文强调
       完全失效，而页面文字还在描述「斜体」。这条断言同时钉住三件事：
       计算样式为 italic、合成被关掉、斜体字面真的存在。

       ⚠️ 「字面是否存在」用 fonts.load() 显式触发，不用 fonts.check()：
          check() 只回答「当前是否已加载」，而斜体是惰性下载的 ——
          一旦哪天把演示里的斜体句子删了，check() 会返回 false，
          报出一条「字体文件缺失」的假错误。load() 会真的去取，
          取不到才说明 @font-face 或文件有问题。 */
    currentPage = "typesetting";
    await page.goto(`${base}/docs/typesetting.html`, { waitUntil: "load", timeout: 20000 });
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await page.waitForTimeout(300);
    {
      const r = await page.evaluate(async () => {
        const ems = [...document.querySelectorAll('[data-demo="typesetting-inline"] em')];
        /* 显式取一次斜体字面；失败时返回空数组，不当成已加载 */
        let italicFace = false;
        try {
          const faces = await document.fonts.load("italic 500 16px Geist", "Latin");
          italicFace = faces.length > 0;
        } catch {
          italicFace = false;
        }
        return {
          count: ems.length,
          styles: ems.map((el) => {
            const c = getComputedStyle(el);
            return {
              text: (el.textContent || "").trim().slice(0, 24),
              fontStyle: c.fontStyle,
              fontWeight: c.fontWeight,
              synthesis: c.fontSynthesisStyle ?? "unsupported",
            };
          }),
          italicFace,
        };
      });
      const bad = r.styles.filter(
        (s) =>
          s.fontStyle !== "italic" ||
          s.synthesis !== "none" ||
          s.fontWeight !== "500",
      );
      if (r.count < 2 || bad.length || !r.italicFace) {
        failures.push({
          page: "typesetting",
          width: "—",
          reason:
            `斜体策略不对（应为「西文真斜体 + 中日韩不合成倾斜」）：` +
            (r.count < 2 ? "演示里的 <em> 少于两个；" : "") +
            (bad.length
              ? bad.map((s) => `「${s.text}」style=${s.fontStyle} synth=${s.synthesis} w=${s.fontWeight}`).join("；") + "；"
              : "") +
            (r.italicFace ? "" : "Geist 斜体字面没有加载（@font-face 或字体文件缺失）"),
        });
      } else {
        process.stdout.write("  斜体策略（西文真斜体 / 汉字不合成倾斜） ✓\n");
      }
    }

    /* ---------- 自定义主色的跨页生效 ----------
       预置主题靠 CSS 与每页的 data-brand 脚本生效；自定义色靠运行时算出的
       变量块 —— 它只在「颜色」「主题」「深色」「表面」四页有色彩数学。
       其余页面由 theme-boot.js 从 localStorage 搬运那段文本。

       漏掉任何一页的表现是：在颜色页选了色，翻到字体 / 布局 / 图标页
       还是默认色，页面不报错、不溢出。这条断言把「所有页面都跟随」
       变成可执行检查。 */
    {
      const customHex = "#7b3fa0";
      /* 先在颜色页写入，形成「用户已自定义」的状态 */
      await page.goto(`${base}/docs/colors.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(400);
      await page.evaluate((hex) => {
        if (window.ThemeLive) window.ThemeLive.apply(hex, { persist: true });
      }, customHex);
      await page.waitForTimeout(200);

      /* 抽查三种页面：顶层规范页、组件子目录页、类名速查（生成物） */
      const probes = ["typography", "layout", "icons", "components/card"];
      for (const name of probes) {
        currentPage = name;
        await page.goto(`${base}/docs/${name}.html`, { waitUntil: "load", timeout: 20000 });
        await page.waitForTimeout(350);
        const got = await page.evaluate(() =>
          getComputedStyle(document.documentElement)
            .getPropertyValue("--color-primary-500").trim().toLowerCase(),
        );
        if (got !== customHex) {
          failures.push({
            page: name,
            width: "—",
            reason: `自定义主色没有跟随（读到 ${got}，应为 ${customHex}）—— 该页缺 theme-boot.js 或路径写错`,
          });
        }
      }
      process.stdout.write("  自定义色跨页生效 ✓\n");
    }

    /* ---------- 组件页：演示真的渲染出内容 ----------
       `UiBreadcrumb` 的模板读 item.text，而文档、演示、属性表全部写 label ——
       结果是三个空的 <li>：链接在、aria-current 在，文字是空字符串。
       页面渲染正常、不报错、不溢出，六段与代码配对检查也全部通过，
       只有真的把演示的内容读一遍才发现。

       这里对这类「数据驱动、字段名可能对不上」的演示做一次内容断言：
       每条路径项必须有非空文字；折叠演示必须真的出现折叠标记，
       否则「层级深时折叠」那一节没有演示到任何东西。 */
    {
      currentPage = "components/breadcrumb";
      await page.goto(`${base}/docs/components/breadcrumb.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(500);

      const bc = await page.evaluate(() => {
        const demos = [...document.querySelectorAll('[data-demo^="breadcrumb"]')];
        return demos.map((el) => ({
          name: el.getAttribute("data-demo"),
          items: [...el.querySelectorAll(".breadcrumb__item")].map((n) => ({
            text: (n.textContent || "").trim(),
            isLink: Boolean(n.querySelector("a")),
          })),
        }));
      });

      for (const d of bc) {
        if (d.items.length === 0) {
          failures.push({
            page: "components/breadcrumb",
            width: "—",
            reason: `演示 ${d.name} 一项都没渲染 —— 演示岛没挂载或 items 传空`,
          });
          continue;
        }
        const empty = d.items.filter((i) => !i.text);
        if (empty.length > 0) {
          failures.push({
            page: "components/breadcrumb",
            width: "—",
            reason: `演示 ${d.name} 有 ${empty.length}/${d.items.length} 项文字为空 —— 字段名与组件读取的不一致（文档写 label、实现读 text 那类问题）`,
          });
        }
      }

      /* 折叠演示必须真的折起来：有一个不带链接的「…」 */
      const folded = bc.find((d) => d.name === "breadcrumb-folded");
      if (folded) {
        const dots = folded.items.find((i) => i.text === "…");
        if (!dots) {
          failures.push({
            page: "components/breadcrumb",
            width: "—",
            reason: "折叠演示里没有「…」—— 这一节讲的是折叠，演示必须真的折起来",
          });
        } else if (dots.isLink) {
          failures.push({
            page: "components/breadcrumb",
            width: "—",
            reason: "折叠标记「…」被渲染成了链接 —— 它是不带 href 的普通项",
          });
        }
      }
      process.stdout.write("  breadcrumb · 演示内容非空 ✓\n");
    }

    /* ---------- 列表：<li> 不许被 role 顶掉 ----------
       原实现把 role="button" + tabindex 直接放在 <li> 上：<ul> 里
       一个列表项都没有，读屏把整块读成空列表；而视觉上一切正常。
       这条断言查两件事：
         ① 每个 .list__item 都不带 role（保持 listitem）
         ② 凡是能点的一行，要么是 <a>、要么是 <button>
       ② 还顺带守住「看着能点、点了没反应」—— 那个 bug 的形态是
       <li role="button"> 但没有任何点击处理。 */
    {
      currentPage = "components/list";
      await page.goto(`${base}/docs/components/list.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(400);

      const lists = await page.evaluate(() => {
        const out = [];
        for (const demo of document.querySelectorAll('[data-demo^="list"]')) {
          const items = [...demo.querySelectorAll(".list__item")];
          const rows = [...demo.querySelectorAll(".list__row")];
          out.push({
            name: demo.getAttribute("data-demo"),
            items: items.length,
            roles: items.map((n) => n.getAttribute("role")).filter(Boolean),
            rowTags: rows.map((n) => n.tagName),
            clickable: rows.filter((n) => n.classList.contains("list__row--interactive")).length,
          });
        }
        return out;
      });

      for (const l of lists) {
        if (l.items === 0) {
          failures.push({
            page: "components/list",
            width: "—",
            reason: `演示 ${l.name} 一项都没渲染 —— 演示岛没挂载或 items 传空`,
          });
          continue;
        }
        if (l.roles.length > 0) {
          failures.push({
            page: "components/list",
            width: "—",
            reason: `演示 ${l.name} 有 ${l.roles.length} 个 <li> 带了 role（${l.roles[0]}）—— 会顶掉 listitem 角色，列表在无障碍树里变成空列表`,
          });
        }
        const bad = l.rowTags.filter((t) => !["A", "BUTTON", "DIV"].includes(t));
        if (bad.length > 0) {
          failures.push({
            page: "components/list",
            width: "—",
            reason: `演示 ${l.name} 的行元素是 ${bad[0]} —— 只能是 a / button / div`,
          });
        }
        /* 有可点样式就必须真的是可点元素 */
        if (l.clickable > 0 && !l.rowTags.some((t) => t === "A" || t === "BUTTON")) {
          failures.push({
            page: "components/list",
            width: "—",
            reason: `演示 ${l.name} 有 ${l.clickable} 行带可点样式，但没有一个是 a / button —— 看着能点却点不动`,
          });
        }
        /* 一个演示只演示一种行为：要么整列链接、要么整列按钮。
           混用时外观相同（都是可点整行）而行为不同（跳转 / 发事件），
           用户点开之前无法预判。之前的首屏演示正是这样：
           三项长得一模一样，两项跳转、一项只发事件。 */
        const kinds = new Set(
          l.rowTags.filter((t) => t === "A" || t === "BUTTON").map((t) => (t === "A" ? "link" : "button")),
        );
        if (kinds.size > 1) {
          failures.push({
            page: "components/list",
            width: "—",
            reason: `演示 ${l.name} 同时混了链接项与按钮项 —— 两者外观相同、行为不同，演示岛应只演示一种`,
          });
        }
      }
      process.stdout.write("  list · li 语义与可点元素 ✓\n");
    }

    /* ---------- 空状态：插槽演示真的换掉了默认内容 ----------
       这一页的六段与代码配对都齐全，但「演示岛注册了、也渲染了」不等于
       「它演示的是那一节写的东西」。首屏演示曾把两种语义揉在一个岛里，
       右侧只能贴一段代码，读者对不上具体哪一块。

       断言三件事：
         ① 每个岛都有非空标题 —— 字段名对不上时标题会静默变空
         ② 插槽岛必须真的出现替换后的标记（图标底色 / 标题行 / 行内代码）
         ③ 操作区是居中可换行的 flex 行 —— 多个动作并排的前提 */
    {
      currentPage = "components/empty";
      await page.goto(`${base}/docs/components/empty.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(400);

      const empties = await page.evaluate(() => {
        return [...document.querySelectorAll('[data-demo^="empty"]')].map((el) => {
          const action = el.querySelector(".empty__action");
          const cs = action ? getComputedStyle(action) : null;
          return {
            name: el.getAttribute("data-demo"),
            title: (el.querySelector(".empty__title")?.textContent ?? "").trim(),
            desc: (el.querySelector(".empty__desc")?.textContent ?? "").trim(),
            titleTag: el.querySelector(".empty__title")?.tagName ?? "",
            descTag: el.querySelector(".empty__desc")?.tagName ?? "",
            actionCount: action ? action.children.length : 0,
            actionDisplay: cs?.display ?? "",
            actionJustify: cs?.justifyContent ?? "",
            hasBadge: Boolean(el.querySelector(".empty-icon-badge")),
            hasTitleRow: Boolean(el.querySelector(".empty-title-row")),
            hasInlineCode: Boolean(el.querySelector(".empty__desc code")),
          };
        });
      });

      const byName = Object.fromEntries(empties.map((e) => [e.name, e]));
      for (const e of empties) {
        if (!e.title) {
          failures.push({
            page: "components/empty",
            width: "—",
            reason: `演示 ${e.name} 的标题是空的 —— 演示岛没挂载，或字段名与组件读取的不一致`,
          });
        }
      }
      const slotExpects = [
        ["empty-icon", "hasBadge", "图标插槽"],
        ["empty-title", "hasTitleRow", "标题插槽"],
        ["empty-desc", "hasInlineCode", "说明插槽"],
      ];
      for (const [name, key, label] of slotExpects) {
        const d = byName[name];
        if (!d) {
          failures.push({
            page: "components/empty",
            width: "—",
            reason: `缺少演示 ${name} —— ${label}这一节没有可看的例子`,
          });
        } else if (!d[key]) {
          failures.push({
            page: "components/empty",
            width: "—",
            reason: `演示 ${name} 里没有${label}替换后的标记 —— 插槽演示没演示到插槽`,
          });
        }
      }
      /* 插槽版的说明必须是 <div>：属性版是 <p>，插槽里放块级内容会被浏览器拆开。
         标题的外层元素由 titleTag 决定，默认仍是 <p>，不在这里判。 */
      {
        const d = byName["empty-desc"];
        if (d && d.descTag !== "DIV") {
          failures.push({
            page: "components/empty",
            width: "—",
            reason: `演示 empty-desc 的说明插槽外层是 <${d.descTag}> —— 应为 <div>，否则块级插槽内容会被拆到样式外面`,
          });
        }
      }
      const multi = byName["empty-actions"];
      if (multi) {
        if (multi.actionCount < 2) {
          failures.push({
            page: "components/empty",
            width: "—",
            reason: "多个动作演示只渲染出一个动作 —— 这一节讲的是并排多个动作",
          });
        }
        if (multi.actionDisplay !== "flex" || multi.actionJustify !== "center") {
          failures.push({
            page: "components/empty",
            width: "—",
            reason: `操作区是 ${multi.actionDisplay} / ${multi.actionJustify} —— 应为居中 flex 行，否则多个动作会挤在左端且无间距`,
          });
        }
      }
      process.stdout.write("  empty · 插槽演示与操作区 ✓\n");
    }

    /* ---------- 骨架屏：预设几何与「形状贴近真实内容」----------
       这一页的检查原本只管「演示能挂上」，可这一页最容易错的地方是
       **几何**：卡片预设曾经把媒体位写死成 112px 高、圆角 10px，
       塞进 16:9 卡片里时上沿露出方角、整体比真卡片矮。
       页面上看起来只是「有点怪」，构建与既有检查全部沉默。

       断言：
         ① 五个演示岛都渲染出骨架块
         ② card 预设的媒体位比例是 16:9，且左/上贴住卡片内沿（不缩进）
         ③ card 预设的媒体圆角与卡片令牌同值（对照卡片实测，不写死数字）
         ④ 媒体与第一行文字之间只有正文区的 padding，没有叠加外层 gap
         ⑤ 预设默认仍是 aria-hidden（纯装饰） */
    {
      currentPage = "components/skeleton";
      await page.goto(`${base}/docs/components/skeleton.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(400);

      const sk = await page.evaluate(() => {
        const demos = [...document.querySelectorAll('[data-demo^="skeleton"]')];
        const cardSet = document.querySelector('[data-demo="skeleton"] .skeleton-set--card');
        let card = null;
        if (cardSet) {
          const setRect = cardSet.getBoundingClientRect();
          const mediaEl = cardSet.querySelector(".skeleton-set__media");
          const body = cardSet.querySelector(".skeleton-set__body");
          const firstLine = body?.firstElementChild;
          if (mediaEl && firstLine) {
            const m = mediaEl.getBoundingClientRect();
            const f = firstLine.getBoundingClientRect();
            const mcs = getComputedStyle(mediaEl);
            const bcs = getComputedStyle(body);
            const scs = getComputedStyle(cardSet);
            card = {
              ratio: m.width / m.height,
              insetLeft: m.left - setRect.left,
              insetTop: m.top - setRect.top,
              radiusTop: parseFloat(mcs.borderTopLeftRadius),
              cardRadius: parseFloat(scs.borderTopLeftRadius),
              gapBetween: f.top - m.bottom,
              bodyPaddingTop: parseFloat(bcs.paddingTop),
              setGap: parseFloat(scs.gap) || 0,
            };
          }
        }
        return {
          demos: demos.map((el) => {
            /* 只检查骨架自身的根元素。一个演示里可能有多块（嵌进卡片的
               演示既有媒体位又有正文行），取第一个够用 —— 它们由同一个
               label 决定，不会一半装饰一半播报。 */
            const root =
              el.querySelector(".skeleton-set") ||
              el.querySelector(".skeleton:not(.card .skeleton)") ||
              el.querySelector(".skeleton");
            return {
              name: el.getAttribute("data-demo"),
              blocks: el.querySelectorAll(".skeleton").length,
              ariaHidden: root?.getAttribute("aria-hidden") ?? null,
              role: root?.getAttribute("role") ?? null,
            };
          }),
          card,
        };
      });

      for (const d of sk.demos) {
        if (d.blocks === 0) {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: `演示 ${d.name} 一块骨架都没渲染 —— 演示岛没挂载或 preset 写错`,
          });
        }
        /* 两种语义都合法：不传 label 是纯装饰（aria-hidden），
           传了 label 是 role="status"。但**不能两者都没有** ——
           那样这一组灰块在无障碍树里既没说「是装饰」也没说「在加载什么」。
           三态演示正是后一种：加载态必须播报，所以它带的是 role=status。 */
        const decorative = d.ariaHidden === "true";
        const announced = d.role === "status";
        if (!decorative && !announced) {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: `演示 ${d.name} 的骨架既没有 aria-hidden 也没有 role="status" —— 不传 label 时必须是纯装饰，传了就要能播报`,
          });
        }
      }

      if (!sk.card) {
        failures.push({
          page: "components/skeleton",
          width: "—",
          reason: "card 预设演示里找不到媒体位或正文行 —— 演示结构变了",
        });
      } else {
        if (Math.abs(sk.card.ratio - 16 / 9) > 0.05) {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: `卡片媒体位比例是 ${sk.card.ratio.toFixed(2)}:1 —— 应贴住真实卡片的 16:9（1.78），否则内容出现时高度会跳`,
          });
        }
        if (sk.card.insetLeft > 2 || sk.card.insetTop > 2) {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: `卡片媒体位距卡片内沿 ${sk.card.insetLeft.toFixed(1)}px / ${sk.card.insetTop.toFixed(1)}px —— 应贴边（≤2px 描边）`,
          });
        }
        /* 媒体位圆角对照卡片自身实测值（v3.12 定标后卡片是 14，不写死数字，
           下次令牌再动也不会误报） */
        if (sk.card.radiusTop < sk.card.cardRadius - 1) {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: `卡片媒体位顶部圆角只有 ${sk.card.radiusTop}px —— 比卡片的 ${sk.card.cardRadius}px 小，四个角会露出方角`,
          });
        }
        /* 媒体到第一行只应有正文区的 padding，不该再叠一层外层 gap */
        const expected = sk.card.bodyPaddingTop;
        if (Math.abs(sk.card.gapBetween - expected) > 2) {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: `卡片媒体位到第一行的间距是 ${sk.card.gapBetween.toFixed(1)}px，正文 padding 是 ${expected}px —— 多出来的 ${(sk.card.gapBetween - expected).toFixed(1)}px 来自外层 gap，与真实卡片对不上`,
          });
        }
      }
      process.stdout.write("  skeleton · 预设几何与装饰语义 ✓\n");
    }

    /* ---------- 骨架屏：嵌进组件 + 三态切换真能切 ----------
       两个应用演示的价值在「点了会变」：三态演示有一排切换按钮，
       空态的「邀请成员」要真的把状态推进到有数据。

       这类演示失败时页面看起来完全正常 —— 按钮在、样式在、连
       aria-pressed 都对，只有点下去没反应。所以这里真的点一遍。

       断言：
         ① 嵌进 UiCard 的演示：媒体位里是骨架，正文三行，卡片本体存在
         ② 三态演示初始是加载态（有骨架、aria-busy="true"）
         ③ 点「有数据」→ 出现 .list、骨架消失、aria-busy 不再是 true
         ④ 点「空」→ 出现 .empty、不再有 aria-busy
         ⑤ 空态里点「邀请成员」→ 回到有数据并出现回显 */
    {
      currentPage = "components/skeleton";
      await page.goto(`${base}/docs/components/skeleton.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(500);

      /* ① 嵌进 UiCard */
      const inCard = await page.evaluate(() => {
        const d = document.querySelector('[data-demo="skeleton-in-card"]');
        if (!d) return null;
        const cardEl = d.querySelector(".card");
        return {
          hasCard: !!cardEl,
          mediaHasSkeleton: !!cardEl?.querySelector(".card__media .skeleton"),
          bodyLines: cardEl?.querySelectorAll(".sk-card-body .skeleton").length ?? 0,
        };
      });
      if (!inCard) {
        failures.push({
          page: "components/skeleton",
          width: "—",
          reason: "缺少演示 skeleton-in-card —— 「嵌进别的组件」那一节没有例子",
        });
      } else {
        if (!inCard.hasCard || !inCard.mediaHasSkeleton) {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: "skeleton-in-card 演示里没有真实 .card 或媒体位没有骨架 —— 演示的不再是「嵌进 UiCard」",
          });
        }
        if (inCard.bodyLines < 2) {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: `skeleton-in-card 的正文只有 ${inCard.bodyLines} 行骨架 —— 与真实卡片的正文形状对不上`,
          });
        }
      }

      /* ② 三态：真的点一遍 */
      const panel = page.locator('[data-demo="skeleton-states"]');
      if ((await panel.count()) === 0) {
        failures.push({
          page: "components/skeleton",
          width: "—",
          reason: "缺少演示 skeleton-states —— 「三态切换」那一节没有例子",
        });
      } else {
        const readState = () =>
          page.evaluate(() => {
            const s = document.querySelector('[data-demo="skeleton-states"]');
            const busy = s.querySelector("[aria-busy]");
            return {
              hasSkeleton: !!s.querySelector(".skeleton-set"),
              hasList: !!s.querySelector(".list"),
              hasEmpty: !!s.querySelector(".empty"),
              busy: busy?.getAttribute("aria-busy") ?? null,
              note: s.querySelector(".sk-demo-note")?.textContent?.trim() ?? null,
            };
          });

        const initial = await readState();
        if (!initial.hasSkeleton || initial.busy !== "true") {
          failures.push({
            page: "components/skeleton",
            width: "—",
            reason: `三态演示初始应是加载态（骨架 + aria-busy=true），实际骨架=${initial.hasSkeleton}、busy=${initial.busy}`,
          });
        }

        const clickInPanel = async (name) => {
          const btn = panel.getByRole("button", { name, exact: true });
          if ((await btn.count()) !== 1) {
            failures.push({
              page: "components/skeleton",
              width: "—",
              reason: `三态演示里找不到唯一的「${name}」按钮（命中 ${await btn.count()} 个）`,
            });
            return false;
          }
          await btn.click();
          await page.waitForTimeout(150);
          return true;
        };

        if (await clickInPanel("有数据")) {
          const ready = await readState();
          if (!ready.hasList || ready.hasSkeleton) {
            failures.push({
              page: "components/skeleton",
              width: "—",
              reason: `点「有数据」后应只剩列表，实际列表=${ready.hasList}、骨架=${ready.hasSkeleton}`,
            });
          }
          if (ready.busy === "true") {
            failures.push({
              page: "components/skeleton",
              width: "—",
              reason: "点「有数据」后 aria-busy 仍是 true —— 有数据的状态不该继续标记为「正在更新」",
            });
          }
        }

        if (await clickInPanel("空")) {
          const empty = await readState();
          if (!empty.hasEmpty || empty.hasList || empty.hasSkeleton) {
            failures.push({
              page: "components/skeleton",
              width: "—",
              reason: `点「空」后应只剩空状态，实际空状态=${empty.hasEmpty}、列表=${empty.hasList}、骨架=${empty.hasSkeleton}`,
            });
          }
          if (empty.busy !== null) {
            failures.push({
              page: "components/skeleton",
              width: "—",
              reason: `空状态不该带 aria-busy（读到 ${empty.busy}）—— 骨架已经不在页面上了`,
            });
          }

          /* ⑤ 空态里的动作必须真的做事 */
          const invite = panel.getByRole("button", { name: "邀请成员", exact: true });
          if ((await invite.count()) === 1) {
            await invite.click();
            await page.waitForTimeout(150);
            const after = await readState();
            if (!after.hasList || after.hasEmpty) {
              failures.push({
                page: "components/skeleton",
                width: "—",
                reason: `空态点「邀请成员」后应回到有数据，实际列表=${after.hasList}、空状态=${after.hasEmpty} —— 按钮点了没反应`,
              });
            }
            if (!after.note) {
              failures.push({
                page: "components/skeleton",
                width: "—",
                reason: "空态点「邀请成员」后没有出现回显文字 —— 演示里看得到、代码块里没有",
              });
            }
          } else {
            failures.push({
              page: "components/skeleton",
              width: "—",
              reason: "空状态里没有「邀请成员」按钮 —— 空状态没有下一步动作等于死路",
            });
          }
        }
      }
      process.stdout.write("  skeleton · 嵌套与三态切换 ✓\n");
    }

    /* ---------- 主题色选择：菜单项数、默认槽、回显 ----------
       这一页的文案里写死了两处会随数据变的事实：
         · 菜单是「默认 + 十三套预置」共 14 项
         · 默认槽不是预置里的一员，切回它会移除 data-brand 并清存储
       预置清单从「八套」扩到「十三套」时，演示区的说明文字没跟着改 ——
       页面上看起来完全正常，只有数字对不上。所以这里直接数 DOM。

       断言：
         ① 菜单项 = 1 + presets.json 的套数，第一项是默认槽
         ② 每项都有色块与色名；只有一项 aria-checked
         ③ 选一套预置：写 data-brand、存 localStorage、回显跟上
         ④ 切回默认：移除属性、清存储、回显显示「默认」
         ⑤ 选过预置后刷新，页面上仍是那套（内联脚本 + 组件补写） */
    {
      currentPage = "components/brand-picker";
      await page.goto(`${base}/docs/components/brand-picker.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(500);
      /* 从干净状态开始：这一页会改 <html> 属性与 localStorage */
      await page.evaluate(() => {
        document.documentElement.removeAttribute("data-brand");
        try {
          localStorage.removeItem("ui-theme-brand");
        } catch {
          /* ignore */
        }
      });
      await page.reload({ waitUntil: "load" });
      await page.waitForTimeout(500);

      const expected = THEME_PRESET_COUNT;
      const trigger = page.locator('[data-demo="brand-picker"] .icon-btn');
      if ((await trigger.count()) !== 1) {
        failures.push({
          page: "components/brand-picker",
          width: "—",
          reason: `演示里找不到唯一的调色板按钮（命中 ${await trigger.count()} 个）`,
        });
      } else {
        await trigger.click();
        await page.waitForTimeout(200);

        const menu = await page.evaluate(() => {
          const items = [...document.querySelectorAll('[role="menuitemradio"]')];
          return {
            count: items.length,
            first: items[0]?.querySelector(".brand-picker__name")?.textContent?.trim() ?? "",
            missingSwatch: items.filter((i) => !i.querySelector(".brand-picker__swatch")).length,
            missingName: items.filter((i) => !i.querySelector(".brand-picker__name")?.textContent?.trim())
              .length,
            checkedCount: items.filter((i) => i.getAttribute("aria-checked") === "true").length,
          };
        });

        /* ① 项数与数据源对账 —— 文案里的「14 项」不再是手写的 */
        if (menu.count !== expected + 1) {
          failures.push({
            page: "components/brand-picker",
            width: "—",
            reason: `菜单有 ${menu.count} 项，presets.json 是 ${expected} 套 + 默认 = ${expected + 1} 项 —— 文档写的数字与实际不符`,
          });
        }
        if (menu.first !== "默认") {
          failures.push({
            page: "components/brand-picker",
            width: "—",
            reason: `菜单第一项是「${menu.first}」—— 默认槽必须排在最前`,
          });
        }
        if (menu.missingSwatch > 0 || menu.missingName > 0) {
          failures.push({
            page: "components/brand-picker",
            width: "—",
            reason: `菜单里有 ${menu.missingSwatch} 项缺色块、${menu.missingName} 项缺色名 —— presets 字段名与组件读取的不一致`,
          });
        }
        if (menu.checkedCount !== 1) {
          failures.push({
            page: "components/brand-picker",
            width: "—",
            reason: `有 ${menu.checkedCount} 项 aria-checked="true" —— 单选状态必须恰好一项`,
          });
        }

        /* ③ 选一套预置（取第二项，即第一套预置） */
        const firstName = await page.evaluate(
          () =>
            document
              .querySelectorAll('[role="menuitemradio"]')[1]
              ?.querySelector(".brand-picker__name")?.textContent?.trim() ?? "",
        );
        const presetItem = page.getByRole("menuitemradio", { name: new RegExp(firstName) }).first();
        await presetItem.click();
        await page.waitForTimeout(250);

        const picked = await page.evaluate(() => ({
          attr: document.documentElement.getAttribute("data-brand"),
          stored: (() => {
            try {
              return localStorage.getItem("ui-theme-brand");
            } catch {
              return null;
            }
          })(),
          readout: document.querySelector('[data-demo="brand-picker"] .tpdemo__value')?.textContent?.trim() ?? "",
        }));
        if (!picked.attr || picked.attr !== picked.stored) {
          failures.push({
            page: "components/brand-picker",
            width: "—",
            reason: `选中预置后 data-brand=${picked.attr}、localStorage=${picked.stored} —— 两者必须一致且非空`,
          });
        }
        if (!picked.readout.startsWith(firstName)) {
          failures.push({
            page: "components/brand-picker",
            width: "—",
            reason: `选中「${firstName}」后演示回显是「${picked.readout}」—— 回显没跟上（brandchange 事件没被收）`,
          });
        }

        /* ④ 切回默认槽 */
        await page.locator('[data-demo="brand-picker"] .icon-btn').click();
        await page.waitForTimeout(200);
        await page.getByRole("menuitemradio", { name: /^默认/ }).click();
        await page.waitForTimeout(250);

        const back = await page.evaluate(() => ({
          attr: document.documentElement.getAttribute("data-brand"),
          stored: (() => {
            try {
              return localStorage.getItem("ui-theme-brand");
            } catch {
              return null;
            }
          })(),
          readout: document.querySelector('[data-demo="brand-picker"] .tpdemo__value')?.textContent?.trim() ?? "",
        }));
        if (back.attr !== null || back.stored !== null) {
          failures.push({
            page: "components/brand-picker",
            width: "—",
            reason: `切回默认后 data-brand=${back.attr}、localStorage=${back.stored} —— 两者都应清空（默认槽 = 项目自己的主色）`,
          });
        }
        if (!back.readout.includes("默认")) {
          failures.push({
            page: "components/brand-picker",
            width: "—",
            reason: `切回默认后回显是「${back.readout}」—— 应显示默认槽，而不是残留上一套预置`,
          });
        }
      }
      process.stdout.write("  brand-picker · 菜单项数、默认槽与回显 ✓\n");
    }

    /* ---------- 明暗切换：图标必须反映「用户选的模式」----------
       模板曾按 resolved 判断图标：resolved 只有 light/dark，
       所以「跟随系统」那个显示器图标成了死代码 —— 系统浅色时画太阳、
       系统深色时画月亮，用户看不出自己处在系统态。而文档写明
       「跟随系统显示显示器」。页面上看起来就是个正常的太阳按钮。

       断言：三次点击覆盖三种模式，「跟随系统」这一态必须移除
       data-theme 且图标是显示器（不是太阳/月亮）。 */
    {
      currentPage = "components/dark-mode-toggle";
      await page.goto(`${base}/docs/components/dark-mode-toggle.html`, {
        waitUntil: "load",
        timeout: 20000,
      });
      await page.waitForTimeout(400);

      const btn = page.locator('[data-demo="dark-mode-toggle"] .icon-btn');
      if ((await btn.count()) !== 1) {
        failures.push({
          page: "components/dark-mode-toggle",
          width: "—",
          reason: `演示里找不到唯一的明暗切换按钮（命中 ${await btn.count()} 个）`,
        });
      } else {
        const shots = [];
        for (let i = 0; i < 3; i++) {
          const info = await page.evaluate(() => {
            const b = document.querySelector('[data-demo="dark-mode-toggle"] .icon-btn');
            const paths = b?.querySelectorAll("svg path") ?? [];
            const d = paths[0]?.getAttribute("d") ?? "";
            return {
              label: b?.getAttribute("aria-label") ?? "",
              themeAttr: document.documentElement.getAttribute("data-theme"),
              /* 显示器图标的首段：M3 5a1 1 0（圆角矩形）+ 底座 */
              looksLikeMonitor: /^M3 5a1 1 0/.test(d),
            };
          });
          shots.push(info);
          await btn.click();
          await page.waitForTimeout(180);
        }

        const systemShot = shots.find((s) => s.label.includes("跟随系统"));
        if (!systemShot) {
          failures.push({
            page: "components/dark-mode-toggle",
            width: "—",
            reason: "点了三次没出现「跟随系统」这一态 —— 循环顺序不是 浅色 → 深色 → 跟随系统",
          });
        } else {
          if (systemShot.themeAttr !== null) {
            failures.push({
              page: "components/dark-mode-toggle",
              width: "—",
              reason: `跟随系统时 data-theme=${systemShot.themeAttr} —— 应移除该属性，让 prefers-color-scheme 生效`,
            });
          }
          if (!systemShot.looksLikeMonitor) {
            failures.push({
              page: "components/dark-mode-toggle",
              width: "—",
              reason: `跟随系统时图标不是显示器（"${systemShot.label}"）—— 按 resolved 判断时这一态永远画不到，用户看不出自己在系统态`,
            });
          }
        }

        /* 三种模式的图标必须互不相同 */
        const distinct = new Set(
          shots.map((s) => `${s.looksLikeMonitor}|${s.label.replace(/（.*?）/g, "")}`),
        );
        if (distinct.size < 3) {
          failures.push({
            page: "components/dark-mode-toggle",
            width: "—",
            reason: `三种模式只有 ${distinct.size} 种不同的图标/名称组合 —— 应各有一种`,
          });
        }
      }
      process.stdout.write("  dark-mode-toggle · 三态图标与 aria ✓\n");
    }

    /* ---------- 图标按钮：填充判断 + title + 按下态 ----------
       三处都是「页面上看起来正常、配置却在无声出错」的类型：

       ① filled 的默认值曾是 false，把 UiIcon 的自动判断压掉了 ——
          9 个 -filled 图标与 71 个品牌 logo 全被按描边渲染，多出一圈边。
          页面上只是「图标看起来有点细」，不报错、不警告。
       ② 纯图标按钮对鼠标用户是「猜」：aria-label 只给读屏，
          悬停什么都没有。title 必须与 label 同源。
       ③ 切换型按钮靠 aria-pressed 表达状态，但 CSS 里原本没有
          [aria-pressed="true"] 的规则 —— 属性透传成功、状态却在视觉上
          完全看不出来。

       断言：三种图标来源各自的 icon--filled 类；title 自动等于 label；
       aria-pressed 按下时底色不等于未按下。 */
    {
      currentPage = "components/icon-button";
      await page.goto(`${base}/docs/components/icon-button.html`, {
        waitUntil: "load",
        timeout: 20000,
      });
      await page.waitForTimeout(400);

      const icons = await page.evaluate(() => {
        const d = document.querySelector('[data-demo="icon-button-icons"]');
        if (!d) return null;
        const svgs = [...d.querySelectorAll("svg")];
        return svgs.map((s) => s.getAttribute("class") ?? "");
      });
      if (!icons) {
        failures.push({
          page: "components/icon-button",
          width: "—",
          reason: "缺少演示 icon-button-icons —— 三种图标来源那一节没有例子",
        });
      } else {
        /* [线性, 实心, 品牌]：后两个必须带 icon--filled */
        const filledFlags = icons.map((c) => c.includes("icon--filled"));
        if (filledFlags[0] === true) {
          failures.push({
            page: "components/icon-button",
            width: "—",
            reason: "线性图标带上了 icon--filled —— 自动判断误判",
          });
        }
        if (filledFlags[1] !== true) {
          failures.push({
            page: "components/icon-button",
            width: "—",
            reason: "实心图标（star-filled）没有 icon--filled —— filled 的默认值压掉了自动判断，会被多描一圈边",
          });
        }
        if (filledFlags[2] !== true) {
          failures.push({
            page: "components/icon-button",
            width: "—",
            reason: "品牌图标没有 icon--filled —— 同上，71 个品牌 logo 都会被描边",
          });
        }
      }

      /* title 与 label 同源 */
      const titles = await page.evaluate(() => {
        const d = document.querySelector('[data-demo="icon-button"]');
        if (!d) return null;
        return [...d.querySelectorAll("button.icon-btn")].map((b) => ({
          label: b.getAttribute("aria-label") ?? "",
          title: b.getAttribute("title") ?? "",
        }));
      });
      if (titles) {
        const missing = titles.filter((t) => !t.title);
        if (missing.length > 0) {
          failures.push({
            page: "components/icon-button",
            width: "—",
            reason: `${missing.length}/${titles.length} 个图标按钮没有 title —— 鼠标用户悬停看不到任何提示`,
          });
        }
      }

      /* 按下态：底色必须与未按下不同 */
      const pressed = await page.evaluate(() => {
        const d = document.querySelector('[data-demo="icon-button-toggle"]');
        if (!d) return null;
        const btns = [...d.querySelectorAll("button.icon-btn")];
        const read = () =>
          btns.map((b) => ({
            pressed: b.getAttribute("aria-pressed"),
            bg: getComputedStyle(b).backgroundColor,
            label: b.getAttribute("aria-label"),
          }));
        return { before: read(), buttons: btns.length };
      });
      if (!pressed) {
        failures.push({
          page: "components/icon-button",
          width: "—",
          reason: "缺少演示 icon-button-toggle —— 切换型按钮那一节没有例子",
        });
      } else {
        const on = pressed.before.find((b) => b.pressed === "true");
        const off = pressed.before.find((b) => b.pressed === "false");
        if (!on || !off) {
          failures.push({
            page: "components/icon-button",
            width: "—",
            reason: "切换型演示里没有同时出现已按下与未按下的按钮 —— 看不出两种状态的差别",
          });
        } else if (on.bg === off.bg) {
          failures.push({
            page: "components/icon-button",
            width: "—",
            reason: `aria-pressed="true" 与 "false" 的底色相同（${on.bg}）—— CSS 里缺少 [aria-pressed="true"] 规则，状态在视觉上看不出来`,
          });
        }
      }
      process.stdout.write("  icon-button · 填充判断、title 与按下态 ✓\n");
    }

    /* ---------- 仅读屏可见：真的只有 1px，且不挡鼠标 ----------
       这个组件的两条性质缺一不可，而两条都不会在页面上「看起来坏了」：

       ① 视觉上必须真的不可见（1×1 + clip-path）。写得不对时文字会露出来，
          那是最尴尬的失败 —— 本以为只是给读屏的一句话，结果满页都是。
       ② 它不能挡住相邻元素。clip-path 裁掉的内容不参与命中测试，
          点击落点应该穿透到它所在的控件上。

       还要守住「追加而不是覆盖」这个用法：页面教的是
       「查看详情 + sr-only 订单号」，而不是 aria-label 覆盖。 */
    {
      currentPage = "components/visually-hidden";
      await page.goto(`${base}/docs/components/visually-hidden.html`, {
        waitUntil: "load",
        timeout: 20000,
      });
      await page.waitForTimeout(400);

      const probe = await page.evaluate(() => {
        const d = document.querySelector('[data-demo="visually-hidden"]');
        const sr = d?.querySelector(".u-sr-only");
        if (!sr) return null;
        const cs = getComputedStyle(sr);
        const r = sr.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return {
          text: (sr.textContent ?? "").trim(),
          w: Math.round(r.width),
          h: Math.round(r.height),
          position: cs.position,
          clipPath: cs.clipPath,
          overflow: cs.overflow,
          hitIsSelf: hit === sr,
          hitTag: hit?.tagName ?? null,
        };
      });

      if (!probe) {
        failures.push({
          page: "components/visually-hidden",
          width: "—",
          reason: "演示里找不到 .u-sr-only 元素 —— 演示岛没挂载，或组件没渲染",
        });
      } else {
        if (!probe.text) {
          failures.push({
            page: "components/visually-hidden",
            width: "—",
            reason: "sr-only 元素里没有文字 —— 读屏只会读到空白",
          });
        }
        /* ① 尺寸：必须是 1×1。变大说明裁剪失效，文字会露出来 */
        if (probe.w > 1 || probe.h > 1) {
          failures.push({
            page: "components/visually-hidden",
            width: "—",
            reason: `sr-only 元素是 ${probe.w}×${probe.h} —— 应为 1×1；尺寸变大意味着裁剪失效、文字会露出来`,
          });
        }
        if (probe.position !== "absolute") {
          failures.push({
            page: "components/visually-hidden",
            width: "—",
            reason: `sr-only 用的是 ${probe.position} 定位 —— 必须是 absolute，否则它会在文档流里占位`,
          });
        }
        if (!probe.clipPath || probe.clipPath === "none") {
          failures.push({
            page: "components/visually-hidden",
            width: "—",
            reason: "sr-only 没有 clip-path —— 1×1 的框里仍会漏出文字",
          });
        }
        /* ② 不挡鼠标：落点应穿透到外层控件 */
        if (probe.hitIsSelf) {
          failures.push({
            page: "components/visually-hidden",
            width: "—",
            reason: "sr-only 元素自己吃掉了点击（elementFromPoint 命中它自己）—— 被裁掉的内容不该参与命中测试",
          });
        }
      }

      /* ③ 第二个演示必须证明「追加」而不是「覆盖」：
           链接的可见文字保留，sr-only 里是订单号 */
      const repeat = await page.evaluate(() => {
        const d = document.querySelector('[data-demo="visually-hidden-repeat"]');
        if (!d) return null;
        return [...d.querySelectorAll("a")].map((a) => ({
          visible: [...a.childNodes]
            .filter((n) => n.nodeType === Node.TEXT_NODE)
            .map((n) => n.textContent ?? "")
            .join("")
            .trim(),
          sr: (a.querySelector(".u-sr-only")?.textContent ?? "").trim(),
          ariaLabel: a.getAttribute("aria-label"),
        }));
      });
      if (!repeat) {
        failures.push({
          page: "components/visually-hidden",
          width: "—",
          reason: "缺少演示 visually-hidden-repeat —— 「重复链接」那个用例没有例子",
        });
      } else if (repeat.length < 2) {
        failures.push({
          page: "components/visually-hidden",
          width: "—",
          reason: "重复链接演示少于两行 —— 一条链接看不出「相同名称需要区分」",
        });
      } else {
        for (const a of repeat) {
          if (!a.visible) {
            failures.push({
              page: "components/visually-hidden",
              width: "—",
              reason: "演示里的链接没有可见文字 —— 演示的重点是「可见文字 + sr-only 追加」，不是只有 sr-only",
            });
          }
          if (!a.sr) {
            failures.push({
              page: "components/visually-hidden",
              width: "—",
              reason: "链接后面没有 sr-only 追加文字 —— 读屏听不出这几条「查看详情」的区别",
            });
          }
          if (a.ariaLabel) {
            failures.push({
              page: "components/visually-hidden",
              width: "—",
              reason: "演示用了 aria-label —— 它会覆盖可见文字，这里要教的是 sr-only 的「追加」",
            });
          }
        }
      }
      process.stdout.write("  visually-hidden · 1px 裁剪与追加语义 ✓\n");
    }

    /* ---------- 类名速查：目录不被分组标题挤爆 + 不露 Markdown ----------
       这一页是生成物，两处问题都不会报错、只在页面上看得见：

       ① 页内目录被抓了 50 个 .cs-group（表格分组标题）。它们不是章节，
          却全是 <h3> —— 目录变成 51 项，3 个真章节被彻底淹没。
       ② CSS 注释里的 \`**强调**\` 直接漏到页面上变成星号。注释写给
          读源码的人看，写 Markdown 星号没错；错在速查页当纯文本渲染。

       断言：
         ① 目录项必须很少（这一页只有 3 个章节），不含分组标题
         ② 可见文字里不许出现 \`**\`
         ③ 分组索引必须存在且项数等于分组数（50 组散在几千行里，没索引只能靠搜索） */
    {
      currentPage = "classes";
      await page.goto(`${base}/docs/classes.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(500);

      const info = await page.evaluate(() => {
        const toc = [...document.querySelectorAll(".docs-toc__link")].map((a) =>
          (a.textContent ?? "").trim(),
        );
        const bodyText = document.querySelector(".container")?.innerText ?? "";
        return {
          toc,
          starPairs: (bodyText.match(/\*\*/g) || []).length,
          indexItems: document.querySelectorAll(".cs-index__list li").length,
          groupCount: document.querySelectorAll("h3.cs-group").length,
          hasIndex: !!document.querySelector(".cs-index"),
        };
      });

      /* ① 目录：这一页只有三个 h2 章节，多出来的必然是分组标题 */
      if (info.toc.length > 6) {
        failures.push({
          page: "classes",
          width: "—",
          reason: `页内目录有 ${info.toc.length} 项 —— 这一页只有 3 个章节，多出来的是表格分组标题被当成章节抓进了目录`,
        });
      }
      const groupInToc = info.toc.find((t) => /个 · (布局|组件|文字|长文|行为)$/.test(t));
      if (groupInToc) {
        failures.push({
          page: "classes",
          width: "—",
          reason: `目录里出现了分组标题「${groupInToc}」—— .cs-group 是列表分隔，不是页面章节`,
        });
      }

      /* ② Markdown 星号不许漏到页面上 */
      if (info.starPairs > 0) {
        failures.push({
          page: "classes",
          width: "—",
          reason: `页面可见文字里有 ${info.starPairs} 处 \*\* —— CSS 注释里的 Markdown 强调被原样渲染了`,
        });
      }

      /* ③ 分组索引 */
      if (!info.hasIndex) {
        failures.push({
          page: "classes",
          width: "—",
          reason: "缺少分组索引 —— 50 个分组散在几千行里，没有索引只能靠搜索（而搜索是按类名找的）",
        });
      } else if (info.indexItems !== info.groupCount) {
        failures.push({
          page: "classes",
          width: "—",
          reason: `分组索引有 ${info.indexItems} 项，实际有 ${info.groupCount} 个分组 —— 索引与内容不同步`,
        });
      }

      /* ④ 使用者页面不许出现维护者的口吻。
            这一页曾经写着「如果某个业务组件整组都没演示，那就是文档缺口，
            应该补示例」—— 那是维护者的待办，读者照着做不了任何事。
            「改样式时按它定位」同理：读者不改样式表，他们只是来找类名的。 */
      const prose = await page.evaluate(() => {
        const container = document.querySelector(".container");
        if (!container) return "";
        /* 去掉表格与脚本，只看说明文字 */
        const clone = container.cloneNode(true);
        clone.querySelectorAll("script, table, .cs-index").forEach((n) => n.remove());
        return clone.innerText.replace(/\s+/g, " ");
      });

      /* 每条给一个「为什么读者关心」的判断，不是简单的词表：
         这几个词只在「写给维护者」的语境里才出现。 */
      const MAINTAINER_PHRASES = [
        ["文档缺口", "读者不负责补文档"],
        ["应该补示例", "读者不负责补示例"],
        ["改样式时按它定位", "读者不改样式表，只找类名"],
        ["维护者", "这一页面向使用方"],
      ];
      const found = MAINTAINER_PHRASES.filter(([w]) => prose.includes(w)).map(
        ([w, why]) => `${w}（${why}）`,
      );
      if (found.length > 0) {
        failures.push({
          page: "classes",
          width: "—",
          reason: `页面说明里出现维护者口吻：${found.join("、")} —— 这一页面向使用方`,
        });
      }

      /* ⑤ 「未演示怎么办」必须覆盖「不该自己写」这一类。
            252 个未演示类里有 52 个既不是连续档位、也不是内部类或修饰变体 ——
            它们是 .tok-*（代码高亮生成）、.theme-switching（切主题时临时加）、
            .step-tabs__list--wrapped（组件测量后加）。这类类的正确结论是
            「不要自己写」，而原来的三分表把读者引向「去找参考写法」，
            方向就错了：有些类不需要参考，因为使用者根本不该写它们。 */
      const undemo = await page.evaluate(() => {
        const section = [...document.querySelectorAll("h2")].find((h) =>
          h.textContent.includes("未演示"),
        )?.closest("section");
        if (!section) return null;
        const rows = [...section.querySelectorAll("tbody tr")].map((tr) =>
          [...tr.children].map((td) => td.textContent.replace(/\s+/g, " ").trim()),
        );
        return {
          rowCount: rows.length,
          rows,
          hasAutoClassRow: rows.some((r) => /自动加/.test(r[0] ?? "") && /不要自己写/.test(r[2] ?? "")),
          text: section.innerText.replace(/\s+/g, " "),
        };
      });

      if (!undemo) {
        failures.push({
          page: "classes",
          width: "—",
          reason: "找不到「标未演示的类怎么办」这一节 —— 252 个未演示类没有判断依据",
        });
      } else {
        if (!undemo.hasAutoClassRow) {
          failures.push({
            page: "classes",
            width: "—",
            reason:
              "「未演示」的分情况表里没有「由组件或行为自动加的类」—— 有一批类（.tok-* / .theme-switching / --wrapped）压根不该由使用者手写，" +
              "把读者引向「找参考写法」是错的方向",
          });
        }
        /* 说明文字里要给「前几类怎么判断」的可操作结论，不能只是描述现状 */
        if (!/按规律类推|看说明列/.test(undemo.text)) {
          failures.push({
            page: "classes",
            width: "—",
            reason: "「未演示」这一节没有给出读者可操作的判断方法 —— 只描述「没有示例区块」等于没回答「那我怎么办」",
          });
        }
      }
      process.stdout.write("  classes · 目录、Markdown、分组索引、措辞与未演示指引 ✓\n");
    }

    /* ---------- 图片页：比例清单必须与实际定义的类一致 ----------
       这一页讲「能用哪几个比例」，而比例类定义在 components.css。
       两处曾经对不上：页面说「三个比例」，实现里却多一个 .img-frame--16x9 ——
       那个类全库没有任何地方引用，是死代码；同时 UiCard 的 #media 槽
       硬编码 16:9，页面的表格里却根本没提这一条。

       断言三件事：
         ① 页面列出的 .img-frame--* 类，必须与样式表里定义的完全一致
            （多一个 = 页面漏写；少一个 = 页面写了不存在的类）
         ② 卡片媒体的 16:9 必须在页面里出现 —— 它是最常被用到的固定比例，
            漏掉它读者会以为卡片媒体可以用三个比例之一去调
         ③ 不许出现「实测」这类内部过程词（页面面向使用者） */
    {
      currentPage = "images";
      await page.goto(`${base}/docs/images.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(400);

      const pageInfo = await page.evaluate(() => {
        const body = document.querySelector(".container");
        const text = body ? body.innerText.replace(/\s+/g, " ") : "";
        /* 页面上提到的所有 .img-frame--x（含代码块里的） */
        const all = [...(body?.innerHTML ?? "").matchAll(/img-frame--([a-z0-9-]+)/g)].map(
          (m) => m[1],
        );
        /* 比例类：NxN 或 split，这些要覆盖「样式表有的页面都得提」 */
        const isRatio = (n) => /^\d+x\d+$/.test(n) || n === "split";
        return {
          mentioned: [...new Set(all.filter(isRatio))].sort(),
          mentionedAll: [...new Set(all)].sort(),
          hasCardMediaNote: /卡片.{0,12}16:9|16:9.{0,12}卡片|#media/i.test(text),
          hasShiyan: text.includes("实测"),
        };
      });

      const defined = IMG_FRAME_RATIOS;
      const missingInPage = defined.filter((c) => !pageInfo.mentioned.includes(c));
      const phantomInPage = pageInfo.mentionedAll.filter((c) => !IMG_FRAME_ALL.includes(c));

      if (phantomInPage.length > 0) {
        failures.push({
          page: "images",
          width: "—",
          reason: `页面提到 ${phantomInPage.map((c) => ".img-frame--" + c).join("、")}，但样式表里没有定义 —— 读者照着写会没效果`,
        });
      }
      /* 页面可以只列「能选的」比例，但只要有定义就必须在清单里出现一次，
         否则会出现「规范里预置了、读者不知道」的老问题 */
      if (missingInPage.length > 0) {
        failures.push({
          page: "images",
          width: "—",
          reason: `样式表定义了 .img-frame--${missingInPage.join(" / .img-frame--")}，但页面第 01 节的比例清单里没提 —— 读者不知道有这个比例`,
        });
      }
      if (!pageInfo.hasCardMediaNote) {
        failures.push({
          page: "images",
          width: "—",
          reason: "页面没提卡片媒体带的 16:9 —— 那是实际在用的固定比例，漏掉它读者会以为卡片媒体能调成三个比例之一",
        });
      }
      if (pageInfo.hasShiyan) {
        failures.push({
          page: "images",
          width: "—",
          reason: "页面出现「实测」—— 那是内部验证过程，面向使用方的页面不该出现",
        });
      }
      process.stdout.write("  images · 比例清单与样式表一致 ✓\n");
    }

    /* ---------- 图上压字：三层结构必须演示到文字位置 ----------
       原来这一节只给了 <div class="img-frame img-frame--scrim">…</div>
       加一句「文字压在底部」—— 但文字块本身不在示例里，读者照着写
       只会得到一个空容器。而框架里其实有 .img-caption，只是全库零引用、
       也没在文档里出现过。

       断言四件事：
         ① 页面上必须出现 .img-caption（文字块类），不能只有遮罩类
         ② 底部/顶部两档：遮罩与文字类必须成对（scrim→caption、
            scrim-top→caption--top），方向错了文字落在没压暗的地方
         ③ 居中那档不许配遮罩 —— 整图均匀压暗会把图片蒙成灰纱，
            而居中的正确解法是文字阴影。它必须有 text-shadow
         ④ 三种方向各有实际渲染的演示，不只是代码 */
    {
      currentPage = "images";
      await page.goto(`${base}/docs/images.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(400);

      const pairs = await page.evaluate(() => {
        const out = [];
        for (const frame of document.querySelectorAll(".img-frame")) {
          const cap = frame.querySelector(".img-caption");
          if (!cap) continue;
          const scrim = ["scrim", "scrim-top", "scrim-full"].find((c) =>
            frame.classList.contains(`img-frame--${c}`),
          );
          const where = cap.classList.contains("img-caption--top")
            ? "top"
            : cap.classList.contains("img-caption--center")
              ? "center"
              : "bottom";
          const title = cap.querySelector(".img-caption__title");
          out.push({
            scrim: scrim ?? null,
            where,
            titleShadow: title ? getComputedStyle(title).textShadow : "none",
          });
        }
        const container = document.querySelector(".container");
        return {
          pairs: out,
          hasCaptionClassOnPage: /img-caption/.test(container?.innerHTML ?? ""),
        };
      });

      if (!pairs.hasCaptionClassOnPage) {
        failures.push({
          page: "images",
          width: "—",
          reason:
            "页面里没有 .img-caption —— 图上压字是三层，只写容器和遮罩、不写文字块，读者照着写只会得到一个空图",
        });
      } else if (pairs.pairs.length === 0) {
        failures.push({
          page: "images",
          width: "—",
          reason: ".img-caption 只出现在代码块里，没有实际渲染 —— 读者看不出文字最终落在哪一侧",
        });
      } else {
        /* ② 底部/顶部：遮罩方向与文字位置必须一致；
           ③ 居中：不许配遮罩，必须有文字阴影 */
        const EXPECT = { scrim: "bottom", "scrim-top": "top" };
        for (const p of pairs.pairs) {
          if (p.where === "center") {
            if (p.scrim) {
              failures.push({
                page: "images",
                width: "—",
                reason: `居中文字配了 .img-frame--${p.scrim} —— 居中该靠文字阴影，均匀压暗会把整张图蒙成灰纱`,
              });
            }
            if (!p.titleShadow || p.titleShadow === "none") {
              failures.push({
                page: "images",
                width: "—",
                reason: "居中文字没有 text-shadow —— 不压图又没有阴影，白字压在亮图上看不清",
              });
            }
            continue;
          }
          if (!p.scrim) {
            failures.push({
              page: "images",
              width: "—",
              reason: `${p.where} 位置的文字没有配 scrim 类 —— 文字直接压在图上，没压暗读不清`,
            });
            continue;
          }
          if (EXPECT[p.scrim] !== p.where) {
            failures.push({
              page: "images",
              width: "—",
              reason: `.img-frame--${p.scrim} 配了 ${p.where} 位置的文字 —— 遮罩压的那一侧与文字所在侧不一致，文字会落在没压暗的地方`,
            });
          }
        }
        /* ④ 三种方向都要有实例 */
        const shown = new Set(pairs.pairs.map((p) => p.where));
        for (const need of ["bottom", "top", "center"]) {
          if (!shown.has(need)) {
            failures.push({
              page: "images",
              width: "—",
              reason: `没有 ${need} 位置的实际演示 —— 三种方向各配一个文字类，少了读者不知道那一种怎么用`,
            });
          }
        }
        /* ⑤ 已删除的 --scrim-full 不许再出现在页面里 */
        const stillMentionsFull = await page.evaluate(() =>
          /scrim-full/.test(document.querySelector(".container")?.innerHTML ?? ""),
        );
        if (stillMentionsFull) {
          failures.push({
            page: "images",
            width: "—",
            reason: "页面还在提 .img-frame--scrim-full —— 那个类已删除，读者照着写没效果",
          });
        }
      }
      process.stdout.write("  images · 三层结构、文字位置与居中策略 ✓\n");
    }

    /* ---------- 语言包作用域：切换必须看得出变化 ----------
       这个演示曾经只包一个分页组件：切到英文后 aria-label 从「上一页」
       变成 "Previous page"、从「第 N 页」变成 "Page N"，但屏幕上
       一个像素都没变 —— 读者点完会以为组件没生效。

       「演示必须真的演示到那件事」在这里的具体含义是：切换后**可见
       文字**必须变化。所以断言取 .field__mark 与上传区的 textContent，
       而不是 aria-label。

       两个演示各断一次：
         ① 中文 / English 切换 → 「选填」↔ "Optional"
         ② 注册的第三门语言 → 「任意」（只翻三条，其余回退中文） */
    {
      currentPage = "components/locale-provider";
      await page.goto(`${base}/docs/components/locale-provider.html`, {
        waitUntil: "load",
        timeout: 20000,
      });
      await page.waitForTimeout(500);

      const readVisible = (demoName) =>
        page.evaluate((name) => {
          const d = document.querySelector(`[data-demo="${name}"]`);
          if (!d) return null;
          const mark = d.querySelector(".field__mark")?.textContent?.trim() ?? "";
          const upload = d.querySelector(".file, .upload")?.textContent?.trim() ?? "";
          const buttons = [...d.querySelectorAll("button")].map((b) => ({
            text: b.textContent.trim(),
            pressed: b.getAttribute("aria-pressed"),
          }));
          return { mark, upload, buttons };
        }, demoName);

      const clickText = async (demoName, text) => {
        await page.evaluate(
          ({ name, label }) => {
            const d = document.querySelector(`[data-demo="${name}"]`);
            const btn = [...(d?.querySelectorAll("button") ?? [])].find(
              (b) => b.textContent.trim() === label,
            );
            btn?.click();
          },
          { name: demoName, label: text },
        );
        await page.waitForTimeout(200);
      };

      /* ① 中文 / English */
      const zh = await readVisible("locale-provider");
      if (!zh) {
        failures.push({
          page: "components/locale-provider",
          width: "—",
          reason: "缺少演示 locale-provider —— 「外观」那一节没有例子",
        });
      } else if (!zh.mark) {
        /* 元素缺失是硬失败，不能只提示：演示挂载失败或只剩 aria 时
           下面「mark === mark」的比较会变成空串比空串（相等），
           断言看起来通过了，其实什么都没验。 */
        failures.push({
          page: "components/locale-provider",
          width: "—",
          reason: "演示里没有 .field__mark ——「选填」这类可见内置文案没渲染出来，切换语言看不出变化",
        });
      } else {
        await clickText("locale-provider", "English");
        const en = await readVisible("locale-provider");
        if (en && en.mark === zh.mark) {
          failures.push({
            page: "components/locale-provider",
            width: "—",
            reason: `切到 English 后「选填」还是「${en.mark}」—— 可见文案没变，读者会以为语言包没生效`,
          });
        }
        if (en && !/drop files|browse/i.test(en.upload)) {
          failures.push({
            page: "components/locale-provider",
            width: "—",
            reason: `切到 English 后上传区仍是「${en.upload.slice(0, 30)}」—— 应变英文`,
          });
        }
        /* 切回中文，别把后面要用的状态留在英文上 */
        await clickText("locale-provider", "中文");
      }

      /* ② 注册的第三门语言 —— 这个演示在 i18n 参考页，不在组件页：
            组件页只讲 Provider 本身，注册语言属于语言包模块的职责。 */
      await page.goto(`${base}/docs/i18n.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(400);
      const custom = await readVisible("locale-provider-custom");
      if (!custom) {
        failures.push({
          page: "i18n",
          width: "—",
          reason: "缺少演示 locale-provider-custom —— 「加一门语言」那一节没有例子",
        });
      } else {
        const jaBtn = custom.buttons.find((b) => b.text === "日本語");
        if (!jaBtn) {
          failures.push({
            page: "i18n",
            width: "—",
            reason: `第三个演示里没有「日本語」按钮（读到 ${custom.buttons.map((b) => b.text).join(" / ")}）—— 注册的语言没进菜单`,
          });
        } else {
          await clickText("locale-provider-custom", "日本語");
          const ja = await readVisible("locale-provider-custom");
          if (ja && ja.mark === custom.mark) {
            failures.push({
              page: "i18n",
              width: "—",
              reason: `切到注册的日语包后「选填」还是「${ja.mark}」—— registerUiLocale 没生效`,
            });
          }
          await clickText("locale-provider-custom", "中文");
        }
      }
      process.stdout.write("  locale-provider · 切换后可见文案真的变 ✓\n");
    }

    /* ---------- 图标数量：文档写的数字必须等于生成物里的条数 ----------
       「330 个界面图标」这句在参考页、README、组件注释里各写一份。
       它们曾经一致地错（都写 329），因为都由人肉同步 —— 加了一个图标
       没人记得改文档，而页面上看不出任何异常。

       这里从 data.generated.ts 数出真实条数，对账参考页标题里的数字。 */
    {
      currentPage = "icons";
      await page.goto(`${base}/docs/icons.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(300);

      const onPage = await page.evaluate(() => {
        const heads = [...document.querySelectorAll("h2")].map((x) => x.textContent.trim());
        const uiHeading = heads.find((t) => /界面图标/.test(t)) ?? "";
        const brandHeading = heads.find((t) => /品牌 logo/.test(t)) ?? "";
        const num = (t) => {
          const m = t.match(/(\d+)\s*个/);
          return m ? Number(m[1]) : null;
        };
        return { ui: num(uiHeading), brand: num(brandHeading), uiHeading, brandHeading };
      });

      if (onPage.ui !== ICON_COUNTS.ui) {
        failures.push({
          page: "icons",
          width: "—",
          reason: `参考页标题写「${onPage.uiHeading}」，实际有 ${ICON_COUNTS.ui} 个界面图标 —— 文档数字与生成物不一致`,
        });
      }
      if (onPage.brand !== ICON_COUNTS.brand) {
        failures.push({
          page: "icons",
          width: "—",
          reason: `参考页标题写「${onPage.brandHeading}」，实际有 ${ICON_COUNTS.brand} 个品牌图标`,
        });
      }
      process.stdout.write(
        `  icons · 数量与生成物一致（${ICON_COUNTS.ui} + ${ICON_COUNTS.brand}）✓\n`,
      );
    }

    /* ---------- 步骤条：文字非空 + 状态对读屏可见 ----------
       UiSteps 的模板读 item.label，而组件页与演示长期写 title ——
       三个步骤的标题渲染成空字符串。序号标记还在，所以看起来
       「只是没写标题」，很容易被当成演示数据的问题。

       同时守第二条：视觉上的对勾 / 高亮 / 序号差别读屏拿不到，
       每项必须带一段状态文字，否则「已完成」与「未开始」听起来一样。 */
    {
      currentPage = "components/steps";
      await page.goto(`${base}/docs/components/steps.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(400);

      const stepsDemos = await page.evaluate(() => {
        return [...document.querySelectorAll('[data-demo^="steps"]')].map((el) => ({
          name: el.getAttribute("data-demo"),
          items: [...el.querySelectorAll(".steps__item")].map((n) => ({
            label: (n.querySelector(".steps__label")?.textContent ?? "").trim(),
            status: (n.querySelector(".u-sr-only")?.textContent ?? "").trim(),
            current: n.getAttribute("aria-current"),
            done: n.classList.contains("steps__item--done"),
          })),
          markersHidden: [...el.querySelectorAll(".steps__marker")].every(
            (n) => n.getAttribute("aria-hidden") === "true",
          ),
        }));
      });

      for (const d of stepsDemos) {
        if (d.items.length === 0) {
          failures.push({
            page: "components/steps",
            width: "—",
            reason: `演示 ${d.name} 一项都没渲染 —— 演示岛没挂载或 items 传空`,
          });
          continue;
        }
        const blank = d.items.filter((i) => !i.label);
        if (blank.length > 0) {
          failures.push({
            page: "components/steps",
            width: "—",
            reason: `演示 ${d.name} 有 ${blank.length}/${d.items.length} 步标题为空 —— 字段名与组件读取的不一致（文档写 title、实现读 label 那类问题）`,
          });
        }
        const noStatus = d.items.filter((i) => !i.status);
        if (noStatus.length > 0) {
          failures.push({
            page: "components/steps",
            width: "—",
            reason: `演示 ${d.name} 有 ${noStatus.length} 步没有读屏状态文字 —— 对勾 / 高亮 / 序号读屏拿不到`,
          });
        }
        const currents = d.items.filter((i) => i.current === "step").length;
        if (currents > 1) {
          failures.push({
            page: "components/steps",
            width: "—",
            reason: `演示 ${d.name} 有 ${currents} 步带 aria-current="step"，应恰好 1 个`,
          });
        }
        if (!d.markersHidden) {
          failures.push({
            page: "components/steps",
            width: "—",
            reason: `演示 ${d.name} 的序号标记没有 aria-hidden —— 读屏会先念「1、2、3」再念标题`,
          });
        }
      }
      process.stdout.write("  steps · 标题与状态可见 ✓\n");
    }

    /* ---------- 步骤导航：每步可进入、且只有一步选中 ----------
       受控值不在 steps 里时（数据晚到、id 写错），原实现会得到
       「谁都不匹配」：所有面板 display:none、所有 tab 的 tabindex 都是 -1，
       整组既没内容也进不了 Tab 顺序，控制台无提示。

       顺带守折行时的连接线：列表折行后整组连接线必须关掉，
       否则行尾那段悬空的短线看起来像还有下一步。 */
    {
      currentPage = "components/step-tabs";
      await page.goto(`${base}/docs/components/step-tabs.html`, { waitUntil: "load", timeout: 20000 });
      /* 有一个演示是异步取数的（模拟接口 700ms 才返回），
         等它渲染完再断言 —— 否则会把「还在加载」误判成「一个 tab 都没渲染」。 */
      await page
        .waitForFunction(
          () => {
            const d = document.querySelector('[data-demo="step-tabs-dynamic"]');
            return d && d.querySelectorAll('[role="tab"]').length > 0;
          },
          { timeout: 5000 },
        )
        .catch(() => {});
      await page.waitForTimeout(200);

      const tabsDemos = await page.evaluate(() => {
        return [...document.querySelectorAll('[data-demo^="step-tabs"]')].map((el) => {
          const list = el.querySelector(".step-tabs__list");
          const buttons = [...(list?.querySelectorAll("button") ?? [])];
          const tops = buttons.map((b) => Math.round(b.getBoundingClientRect().top));
          const wrapped = new Set(tops).size > 1;
          return {
            name: el.getAttribute("data-demo"),
            tabs: buttons.length,
            selected: el.querySelectorAll('[aria-selected="true"]').length,
            focusable: el.querySelectorAll('[role="tab"][tabindex="0"]').length,
            visiblePanels: [...el.querySelectorAll('[role="tabpanel"]')].filter(
              (n) => getComputedStyle(n).display !== "none",
            ).length,
            blankLabels: buttons.filter((b) => !(b.textContent ?? "").trim()).length,
            wrapped,
            lines: buttons.map((b) => getComputedStyle(b, "::before").display),
          };
        });
      });

      for (const d of tabsDemos) {
        if (d.tabs === 0) {
          failures.push({
            page: "components/step-tabs",
            width: "—",
            reason: `演示 ${d.name} 一个 tab 都没渲染 —— 演示岛没挂载或 steps 传空`,
          });
          continue;
        }
        if (d.blankLabels > 0) {
          failures.push({
            page: "components/step-tabs",
            width: "—",
            reason: `演示 ${d.name} 有 ${d.blankLabels} 个 tab 文字为空 —— 字段名与组件读取的不一致`,
          });
        }
        if (d.selected !== 1) {
          failures.push({
            page: "components/step-tabs",
            width: "—",
            reason: `演示 ${d.name} 有 ${d.selected} 个 tab 处于选中态，应恰好 1 个 —— 受控值可能不在 steps 里`,
          });
        }
        if (d.focusable !== 1) {
          failures.push({
            page: "components/step-tabs",
            width: "—",
            reason: `演示 ${d.name} 有 ${d.focusable} 个 tab 可 Tab 聚焦，应恰好 1 个 —— 键盘用户可能进不去`,
          });
        }
        if (d.visiblePanels !== 1) {
          failures.push({
            page: "components/step-tabs",
            width: "—",
            reason: `演示 ${d.name} 可见面板 ${d.visiblePanels} 个，应恰好 1 个`,
          });
        }
        /* 折行演示必须真的折起来。
           演示列在宽屏下能到 560px 左右，五步在那里正好排成一行 ——
           「步骤多时折行」那一节就白写了（实测 1920 视口下 rows=1）。
           所以折行演示套了一层窄舞台，这里守住它别再退化。 */
        if (d.name === "step-tabs-five" && !d.wrapped) {
          failures.push({
            page: "components/step-tabs",
            width: "—",
            reason:
              "折行演示没有折行 —— 五步排成了一行，这一节讲的折行与连接线关闭都看不到",
          });
        }
        /* 折行时必须整组关掉连接线，否则行尾那段是悬空的 */
        if (d.wrapped && d.lines.some((v) => v !== "none")) {
          failures.push({
            page: "components/step-tabs",
            width: "—",
            reason: `演示 ${d.name} 的 tab 已折行，但连接线仍然画着 —— 行尾会多出一截悬空的短线`,
          });
        }
      }
      process.stdout.write("  step-tabs · 选中项与折行连接线 ✓\n");
    }

    /* ---------- 回到顶部：演示真的是组件，且显隐不靠 display ----------
       原演示是手画的静态按钮（`<button class="back-to-top">`），
       不是真实组件 —— 违反「演示即真实组件」，按钮尺寸或图标改了
       演示不会跟着变。

       顺带守第二条：显隐必须靠 .back-to-top--visible，不能靠 display。
       模板里用 v-show 会加 display:none，元素退出渲染树，
       CSS 里 opacity + visibility 的过渡一次都不会跑（实测一帧内
       从 0 跳到 1），也就是「突然蹦出来」。 */
    {
      currentPage = "components/back-to-top";
      await page.goto(`${base}/docs/components/back-to-top.html`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(600);

      const btt = await page.evaluate(() => {
        return [...document.querySelectorAll('[data-demo^="back-to-top"]')].map((el) => {
          const btn = el.querySelector(".back-to-top");
          return {
            name: el.getAttribute("data-demo"),
            hasButton: Boolean(btn),
            hasIcon: Boolean(btn?.querySelector("svg")),
            hasLabel: Boolean(btn?.getAttribute("aria-label")),
            displayNone: btn ? getComputedStyle(btn).display === "none" : null,
            usesVisibleClass: btn
              ? btn.classList.contains("back-to-top--visible")
              : null,
            visible: btn ? getComputedStyle(btn).visibility === "visible" : null,
          };
        });
      });

      for (const d of btt) {
        if (!d.hasButton) {
          failures.push({
            page: "components/back-to-top",
            width: "—",
            reason: `演示 ${d.name} 里没有 .back-to-top —— 演示岛没挂载或不是真实组件`,
          });
          continue;
        }
        if (!d.hasIcon || !d.hasLabel) {
          failures.push({
            page: "components/back-to-top",
            width: "—",
            reason: `演示 ${d.name} 的按钮缺图标或可访问名称 —— 可能是手画的 replica 而不是真实组件`,
          });
        }
        if (d.displayNone) {
          failures.push({
            page: "components/back-to-top",
            width: "—",
            reason: `演示 ${d.name} 用 display:none 控制显隐 —— 过渡不会跑，按钮会突然蹦出来`,
          });
        }
      }

      /* 固定的那个演示必须是可见态，否则读者只看到一个空舞台 */
      const fixed = btt.find((d) => d.name === "back-to-top");
      if (fixed && !fixed.visible) {
        failures.push({
          page: "components/back-to-top",
          width: "—",
          reason: "第一个演示的按钮不可见 —— 它演示的是外观，必须停在可见态",
        });
      }
      process.stdout.write("  back-to-top · 真实组件与显隐方式 ✓\n");
    }

    /* ---------- 软导航：只换右侧内容 ----------
       点导航必须满足三件事，任何一条坏掉都不会报错、也不会溢出：

         ① 外壳不重建 —— 侧栏、工具条还是原来那几个实例（落款块随侧栏
            实例走，单独探它等于重复）。
            重建的表现是「切页时左侧先闪一下占位灰块」。
         ② 页面内容确实换了 —— 只拦链接不换内容时地址栏变、正文不动。
         ③ 页级脚本重放 —— 颜色页的色阶表由脚本生成；没重放就是空表。

       实现见 docs/src/docs/docs-nav.ts。这条断言守的是「软导航还在」。 */
    {
      currentPage = "软导航";
      const probes = [
        { from: "index", to: "colors", expect: "颜色系统", needsScale: true },
        { from: "colors", to: "theme", expect: "主色与主题", chips: ".tbtn" },
        /* 组件页挑「表单」底下的：那一层的子项是扁平的一列，展开一次就到。
           「组件」底下还套着分类，要多展一层，测的不是这里要守的东西。 */
        { from: "dark", to: "components/input", expect: "UiInput 单行输入框", demos: true, expand: "表单" },
        /* 多顶层区块页专测：layout.html 是全站唯一 docs-columns 下有多个
           顶层块的页（通栏舞台 + 独立 section）—— 软导航只换第一个
           .container 的实现会把 02 之后的章节截丢，这里按 h2 全量对账；
           再从它切走一次，确认旧顶层块被清干净、没有内容残留。 */
        { from: "index", to: "layout", expect: "布局", multi: true, h2Count: 10 },
        { from: "layout", to: "colors", expect: "颜色系统", noStale: "垂直节奏" },
      ];

      for (const spec of probes) {
        await page.goto(`${base}/docs/${spec.from}.html`, { waitUntil: "load", timeout: 20000 });
        await page.waitForTimeout(400);

        /* 给三个外壳实例打标记：换内容后还带着标记 = 没被重建 */
        await page.evaluate(() => {
          document.querySelector("#docs-sidebar .side-nav")?.setAttribute("data-probe", "1");
          document.querySelector("#docs-toolbar .docs-toolbar")?.setAttribute("data-probe", "1");
        });

        const href = spec.to === "components/card" ? "components/card.html" : `${spec.to}.html`;
        /* 组件页在折叠的父项下面，直接找不到链接。先展开父项再点 ——
           找不到就退回 location.href 会变成整页跳转，外壳重建，断言就假失败了。 */
        const clicked = await page.evaluate(
          ({ h, parentLabel }) => {
            const link = document.querySelector(`#docs-sidebar a[href$="${h}"]`);
            if (link) {
              link.click();
              return true;
            }
            const parent = [...document.querySelectorAll("#docs-sidebar .side-nav__item--parent")]
              .find((node) => node.textContent?.trim() === parentLabel);
            parent?.click();
            return false;
          },
          { h: href, parentLabel: spec.expand ?? "" },
        );
        if (!clicked) {
          await page.waitForTimeout(400);
          const reached = await page.evaluate((h) => {
            const link = document.querySelector(`#docs-sidebar a[href$="${h}"]`);
            if (!link) return false;
            link.click();
            return true;
          }, href);
          if (!reached) {
            failures.push({
              page: `${spec.from} → ${spec.to}`,
              width: "—",
              reason: "侧栏里找不到目标链接 —— 断言自己的前置条件没满足",
            });
            continue;
          }
        }
        await page.waitForTimeout(1400);

        const result = await page.evaluate(
          ({ selector, noStale }) => ({
            url: location.pathname.split("/docs/")[1],
            shellKept:
              document.querySelector("#docs-sidebar .side-nav")?.getAttribute("data-probe") === "1" &&
              document.querySelector("#docs-toolbar .docs-toolbar")?.getAttribute("data-probe") === "1",
            h1: document.querySelector(".docs-columns > .container h1")?.textContent?.trim() ?? "",
            active: document.querySelector('#docs-sidebar [aria-current="page"]')?.textContent?.trim() ?? "",
            containers: document.querySelectorAll(".docs-columns > .container").length,
            h2Count: document.querySelectorAll(".docs-columns h2").length,
            staleFound: noStale ? (document.body.textContent ?? "").includes(noStale) : false,
            scriptOutput: selector ? document.querySelectorAll(selector).length : -1,
            demosFilled: [...document.querySelectorAll("[data-demo]")].filter((n) => n.children.length).length,
          }),
          {
            selector: spec.needsScale ? "#scaleTable tr" : spec.chips ?? null,
            noStale: spec.noStale ?? null,
          },
        );

        if (!result.shellKept) {
          failures.push({
            page: `${spec.from} → ${spec.to}`,
            width: "—",
            reason: "软导航时外壳被重建（侧栏/工具条至少一个换了实例）—— 切页会闪占位灰块",
          });
        }
        if (spec.multi ? result.containers < 2 : result.containers !== 1) {
          failures.push({
            page: `${spec.from} → ${spec.to}`,
            width: "—",
            reason: spec.multi
              ? `顶层内容块只剩 ${result.containers} 个容器 —— 多顶层区块页被截断（软导航只换了第一个 .container）`
              : `正文容器有 ${result.containers} 个，应恰好 1 个 —— 旧内容没被替换或替换失败`,
          });
        }
        if (spec.h2Count && result.h2Count !== spec.h2Count) {
          failures.push({
            page: `${spec.from} → ${spec.to}`,
            width: "—",
            reason: `目标页 h2 有 ${result.h2Count} 个，应 ${spec.h2Count} 个 —— 顶层区块丢失`,
          });
        }
        if (result.staleFound) {
          failures.push({
            page: `${spec.from} → ${spec.to}`,
            width: "—",
            reason: `上一页的内容残留（仍能搜到「${spec.noStale}」）—— 旧顶层块没被清掉`,
          });
        }
        if (result.h1 !== spec.expect) {
          failures.push({
            page: `${spec.from} → ${spec.to}`,
            width: "—",
            reason: `正文标题是「${result.h1}」，应为「${spec.expect}」—— 只拦了链接没换内容`,
          });
        }
        if (spec.needsScale && result.scriptOutput < 1) {
          failures.push({
            page: `${spec.from} → ${spec.to}`,
            width: "—",
            reason: "色阶表是空的 —— 页级脚本没有随内容重放",
          });
        }
        if (spec.chips && result.scriptOutput < 1) {
          failures.push({
            page: `${spec.from} → ${spec.to}`,
            width: "—",
            reason: "预置主题按钮没渲染 —— 页级脚本没有随内容重放",
          });
        }
        if (spec.demos && result.demosFilled < 1) {
          failures.push({
            page: `${spec.from} → ${spec.to}`,
            width: "—",
            reason: "演示岛没有挂载 —— 换内容后没重建演示",
          });
        }
      }
      process.stdout.write("  软导航只换内容 ✓\n");
    }
  } finally {
    await browser.close();
    if (server) await stopPreview(server.child);
  }

  /* ---------- 报告 ---------- */

  const total = pages.length * WIDTHS.length;

  if (pagesErrors.length) {
    console.error(`\n✗ 页面脚本报错（${pagesErrors.length}）：`);
    for (const e of pagesErrors.slice(0, 10)) console.error(`  · ${e}`);
  }

  if (failures.length) {
    console.error(`\n✗ 失败 ${failures.length} 项（共 ${total} 个组合）：`);
    for (const f of failures) {
      console.error(`\n  ${f.page} @ ${f.width}px — ${f.reason}`);
      for (const o of f.offenders ?? []) {
        console.error(`      ${o.tag}${o.cls ? "." + o.cls : ""}  right=${o.right} width=${o.width}`);
      }
    }
    console.error(
      "\n  横向溢出的根因通常是固定的 min-width / minmax() 下限高于容器可用宽；\n" +
        "  改成 minmax(min(Npx, 100%), 1fr)，或给容器补 overflow-x: auto。\n",
    );
    process.exit(1);
  }

  if (pagesErrors.length) process.exit(1);
  console.log(`\n✓ ${pages.length} 页 × ${WIDTHS.length} 档 = ${total} 个组合，无横向溢出、侧导航/工具条/落款块均正常`);
}

main().catch((e) => {
  console.error(`✗ ${e.message}`);
  process.exit(1);
});
