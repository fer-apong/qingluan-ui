import { createApp, type App } from "vue";
import DocsLoading from "./DocsLoading.vue";
import { setCurrentFile } from "./shell-state";

/* ============================================================
   文档站软导航
   ------------------------------------------------------------
   点导航只换右侧内容，左侧外壳（品牌、导航、工具条、页脚）保持挂载。
   整页重载会重画一次外壳：侧栏先显示占位灰块、导航要等 Vue 重新
   挂载，切换越频繁越明显。

   换的是「内容」，不是整页：
     · 取目标页 docs-columns 下的**全部顶层内容块** —— 大多数页面只有
       一个 .container，但 layout.html 这类页面有多个顶层区块（通栏
       舞台、独立 section），只换第一个会把后面的章节整个截丢
     · 页级样式（demo/*.css、components-page.css）按需加载 / 卸载
     · 页级脚本按原顺序重放（内联脚本 + 主题运行时）
     · 外壳脚本（主题初始化、侧栏模式）不重放，它们已经生效

   ⚠️ 页级脚本挂在 document / window 上的监听必须用 DocsPage 登记
      （见 docs/page-runtime.js），否则切页后旧闭包会继续响应
      主题切换与窗口缩放，读到的却是已经移除的节点。

   ⚠️ 请求失败时退回整页跳转。软导航是优化，不是新的失败点。
   ============================================================ */

interface PageContentHooks {
  /** 替换内容前：卸载演示岛、页内目录，避免旧实例继续响应 */
  unmount(): void;
  /** 新内容已插入、页级脚本已执行：重建目录、演示岛、复制按钮 */
  mount(): void;
}

interface PagePayload {
  url: URL;
  title: string;
  /** docs-columns 下的全部顶层内容块（不含目录挂载点） */
  blocks: HTMLElement[];
  styles: string[];
  steps: ScriptStep[];
}

type ScriptStep =
  | { kind: "inline"; code: string }
  | { kind: "external"; src: string; probe?: string };

/* 主题运行时是「全站共享、按需加载」的三份脚本：首次进入相关页面时
   加载一次，之后切页复用。probe 是它们挂到 window 上的入口 ——
   首屏直接打开 colors.html 时脚本已经执行过，没有 probe 就会重复执行
   theme-live.js，把事件监听挂两遍。 */
const SHARED_SCRIPTS: Record<string, string> = {
  "color-core.browser.js": "ColorCore",
  "theme-presets.browser.js": "ThemePresets",
  "theme-live.js": "ThemeLive",
};

/* 外壳注入的内联脚本。它们写的是 <html> 上的属性，已经生效过，
   再执行一次不会更对，只会多跑一遍。 */
const SHELL_SCRIPT_MARKERS = [
  "docs:brand-init",
  "ui-theme-mode",
  "ui-color-mode",
  "docs-sidebar-mode",
];

/* 页级样式的标记。Vite 构建后 demo/*.css 会被改写成 /assets/xxx.css，
   按路径判断认不出来，所以以标记为准；路径正则只是 dev 下的兜底。 */
const PAGE_STYLE_RE = /(^|\/)demo\/|components-page\.css/;

const SKELETON_DELAY = 140;

let hooks: PageContentHooks | null = null;
let navToken = 0;
let skeletonTimer = 0;
let skeletonApp: App | null = null;
let skeletonHost: HTMLElement | null = null;

/* 当前**已渲染**的页面，不能读 location —— popstate 触发时地址已经
   变成目标页了。拿 location 判断「是不是同页」会把每一次后退都当成
   「只变了 hash」直接返回，页面停在旧内容上而地址栏已经变了。 */
let renderedPath = location.pathname;
let renderedSearch = location.search;

/* 预取缓存：悬停导航项时提前抓 HTML。开发模式下不缓存 ——
   改完页面立刻点导航必须看到新内容，缓存的旧 HTML 会让你以为
   改动没生效。 */
const DEV = import.meta.env.DEV;
const prefetchCache = new Map<string, Promise<string>>();

function pageFileId(url: URL): string {
  const parts = url.pathname.split("/").filter(Boolean);
  const file = parts[parts.length - 1] || "index.html";
  return parts[parts.length - 2] === "components" ? `components/${file}` : file;
}

