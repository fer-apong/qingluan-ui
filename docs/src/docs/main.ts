import { createApp, type App, type Component } from "vue";
import DocsFooter from "./DocsFooter.vue";
import DocsSidebar from "./DocsSidebar.vue";
import DocsToolbar from "./DocsToolbar.vue";
import DocsToc from "./DocsToc.vue";
import { UiBackToTop } from "@/vue";
import { FORM_DEMOS } from "./demos";
import { COMPONENT_NAV } from "./component-nav";
import { initDocsNav } from "./docs-nav";

/* ============================================================
   规范站入口
   ------------------------------------------------------------
   两类挂载：

   ① 文档外壳（每页都有）—— 导航、页脚、版本号、深浅色开关。
   ② 演示岛（按页按需）—— 页面里写 <div data-demo="input"></div>，
      这里按名字挂上真实组件。

   为什么要有 ②：文档站上的演示必须由真实组件渲染，否则「演示」
   和旁边那段可复制代码是两份东西，迟早分叉。此前 form.html 的
   标签页演示就出现过「标签切了、内容没变」—— 因为四个标签共用
   同一段手写文字。

   ⚠️ 页面正文仍以静态 HTML 为主：表格、代码块、说明文字不需要
      响应式，整页改 Vue 是纯成本。演示岛只覆盖真正需要交互的部分。

   ⚠️ 两处外壳挂载点都用 display: contents（见 docs/nav.css）：
      保留包裹盒会让它成为 position: sticky 的包含块。

   ⚠️ 外壳只挂一次。切页时换的是 .container 里的内容（见 docs-nav.ts）：
      演示岛与页内目录是「页级」的，每次换内容都要卸载后重建；
      侧栏、工具条、页脚是全站级的，不跟着换。
   ============================================================ */

const DEMO_REGISTRY: Record<string, Component> = FORM_DEMOS;

/** 当前页的演示岛实例。换页前统一卸载 —— 内容节点马上要被替换，
    不卸载的话旧组件里的定时器、Teleport 浮层会留在文档上。 */
let demoApps: App[] = [];

function mountDemoIslands(): void {
  for (const node of document.querySelectorAll<HTMLElement>("[data-demo]")) {
    const name = node.dataset.demo ?? "";
    const demo = DEMO_REGISTRY[name];
    if (!demo) {
      /* 名字写错时不要让页面静默空着一块 —— 明确指出是哪个名字 */
      console.warn(`[docs] 找不到名为 "${name}" 的演示组件`);
      continue;
    }

    const app = createApp(demo);

    /* ⚠️ 必须给每个演示岛一个独立的 idPrefix。
       UiField 等组件用 useId() 生成 label 的 for 与控件的 id；useId 的编号
       是按 app 实例各自计数的，多个 createApp 各自从 0 开始，于是所有演示岛的
       第一个字段都会拿到同一个 id —— 一个 label 的 for 会命中别的演示岛的输入框，
       读屏把多个标签名连在一起播报（实测出现「联系人姓名 产品名 咨询内容 …」）。
       设置 prefix 后每个岛的 id 都带自己名字，跨实例唯一。 */
    app.config.idPrefix = `demo-${name}`;
    app.mount(node);
    demoApps.push(app);

    /* 演示里的 <h1> 降成 <h2>。
       组件页本身就是一页，「页面标题区」这类演示每渲染一个就多一个 h1 ——
       实测 page-head 页有 4 个 h1（页面标题 + 三个演示），既破坏文档大纲，
       也正好违反被演示组件自己写的边界「一页只能有一个」。
       只降 h1：演示里出现的 h2/h3 是示例内容的一部分，留着更真实。

       ⚠️ 降级后必须打 data-demo-h2，并让文档站的标题规则排除它。
          否则 .container > h2 会命中这个「本来是 h1 的」元素，
          把它按文档站的 h2 排版（字号 32、下边距 4），组件定义的字号被盖掉。
          实测就是这样：page-head 演示的标题从 44px 变成 32px。 */
    for (const h1 of node.querySelectorAll("h1")) {
      const h2 = document.createElement("h2");
      for (const attr of h1.attributes) h2.setAttribute(attr.name, attr.value);
      h2.setAttribute("data-demo-h2", "");
      h2.innerHTML = h1.innerHTML;
      h1.replaceWith(h2);
    }
  }
}


