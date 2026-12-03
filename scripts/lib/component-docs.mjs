/* ============================================================
   组件文档的解析层 —— 供检查脚本与生成脚本共用
   ------------------------------------------------------------
   为什么单独抽出来：`check-components.mjs`（判定达标）与
   `gen-dev-inventory.mjs`（生成清单）读的是同一批事实 ——
   组件导出名、文档文件名、六段是否齐全。

   各写一份的后果不是「代码重复」这么轻：两份正则一旦漂开，
   检查说「达标」而清单说「缺段」，两个脚本互相矛盾，人就都不信了。
   这个仓库对「第二份真相」零容忍 —— 两份正则一旦漂开，人就都不信了。

   ⚠️ 本模块只读，不写文件。写文件的判断留给调用方。
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const INDEX_FILE = path.join(ROOT, "src", "vue", "index.ts");
export const DOCS_DIR = path.join(ROOT, "docs-dev", "components");

/** 六段契约。顺序即文档里的顺序，也是清单里的列顺序。 */
export const SECTIONS = [
  { key: "外观", re: /^##\s*①\s*外观/m },
  { key: "基础用法", re: /^##\s*②\s*基础用法/m },
  { key: "属性", re: /^##\s*③\s*属性/m },
  { key: "事件与插槽", re: /^##\s*④\s*事件与插槽/m },
  { key: "边界", re: /^##\s*⑤\s*边界/m },
  { key: "交互与键盘", re: /^##\s*⑥\s*交互与键盘/m },
];

/**
 * 从 src/vue/index.ts 读全部 Ui* 组件导出。
 * 只认 `export { default as UiXxx } from "./components/Yyy.vue"` 这一种写法 ——
 * 那是 index.ts 的唯一写法，放宽匹配反而会漏掉排版变化。
 */
export function readComponentNames() {
  const src = fs.readFileSync(INDEX_FILE, "utf8");
  const names = [];
  const re = /export\s+\{\s*default\s+as\s+(Ui[A-Za-z0-9]+)\s*\}\s+from\s+"\.\/components\/([^"]+)\.vue"/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    names.push({ name: m[1], file: `${m[2]}.vue` });
  }
  return names;
}

/**
 * 组件名 → 文档文件名。
 *   UiField → field.md；UiCheckboxGroup → checkbox-group.md；UiTabs → tabs.md
 */
export function docNameFor(componentName) {
  const bare = componentName.replace(/^Ui/, "");
  return (
    bare
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
      .toLowerCase() + ".md"
  );
}

/** 「边界」段正文（去掉注释与空白）。段不存在时返回 null。 */
export function boundaryBody(text) {
  const m = /^##\s*⑤\s*边界\s*$([\s\S]*?)(?=^##\s|\Z)/m.exec(text);
  if (!m) return null;
  return m[1].replace(/<!--[\s\S]*?-->/g, "").trim();
}

/** 「基础用法」段正文。段不存在时返回 null。 */
export function basicBody(text) {
  const m = /^##\s*②\s*基础用法\s*$([\s\S]*?)(?=^##\s)/m.exec(text);
  return m ? m[1] : null;
}

/** 该页是否含演示岛标记（`<!-- demo: xxx -->`）。 */
export function hasDemo(text) {
  return /<!--\s*demo:/.test(text);
}

/**
 * 单个组件页的缺陷列表。空数组 = 达标。
 * 阈值 10 字符与 check-components 原来的口径一致：低于它是「凑字数」。
 */
export function pageProblems(text) {
  const problems = [];
  for (const { key, re } of SECTIONS) {
    if (!re.test(text)) problems.push(`缺「${key}」段`);
  }

  const boundary = boundaryBody(text);
  if (boundary !== null && boundary.length < 10) problems.push("「边界」段为空");

  const basic = basicBody(text);
  if (basic !== null && !/```/.test(basic)) problems.push("「基础用法」没有可复制的代码块");

  return problems;
}

/**
 * 与父组件共用一页的组件。
 * ------------------------------------------------------------
 * 有些导出组件是父组件的「部件」（UiCollapseItem 之于 UiCollapse）。
 * 单独建页只是把同一件事说两遍 —— 使用者查折叠面板时，属性表里本就
 * 该同时看到容器与每一项的属性。
 *
 * 登记在这里的组件不单独建页，但**父页必须存在且六段齐全** ——
 * 这不是豁免检查，是把检查换到父页上。父页不存在会直接报错。
 */
const MERGED_INTO = {
  UiCollapseItem: "collapse",
  UiCarouselItem: "carousel",
  UiTableCheck: "table",
};

/**
 * 全量对账结果。
 * 返回 { rows, missing, orphans } —— rows 含每个导出组件的文档状态。
 */
export function collectInventory() {
  const components = readComponentNames();
  const rows = [];
  const missing = [];

  for (const { name } of components) {
    /* 合并在父页里的组件：检查父页，而不是自己的页 */
    const parentSlug = MERGED_INTO[name];
    if (parentSlug) {
      const parentFile = `${parentSlug}.md`;
      const parentAbs = path.join(DOCS_DIR, parentFile);
      if (!fs.existsSync(parentAbs)) {
        const problems = [`登记为合并到 ${parentFile}，但那一页不存在`];
        rows.push({ name, file: parentFile, exists: false, problems, demo: false, merged: true });
        missing.push({ name, file: parentFile, problems });
        continue;
      }
      const problems = pageProblems(fs.readFileSync(parentAbs, "utf8"));
      rows.push({ name, file: parentFile, exists: true, problems, demo: true, merged: true });
      if (problems.length) missing.push({ name, file: parentFile, problems });
      continue;
    }

    const file = docNameFor(name);
    const abs = path.join(DOCS_DIR, file);
    if (!fs.existsSync(abs)) {
      rows.push({ name, file, exists: false, problems: ["缺少文档页"], demo: false });
      missing.push({ name, file, problems: ["缺少文档页"] });
      continue;
    }
    const text = fs.readFileSync(abs, "utf8");
    const problems = pageProblems(text);
    rows.push({ name, file, exists: true, problems, demo: hasDemo(text) });
    if (problems.length) missing.push({ name, file, problems });
  }

  /* 反向：有页面但没有导出组件。
     合并在父页里的组件不产生独立页，它的默认文件名不该被当成期望页 ——
     否则删掉 collapse-item.md 会被报成「没有对应导出组件」。 */
  const orphans = [];
  if (fs.existsSync(DOCS_DIR)) {
    const expected = new Set(components.map((c) => docNameFor(c.name)));
    for (const name of Object.keys(MERGED_INTO)) {
      expected.delete(docNameFor(name));
    }
    for (const file of fs.readdirSync(DOCS_DIR)) {
      if (!file.endsWith(".md") || file === "README.md") continue;
      if (!expected.has(file)) orphans.push(file);
    }
  }

  return { rows, missing, orphans, total: components.length };
}

/**
 * 分类表：从生成产物 component-nav.ts 读，不在这里重新定义一遍。
 * 读不到时返回 null，调用方退化成不分组。
 */
export function readCategories() {
  const navFile = path.join(ROOT, "docs", "src", "docs", "component-nav.ts");
  if (!fs.existsSync(navFile)) return null;
  const src = fs.readFileSync(navFile, "utf8");

  /* 生成器写出的是「赋值号 + 纯 JSON 数组」。先定位 `=` 再取 `[` ——
     直接从 `COMPONENT_NAV` 往后找第一个 `[` 会命中类型注解里的
     `ComponentNavGroup[]`，切出一段非 JSON，静默退化成不分组的单表。 */
  const decl = src.indexOf("COMPONENT_NAV");
  const eq = src.indexOf("=", decl);
  if (eq === -1) return null;
  const open = src.indexOf("[", eq);
  const close = src.lastIndexOf("]");
  if (open === -1 || close === -1) return null;
  try {
    return JSON.parse(src.slice(open, close + 1));
  } catch {
    return null;
  }
}