function isDocsPage(url: URL): boolean {
  return url.origin === location.origin && /\.html$/i.test(url.pathname);
}

function fetchPage(url: URL): Promise<string> {
  const key = url.pathname;
  if (!DEV) {
    const cached = prefetchCache.get(key);
    if (cached) return cached;
  }
  const request = fetch(url.href, {
    headers: { Accept: "text/html" },
    cache: DEV ? "no-store" : "default",
  }).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  });
  if (!DEV) prefetchCache.set(key, request);
  return request;
}

function prefetch(url: URL): void {
  if (DEV || prefetchCache.has(url.pathname)) return;
  const request = fetchPage(url);
  /* 预取失败不提示：真正点击时还会再试一次并走整页跳转兜底 */
  request.catch(() => prefetchCache.delete(url.pathname));
}

function parsePage(html: string, url: URL): PagePayload {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const columns = doc.querySelector<HTMLElement>(".docs-columns");
  /* 顶层内容块 = docs-columns 的直接子元素，剥掉目录挂载点与骨架宿主。
     不能只取第一个 .container：layout.html 有通栏舞台与独立 section，
     只换一个会把 02 之后的章节全部截丢（软导航进布局页实测只剩 4 KB）。 */
  let blocks: HTMLElement[] = columns
    ? ([...columns.children].filter(
        (el): el is HTMLElement =>
          el.id !== "docs-toc" &&
          el.id !== "docs-footer" &&
          !el.classList.contains("docs-loading-host") &&
          el.tagName !== "SCRIPT",
      ) as HTMLElement[])
    : [];
  if (blocks.length === 0) {
    /* 兜底：外壳没注入的页面至少还有一个裸 .container 可换 */
    const container = doc.querySelector<HTMLElement>(".container");
    if (!container) throw new Error("目标页没有可替换的内容块");
    blocks = [container];
  }

  const styles = [...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')]
    .filter((link) => {
      const href = link.getAttribute("href") ?? "";
      return link.hasAttribute("data-docs-page-style") || PAGE_STYLE_RE.test(href);
    })
    .map((link) => new URL(link.getAttribute("href") ?? "", url).href);

  const steps: ScriptStep[] = [];
  for (const script of doc.querySelectorAll<HTMLScriptElement>("script")) {
    const type = script.getAttribute("type") ?? "";
    const src = script.getAttribute("src");

    if (src) {
      /* module 脚本是入口与 Vite 客户端，页面切换不需要重跑 */
      if (type === "module") continue;
      const abs = new URL(src, url);
      const name = abs.pathname.split("/").pop() ?? "";
      if (name === "theme-boot.js" || name === "page-runtime.js") continue;

      const probe = SHARED_SCRIPTS[name];
      if (probe) {
        steps.push({ kind: "external", src: abs.href, probe });
      } else {
        steps.push({ kind: "external", src: abs.href });
      }
      continue;
    }

    const code = script.textContent ?? "";
    if (!code.trim()) continue;
    /* 字典数据不是代码：application/json 的脚本被重放会按 JS 执行，
       直接报语法错（页面双语字典见 docs/page-i18n.js） */
    if (type === "application/json") continue;
    if (SHELL_SCRIPT_MARKERS.some((marker) => code.includes(marker))) continue;
    steps.push({ kind: "inline", code });
  }

  return { url, title: doc.title, blocks, styles, steps };
}

/* 首屏的页级样式是页面自己带进来的，没有标记时补一个 ——
   后面 syncPageStyles 靠这个属性认「哪些能卸」。 */
function adoptPageStyles(): void {
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')) {
    const href = link.getAttribute("href") ?? "";
    if (PAGE_STYLE_RE.test(href)) link.dataset.docsPageStyle = "";
  }
}

function loadStylesheet(href: string): Promise<void> {
  return new Promise((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.docsPageStyle = "";
    /* 加载失败也放行：样式缺失是视觉问题，不该让整次导航失败 */
    link.addEventListener("load", () => resolve(), { once: true });
    link.addEventListener("error", () => resolve(), { once: true });
    document.head.appendChild(link);
  });
}