/* ============================================================
   代码块复制
   ------------------------------------------------------------
   给每个 <pre> 包一层 .code-block 并插入「复制」按钮。

   为什么在运行时做而不是改 16 页的 HTML：代码块有 100 多处，手写
   按钮既会漏，也会让页面源码里混进大量与内容无关的标记。

   ⚠️ 复制的是 textContent，不是 innerHTML —— 代码块里用 <span class="k">
      标了关键字，复制 HTML 会把标签一起带出去，粘到编辑器里是废的。
   ============================================================ */

const COPY_LABEL = "复制";
const COPIED_LABEL = "已复制";

async function copyText(text: string): Promise<boolean> {
  /* 优先 Clipboard API。localhost 与 https 下可用；
     非安全上下文（局域网 http）会被拒绝。 */
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 落到下面的兜底 */
  }

  /* 兜底：选中临时 textarea + execCommand。
     已废弃但在旧环境与部分内嵌浏览器里仍是唯一可行路径。 */
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function mountCopyButtons(): void {
  for (const pre of document.querySelectorAll<HTMLPreElement>("pre")) {
    /* 跳过已经处理过的（热更新会重复执行） */
    if (pre.parentElement?.classList.contains("code-block")) continue;

    const wrap = document.createElement("div");
    wrap.className = "code-block";
    pre.parentNode?.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "code-copy";
    btn.textContent = COPY_LABEL;
    btn.setAttribute("aria-label", "复制这段代码");

    btn.addEventListener("click", async () => {
      const ok = await copyText(pre.textContent ?? "");
      btn.dataset.copied = ok ? "true" : "false";
      btn.textContent = ok ? COPIED_LABEL : "请手动复制";
      if (!ok) {
        /* 内嵌浏览器或非安全上下文会拒绝写剪贴板。把文本选中，
           用户可以直接 Ctrl+C —— 比只报"失败"有用。 */
        const range = document.createRange();
        range.selectNodeContents(pre);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      window.setTimeout(() => {
        btn.dataset.copied = "false";
        btn.textContent = COPY_LABEL;
      }, 1600);
    });

    wrap.appendChild(btn);
  }
}


/* ============================================================
   三栏布局
   ------------------------------------------------------------
   把 body 直属的 .container 包进 .docs-shell，两侧插入导航。

   为什么在运行时改结构而不是改 16 个页面：页面源码里保持"只有正文"，
   布局统一由这里管 —— 否则 16 份重复的侧栏标记迟早分叉。

   ⚠️ 标题的 id 必须在这里补：右栏目录靠 #anchor 跳转，
      而现有标题大多没有 id。用序号生成稳定 id（h2-1 / h3-2），
      不依赖标题文字 —— 文字改了 id 不会跟着变，旧链接不会失效。
   ============================================================ */

function slugify(text: string, level: string, index: number): string {
  const ascii = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9一-龥]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii ? `${level}-${ascii}` : `${level}-${index}`;
}

function assignHeadingIds(): void {
  const headings = document.querySelectorAll<HTMLElement>(".container h2, .container h3");
  let h2 = 0;
  let h3 = 0;
  for (const el of headings) {
    if (el.id) continue;
    const isH2 = el.tagName === "H2";
    const index = isH2 ? ++h2 : ++h3;
    el.id = slugify(el.textContent ?? "", isH2 ? "h2" : "h3", index);
  }
}


