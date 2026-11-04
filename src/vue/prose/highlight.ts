/* ============================================================
   长文代码高亮
   ------------------------------------------------------------
   给 .prose 里的 `pre > code.language-xxx` 上色。零依赖 —— 仓库唯一的
   运行时依赖是 @floating-ui/vue，为代码着色引入 highlight.js 会把它
   带进每个使用方的包。

   支持 html / css / js / ts / shell / json。够覆盖文档、帮助中心、
   后台说明页里出现的代码；不追求完整语法树 —— 这是个「让代码读起来
   有层次」的着色器，不是语言解析器。

   用法：
     highlightProse(document)                 扫描整页
     highlightProse(el)                       扫描某个 .prose
     highlightCode("const a = 1", "js")       拿 HTML 字符串（含转义）

   ⚠️ 已经高亮过的跳过（data-highlighted）、已经有子元素的跳过 ——
      使用方自己接了 highlight.js 时不会被二次包裹。
   ============================================================ */

export type ProseLang = "html" | "css" | "js" | "ts" | "shell" | "json";

interface Rule {
  /** 必须带 y 标志：从 lastIndex 起匹配 */
  re: RegExp;
  cls: "k" | "s" | "c" | "n" | "f" | "v" | "o" | "t";
}

function esc(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function wrap(cls: string, text: string): string {
  return `<span class="tok tok-${cls}">${esc(text)}</span>`;
}

/** 按规则表逐段切分。没有命中规则的字符原样（转义后）输出。 */
function tokenize(code: string, rules: Rule[]): string {
  let out = "";
  let plain = "";
  let i = 0;

  const flush = () => {
    if (plain) {
      out += esc(plain);
      plain = "";
    }
  };

  while (i < code.length) {
    let hit: { len: number; cls: string } | null = null;
    for (const rule of rules) {
      rule.re.lastIndex = i;
      const m = rule.re.exec(code);
      /* lastIndex 已对齐 i，只要非空就是命中 */
      if (m && m[0].length > 0) {
        hit = { len: m[0].length, cls: rule.cls };
        break;
      }
    }
    if (hit) {
      flush();
      out += wrap(hit.cls, code.slice(i, i + hit.len));
      i += hit.len;
    } else {
      plain += code[i];
      i += 1;
    }
  }
  flush();
  return out;
}

const JS_KEYWORDS =
  "const|let|var|function|return|if|else|for|while|do|import|from|export|default|class|extends|new|await|async|try|catch|finally|throw|typeof|instanceof|in|of|switch|case|break|continue|interface|type|enum|implements|public|private|protected|readonly|as|satisfies|void|null|undefined|true|false|this|super|yield|delete";

/* ts 复用 js 的规则表，所以这里用 Partial —— 取值处有兜底 */
const RULES: Partial<Record<ProseLang, Rule[]>> = {
  js: [
    { re: /\/\*[\s\S]*?\*\/|\/\/[^\n]*/y, cls: "c" },
    { re: /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/y, cls: "s" },
    { re: /\b\d+(?:\.\d+)?(?:e[+-]?\d+)?n?\b/iy, cls: "n" },
    { re: new RegExp(`\\b(?:${JS_KEYWORDS})\\b`, "y"), cls: "k" },
    { re: /[A-Za-z_$][\w$]*(?=\s*\()/y, cls: "f" },
    { re: /[=+\-*/%<>!&|?:.,;()[\]{}]+/y, cls: "o" },
  ],
  css: [
    { re: /\/\*[\s\S]*?\*\//y, cls: "c" },
    { re: /@[\w-]+/y, cls: "k" },
    { re: /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y, cls: "s" },
    { re: /--[\w-]+/y, cls: "v" },
    { re: /#[0-9a-fA-F]{3,8}\b/y, cls: "n" },
    { re: /[a-z-]+(?=\s*:)/y, cls: "f" },
    { re: /[a-z-]+(?=\()/iy, cls: "f" },
    { re: /-?\d*\.?\d+(?:px|rem|em|%|vh|vw|svh|dvh|ch|fr|s|ms|deg)?/y, cls: "n" },
    { re: /[{}:;,>+~*]+/y, cls: "o" },
  ],
  html: [
    { re: /<!--[\s\S]*?-->/y, cls: "c" },
    { re: /<!DOCTYPE[^>]*>/iy, cls: "k" },
    { re: /<\/?[A-Za-z][\w:-]*/y, cls: "k" },
    { re: /\/?>/y, cls: "o" },
    { re: /"[^"]*"|'[^']*'/y, cls: "s" },
    { re: /[A-Za-z_:][\w:.-]*(?=\s*=)/y, cls: "t" },
    { re: /=&/y, cls: "o" },
  ],
  shell: [
    { re: /#[^\n]*/y, cls: "c" },
    { re: /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y, cls: "s" },
    { re: /--?[\w-]+/y, cls: "n" },
    {
      re: /\b(?:npm|npx|pnpm|yarn|node|git|cd|ls|cat|rm|mkdir|cp|mv|echo|export|curl)\b/y,
      cls: "k",
    },
    { re: /\||&&|\|\||>|<|\$\(/y, cls: "o" },
    { re: /\b\d+\b/y, cls: "n" },
  ],
  json: [
    { re: /"(?:\\.|[^"\\])*"(?=\s*:)/y, cls: "f" },
    { re: /"(?:\\.|[^"\\])*"/y, cls: "s" },
    { re: /\b(?:true|false|null)\b/y, cls: "k" },
    { re: /-?\b\d+(?:\.\d+)?\b/y, cls: "n" },
    { re: /[{}[\],:]/y, cls: "o" },
  ],
};

const ALIAS: Record<string, ProseLang> = {
  html: "html",
  vue: "html",
  xml: "html",
  css: "css",
  scss: "css",
  js: "js",
  javascript: "js",
  ts: "ts",
  typescript: "ts",
  shell: "shell",
  bash: "shell",
  sh: "shell",
  console: "shell",
  json: "json",
};


/** 把一段代码转成带 tok-* 类名的 HTML 字符串（内部已做 HTML 转义）。 */
export function highlightCode(code: string, lang: string): string {
  const key = ALIAS[lang.toLowerCase()];
  if (!key) return esc(code);
  /* ts 与 js 同一套规则：类型标注在这层不做区分 */
  const rules = key === "ts" ? RULES.js : RULES[key];
  return tokenize(code, rules ?? RULES.js ?? []);
}

/** 语言名是否受支持 —— 调用方可以据此决定要不要标记 language-xxx */
export function isSupportedLang(lang: string): boolean {
  return Boolean(ALIAS[lang.toLowerCase()]);
}

/**
 * 扫描 root 里所有 `pre > code.language-xxx` 并上色。
 * 幂等：已处理过的、以及已经有子元素的（使用方自己接了高亮库）都跳过。
 */
export function highlightProse(root: ParentNode): void {
  const codes = root.querySelectorAll<HTMLElement>("pre > code");
  for (const code of codes) {
    if (code.dataset.highlighted === "1") continue;
    if (code.children.length > 0) continue;

    const m = /(?:^|\s)language-([\w-]+)/.exec(code.className);
    if (!m) continue;

    const lang = m[1]!.toLowerCase();
    if (!isSupportedLang(lang)) continue;

    const source = code.textContent ?? "";
    code.innerHTML = highlightCode(source, lang);
    code.dataset.highlighted = "1";
  }
}