async function syncPageStyles(wanted: string[]): Promise<void> {
  const existing = new Map(
    [...document.querySelectorAll<HTMLLinkElement>("link[data-docs-page-style]")].map(
      (link) => [link.href, link],
    ),
  );
  const wantedSet = new Set(wanted);

  await Promise.all(
    wanted.filter((href) => !existing.has(href)).map((href) => loadStylesheet(href)),
  );

  for (const [href, link] of existing) {
    if (!wantedSet.has(href)) link.remove();
  }
}

function ensureExternalScript(src: string, probe?: string): Promise<void> {
  if (probe && (window as unknown as Record<string, unknown>)[probe]) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.dataset.docsPageScript = "";
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => resolve(), { once: true });
    document.head.appendChild(script);
  });
}

async function runScripts(steps: ScriptStep[]): Promise<void> {
  for (const step of steps) {
    if (step.kind === "external") {
      await ensureExternalScript(step.src, step.probe);
    } else {
      const script = document.createElement("script");
      script.dataset.docsPageScript = "";
      /* 重放在 IIFE 里执行：页级脚本的顶层 const / let 不进入全局作用域。
         ⚠️ 不包的话，同一页软导航第二次进入时全局词法重复声明直接抛
            SyntaxError，runScripts 整体中断——后面的演示岛挂载、回填、
            滚动恢复全部被跳过（实测：typography.html 第二次进入）。
            多脚本共享顶层绑定的写法本站没有（各自绑定各自的 DOM）。 */
      script.textContent = `(function(){\n${step.code}\n})();`;
      document.head.appendChild(script);
    }
  }
}

function mountSkeleton(columns: HTMLElement, oldBlocks: HTMLElement[]): void {
  if (skeletonHost) return;
  /* 旧内容直接移除，不留着占位：
     留着会让骨架只占顶部一小段、下面留一大片空白（旧内容已不可见），
     看起来像「页面加载了一半」。高度跳变由骨架自身的篇幅兜住。 */
  for (const el of oldBlocks) el.remove();
  columns.dataset.loading = "true";
  window.scrollTo({ top: 0, behavior: "auto" });

  skeletonHost = document.createElement("div");
  skeletonHost.className = "docs-loading-host";
  columns.insertBefore(skeletonHost, columns.querySelector("#docs-toc"));

  skeletonApp = createApp(DocsLoading);
  skeletonApp.mount(skeletonHost);
}

function clearSkeleton(): void {
  window.clearTimeout(skeletonTimer);
  skeletonTimer = 0;
  if (skeletonApp) {
    skeletonApp.unmount();
    skeletonApp = null;
  }
  skeletonHost?.remove();
  skeletonHost = null;

  const columns = document.querySelector<HTMLElement>(".docs-columns");
  if (columns) delete columns.dataset.loading;
}

/* ---------- 历史记录 ----------
   滚动位置自己存：内容是一次抓取后替换的，浏览器的自动恢复会在
   新内容插入前跑完，落点常常是 0。 */
function snapshotScroll(): void {
  history.replaceState(
    { ...(history.state ?? {}), docsNav: true, scrollY: window.scrollY },
    "",
    location.href,
  );
}

function pushEntry(url: URL): void {
  snapshotScroll();
  history.pushState({ docsNav: true, scrollY: 0 }, "", url.href);
}

function scrollToTarget(url: URL, historyScrollY: number | null): void {
  const hash = url.hash;
  if (hash.length > 1) {
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) {
      target.scrollIntoView();
      return;
    }
  }
  if (historyScrollY !== null) {
    window.scrollTo({ top: historyScrollY, behavior: "auto" });
    return;
  }
  window.scrollTo({ top: 0, behavior: "auto" });
}

export function initDocsNav(pageHooks: PageContentHooks): void {
  hooks = pageHooks;
  adoptPageStyles();

  /* 关闭浏览器自己的滚动恢复，改用上面的 scrollY */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  snapshotScroll();

  /* 前进 / 后退：地址变了，内容跟着换 */
  window.addEventListener("popstate", (event) => {
    const url = new URL(location.href);
    if (!isDocsPage(url)) return;
    const state = event.state as { scrollY?: number } | null;
    void navigate(url, { fromHistory: true, scrollY: state?.scrollY ?? 0 });
  });

  /* 拦截文档站内部的链接：侧栏、正文、页脚品牌位、组件页面包屑
     都走同一条路径 —— 不逐个组件接 navigate 事件。 */
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented) return;
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const anchor = (event.target as Element | null)?.closest?.("a[href]");
    if (!(anchor instanceof HTMLAnchorElement)) return;
    if (anchor.target && anchor.target !== "_self") return;
    if (anchor.hasAttribute("download")) return;

    const href = anchor.getAttribute("href") ?? "";
    if (!href || href.startsWith("#")) return;

    const url = new URL(href, location.href);
    if (!isDocsPage(url)) return;

    event.preventDefault();
    void navigate(url);
  });

  /* 悬停预取：鼠标移到导航项上就开始抓目标页，点击时通常已经在内存里 */
  document.addEventListener(
    "pointerover",
    (event) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = new URL(anchor.getAttribute("href") ?? "", location.href);
      if (!isDocsPage(url)) return;
      prefetch(url);
    },
    { passive: true },
  );
}