/* ============================================================
   组件总览索引
   ------------------------------------------------------------
   从 component-nav.ts（生成文件）读分类与组件，渲染成分类卡片。
   数据只有一份 —— 不在页面里再抄一遍组件清单。
   ============================================================ */

function mountComponentIndex(): void {
  const host = document.getElementById("comp-index");
  if (!host) return;

  const frag = document.createDocumentFragment();
  for (const group of COMPONENT_NAV) {
    const block = document.createElement("div");
    block.className = "comp-index__group";

    const title = document.createElement("h3");
    title.textContent = group.title;
    block.appendChild(title);

    const list = document.createElement("div");
    list.className = "comp-index__items";
    for (const item of group.items) {
      const link = document.createElement("a");
      link.className = "comp-index__item";
      link.href = `components/${item.slug}.html`;
      link.textContent = item.title;
      list.appendChild(link);
    }
    block.appendChild(list);
    frag.appendChild(block);
  }
  host.appendChild(frag);
}

/* 页内目录实例：内容换了，标题也换了，必须重建 ——
   目录在 onMounted 里一次性读标题并挂 IntersectionObserver。 */
let tocApp: App | null = null;

function mountToc(): void {
  const tocHost = document.getElementById("docs-toc");
  if (!tocHost) return;
  tocApp = createApp(DocsToc);
  tocApp.mount(tocHost);
}

function mountLayout(): void {
  /* 外壳已由 vite.config.ts 的 docs-shell 插件在构建期注入，
     这里只往里挂组件 —— 不再运行时包裹容器。
     运行时包裹会让正文先以全宽渲染一帧，用户看到「主内容全屏 → 缩进」。

     ⚠️ 侧栏不接 currentFile 属性：软导航只换右侧内容，侧栏实例不重建，
        当前页改由 shell-state 的共享 ref 驱动。
     ⚠️ 页内目录不在这里挂 —— 它属于「页级内容」（见 mountPageContent）。
        两处都挂会在首屏把同一个挂载点初始化两次：第二次 mount 会清掉
        第一次渲染的 DOM，第一个实例连同它的 IntersectionObserver 变成
        没人管的孤儿。 */
  const sidebarHost = document.getElementById("docs-sidebar");
  const toolbarHost = document.getElementById("docs-toolbar");
  const tocHost = document.getElementById("docs-toc");

  if (!sidebarHost || !toolbarHost || !tocHost) {
    /* 外壳没注入通常是 transformIndexHtml 没匹配上，明确报出来 */
    console.warn("[docs] 页面缺少外壳挂载点，检查 docs-shell 插件是否生效");
    return;
  }

  createApp(DocsSidebar).mount(sidebarHost);

  /* 工具条：侧栏收起时显示「展开导航」按钮，否则用户没有入口把它叫回来 */
  createApp(DocsToolbar).mount(toolbarHost);
}

/* 回到顶部：Teleport 到 body，所以不需要挂载点容器。
   它自己判断滚动位置，文档站不参与状态管理。 */
function mountBackToTop(): void {
  const host = document.createElement("div");
  document.body.appendChild(host);
  createApp(UiBackToTop).mount(host);
}

/* ============================================================
   页级内容：挂载与卸载
   ------------------------------------------------------------
   首屏与后续软导航走同一组函数，避免「第一次和切页后」两套行为。
   ============================================================ */

function unmountPageContent(): void {
  for (const app of demoApps) app.unmount();
  demoApps = [];
  tocApp?.unmount();
  tocApp = null;
}

function mountPageContent(): void {
  assignHeadingIds();
  mountDemoIslands();
  mountComponentIndex();
  mountCopyButtons();
  mountToc();
}

function mountShell(): void {
  const footer = document.getElementById("docs-footer");
  if (footer) createApp(DocsFooter).mount(footer);

  mountLayout();
  mountPageContent();
  mountBackToTop();

  initDocsNav({ unmount: unmountPageContent, mount: mountPageContent });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mountShell, { once: true });
} else {
  mountShell();
}
