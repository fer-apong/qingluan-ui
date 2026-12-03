/* ============================================================
   页面内对比度探针 —— check-contrast 与 check-image-contrast 共用
   ------------------------------------------------------------
   ⚠️ 这个函数会被 Playwright 序列化后丢进页面执行，**不能引用模块作用域
      的任何东西**：它里面只能用浏览器 API 与自己的局部变量。

   为什么抽成模块：两条检查判的是同一件事的两半 ——
     · check-contrast        查「文字色 vs CSS 背景色」
     · check-image-contrast  查「文字 vs 图片」的像素对比度
   而「哪些文字压在图上」是同一个判定。各写一份的话，一处放宽了，另一处
   还以为自己在查全量，两个数字就没法互相对账。

   输出里每条记录都带 `probe`：页面元素上有对应的
   `data-contrast-probe="<id>"`。像素脚本靠它回到同一个元素上截图。
   ============================================================ */

export const MEASURE = () => {
  function parseColor(s) {
    if (!s) return null;
    /* 十六进制：CSS 变量（--text-on-primary 等）取出来是 #rrggbb，
       元素的计算样式是 rgb()/rgba()，两种都要认。 */
    const hex = s.trim().match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
    if (hex) {
      const h = hex[1].length === 3 ? hex[1].split("").map((c) => c + c).join("") : hex[1];
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: 1,
      };
    }
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).map(Number);
    if (p.length < 3 || p.some((n) => Number.isNaN(n))) return null;
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  }
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lum = ({ r, g, b }) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => {
    const l1 = lum(a);
    const l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const over = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });

  /* 「这块文字压在图上面吗」。
     两种图都要认：
       · CSS 背景图（background-image）
       · 同层或祖先里的 <img> / <video> / <canvas> —— 图上压字最常见的
         写法就是 <img> 铺满容器、文字绝对定位盖上去，
         此时背景色是透明的，算出来的对比度是「白字压白底」的 1:1，
         完全反映不出真实观感。

     ⚠️ 只认「祖先里有图」还不够：页头插画、卡片缩略图都会让整块区域
        被误判成图片背景，于是真正上错色的文字被跳过。这里要求图片
        与文字在几何上真的重叠。 */
  const overlaps = (a, b) =>
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

  /* img 的可视矩形：沿祖先把 overflow:hidden / clip 的裁剪套上去，
     返回相交部分；完全被裁掉（轮播里非当前张溢出在 frame 外）返回 null。
     DOM 矩形重叠 ≠ 像素可见 —— 被裁掉的图不垫底（假阳性实测踩到：
     轮播代码块被自己的第二张图「垫」了，拉进图上压字误判）。 */
  const visibleRect = (el) => {
    let r = el.getBoundingClientRect();
    let node = el.parentElement;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      if (/(hidden|clip)/.test(cs.overflow + cs.overflowX + cs.overflowY)) {
        const pr = node.getBoundingClientRect();
        const left = Math.max(r.left, pr.left);
        const right = Math.min(r.right, pr.right);
        const top = Math.max(r.top, pr.top);
        const bottom = Math.min(r.bottom, pr.bottom);
        if (right <= left || bottom <= top) return null;
        r = { left, right, top, bottom };
      }
      node = node.parentElement;
    }
    return r;
  };

  const hasImageBehind = (el) => {
    const rect = el.getBoundingClientRect();
    let node = el;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      if (cs.backgroundImage && cs.backgroundImage !== "none") return true;
      /* 同一父级里的图片，以及**兄弟容器里的图片**：
         hero 的典型结构是 <section><div class="img-frame"><img></div>
         <div class="container">文字</div></section> —— 图片不在文字的
         祖先链上，也不在同一个父级里，而是上一层的兄弟。
         所以每往上一层都要扫一遍。

         ⚠️ 三个限定缺一不可，否则会把整页图片都当成「背景」：
            · 图片必须在文字**之前**（DOM 顺序）—— 之后绘制的图不会垫在
              文字下面，那属于遮挡，不是背景
            · 必须与文字矩形重叠
            · 必须真的可见（overflow 裁剪后剩下相交部分）—— 被裁到
              可视区外的溢出图不是背景 */
      const scope = node.parentElement;
      if (scope) {
        for (const img of scope.querySelectorAll("img, video, canvas, picture")) {
          if (node.contains(img)) continue;
          /* el 在 img 之后 ⇒ 图片先绘制 */
          if (!(img.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
          const vis = visibleRect(img);
          if (!vis) continue;
          if (overlaps(rect, vis)) return true;
        }
      }
      node = node.parentElement;
    }
    return false;
  };

  /* 从元素往上叠加背景色，直到不透明；再兜底到 html / body 的底色 */
  function bgOf(el) {
    let node = el;
    let acc = null;
    while (node && node !== document.documentElement) {
      const c = parseColor(getComputedStyle(node).backgroundColor);
      if (c && c.a > 0) {
        acc = acc ? over(acc, c) : c;
        if (acc.a >= 0.999) return acc;
      }
      node = node.parentElement;
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    const html = parseColor(getComputedStyle(document.documentElement).backgroundColor);
    if (html && html.a > 0) base = html;
    const body = parseColor(getComputedStyle(document.body).backgroundColor);
    if (body && body.a > 0) base = over(body, base);
    return acc ? over(acc, base) : base;
  }

  const out = [];
  /* 给每个「自身带文字」的元素打一个稳定 id。
     像素采样脚本靠它回到同一个元素上 —— 它需要先跑一遍本函数拿到
     image-bg 名单，再对那几个元素截图，不能自己重写一套判定
     （两套判定迟早分叉，一处改了另一处不知道）。 */
  let probeSeq = 0;
  for (const el of document.querySelectorAll("body *")) {
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!ownText) continue;
    /* 纯装饰元素不算文字节点：只有图标（<svg>）或只有图片、没有可见字符的
       容器，它的「颜色」是图标描边色，不是文字色。把它算进文字对比度会
       逼着图标也用正文档 —— 图标按 WCAG 1.4.11 是 3:1 的图形，
       两套判据混在一起只会让两边都不对。 */
    if (!(el.textContent || "").trim()) continue;
    const probe = probeSeq++;
    el.setAttribute("data-contrast-probe", String(probe));

    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    if (el.closest("[aria-hidden='true'], .u-sr-only")) continue;
    /* 显式声明的反例：文档页要演示「这个取值读不出来」时，那段文字
       必须真的读不出来 —— 逼它达标等于把反例改成正面例子。
       ⚠️ 只认标记，不维护白名单：白名单会漂（改了演示类名就失效，
          而检查照常通过），而标记写在要豁免的那块标记上，改的人
          一定会看到它，也就知道自己在豁免什么。 */
    const exempt = el.closest("[data-contrast-exempt]")?.getAttribute("data-contrast-exempt") || null;
    if (parseFloat(cs.opacity) === 0) continue;
    /* 禁用态不受 WCAG 1.4.3 约束（官方明确排除 inactive 组件），
       组件用 --text-muted 表达「不可用」是设计意图，不是缺陷。 */
    if (el.closest(":disabled, [aria-disabled='true'], .is-disabled, [class*='--disabled']")) continue;

    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) continue;

    const fgRaw = parseColor(cs.color);
    if (!fgRaw) continue;
    /* 完全透明的文字色：要么是文字被隐藏（如按钮 loading 态用透明字
       撑宽度），要么是渐变文字。取不到实际前景色，跳过并单独统计。 */
    if (fgRaw.a === 0) {
      out.push({ skipped: "transparent", probe, tag: el.tagName.toLowerCase(), text: (el.textContent || "").trim().slice(0, 30) });
      continue;
    }
    /* 背景是图片 / 渐变时算不出对比度，跳过 —— 这类要靠人工看 */
    if (hasImageBehind(el) && parseColor(cs.backgroundColor)?.a !== 1) {
      out.push({ skipped: "image-bg", probe, exempt, tag: el.tagName.toLowerCase(), text: (el.textContent || "").trim().slice(0, 30) });
      continue;
    }

    const bg = bgOf(el);
    const fg = fgRaw.a < 1 ? over(fgRaw, bg) : fgRaw;
    const r = ratio(fg, bg);
    const sizePx = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 600;
    const large = sizePx >= 24 || (sizePx >= 18.66 && bold);

    /* 「设计声明的成对取值」不是缺陷。
       主题体系里有一对变量是设计方指定的组合：--action-primary（实心品牌面）
       与 --text-on-primary（压在它上面的字）。声明 onPrimary:"light" 时，
       这对就是「标准色 + 白字」，白字压亮主色的实测值会低于 3:1 ——
       那是设计决定，不是上错色。

       判据必须是**变量级**的：前景等于 --text-on-primary、背景等于
       --action-primary，两者都按当前文档实际算出来的值比对。这样
       「白字压到了非品牌底」仍然会被抓住，不是给颜色开后门。 */
    const rootStyle = getComputedStyle(document.documentElement);
    const tokenOnPrimary = parseColor(rootStyle.getPropertyValue("--text-on-primary").trim());
    const tokenAction = parseColor(rootStyle.getPropertyValue("--action-primary").trim());
    const sameColor = (a, b, tol = 1.5) =>
      !!a && !!b && Math.abs(a.r - b.r) < tol && Math.abs(a.g - b.g) < tol && Math.abs(a.b - b.b) < tol;

    /* 「声明成对」判据：字色等于 --text-on-primary，且自身或某个祖先的
       背景是 --action-primary（实心按钮 / 选中项 / 角标叠在它上面）。
       两件事都要成立 —— 白字压到非品牌底（例如某处上错色）仍会照常失败。 */
    let onActionSurface = false;
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      const c = parseColor(getComputedStyle(node).backgroundColor);
      if (c && c.a > 0 && sameColor(c, tokenAction)) {
        onActionSurface = true;
        break;
      }
    }
    const declared =
      sameColor(fgRaw, tokenOnPrimary) && onActionSurface ? "brand-solid" : null;

    out.push({
      probe,
      exempt,
      ratio: Math.round(r * 100) / 100,
      need: large ? 3 : 4.5,
      declared,
      tag: el.tagName.toLowerCase(),
      cls: String(el.className?.baseVal ?? el.className ?? "").split(/\s+/).filter(Boolean).slice(0, 3).join("."),
      text: (el.textContent || "").trim().slice(0, 40),
      fg: cs.color,
      bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
      sizePx,
    });
  }
  return out;
};