async function navigate(
  url: URL,
  options: { fromHistory?: boolean; scrollY?: number } = {},
): Promise<void> {
  const columns = document.querySelector<HTMLElement>(".docs-columns");
  if (!columns || !hooks) {
    location.href = url.href;
    return;
  }

  /* 同页：只有 hash 变化，交给浏览器滚动 */
  if (url.pathname === renderedPath && url.search === renderedSearch) {
    if (url.hash !== location.hash) {
      if (options.fromHistory) {
        scrollToTarget(url, options.scrollY ?? null);
      } else {
        pushEntry(url);
        scrollToTarget(url, null);
      }
    }
    return;
  }

  const token = ++navToken;
  /* 旧顶层内容块：docs-columns 的直接子元素里，除目录与骨架宿主外的全部 */
  const oldBlocks = [...columns.children].filter(
    (el) =>
      el.id !== "docs-toc" &&
      el.id !== "docs-footer" &&
      !el.classList.contains("docs-loading-host"),
  ) as HTMLElement[];

  /* 高亮先走：内容还要等一次抓取，但「我点了哪一项」应该立刻有反馈。
     万一抓取失败退回整页跳转，这次高亮也会随新页面重来，不会留下错的。 */
  setCurrentFile(pageFileId(url));

  /* 骨架屏只在真的等的时候出现：本机开发通常 140ms 内就回来了，
     加一块骨架反而变成闪烁。历史导航不显示 —— 那一下应该是即时的。 */
  if (!options.fromHistory) {
    skeletonTimer = window.setTimeout(() => {
      if (token === navToken) mountSkeleton(columns, oldBlocks);
    }, SKELETON_DELAY);
  }

  let payload: PagePayload;
  try {
    const html = await fetchPage(url);
    if (token !== navToken) return;
    payload = parsePage(html, url);
  } catch {
    /* 抓不到就整页跳转：软导航失败不能让用户停在旧页面 */
    if (token === navToken) {
      clearSkeleton();
      location.href = url.href;
    }
    return;
  }

  try {
    await syncPageStyles(payload.styles);
  } catch {
    /* 样式失败不阻断内容 —— 缺样式也比点了没反应好 */
  }
  if (token !== navToken) return;

  clearSkeleton();
  hooks.unmount();
  window.DocsPage?.cleanup();

  /* 旧内容全部移除（骨架挂过时已在 DOM 外，remove 是无害的空操作），
     新内容按源页顺序整组插入 —— 多顶层区块页才不会只剩第一块。 */
  for (const el of oldBlocks) el.remove();
  const toc = columns.querySelector("#docs-toc");
  for (const block of payload.blocks) columns.insertBefore(block, toc);

  document.title = payload.title;
  renderedPath = url.pathname;
  renderedSearch = url.search;

  if (!options.fromHistory) pushEntry(url);

  await runScripts(payload.steps);
  if (token !== navToken) return;

  hooks.mount();

  /* 页面上所有 data-fill 的色值都来自当前主色，换内容后要重新回填 */
  const themeLive = (window as unknown as { ThemeLive?: { fill(): void } }).ThemeLive;
  themeLive?.fill?.();

  scrollToTarget(url, options.fromHistory ? (options.scrollY ?? 0) : null);

  /* 焦点移到新页面的标题：读屏会播报新页面，Tab 也从正文开始，
     不落在已经消失的「刚才点的那个导航项」上。 */
  const heading = payload.blocks
    .map((block) => block.querySelector<HTMLElement>("h1"))
    .find(Boolean);
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}
