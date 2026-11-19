#!/usr/bin/env node
/* ============================================================
   发布打包
   ─────────────────────────────────────────────────────────
   产出 dist-package/ 目录，内含新项目需要的一切：
     dist-package/
       styles/             Foundation CSS + 生成产物
       icons/              图标 sprite
       fonts/              字体
       vue/                组件源码（TS + Vue）
       types/              .vue 导入补丁
       README.md           接入说明
       MANIFEST.md         文件清单
       VERSION             版本号

   为什么不用 npm pack：
   npm pack 产出的是 .tgz，下载页要提供「解压即用」的目录结构。
   而且要排除 docs/、node_modules/、dist/ 这些无关内容。

   用法：
     node scripts/build-package.mjs
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "dist-package");

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

/* ---------- 工具 ---------- */

function rmrf(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}

function copyDir(from, to, filter) {
  if (!fs.existsSync(from)) return 0;
  fs.mkdirSync(to, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      count += copyDir(src, dst, filter);
    } else {
      if (filter && !filter(entry.name, src)) continue;
      fs.copyFileSync(src, dst);
      count++;
    }
  }
  return count;
}

function size(dir) {
  let total = 0;
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else total += fs.statSync(p).size;
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return total;
}

const kb = (n) => (n / 1024).toFixed(1) + " KB";

/* ---------- 1. 构建前置：确保 tokens 是最新的 ---------- */

console.log("1/5 检查生成产物");
const generated = path.join(ROOT, "src", "styles", "tokens.generated.css");
const config = path.join(ROOT, "src", "styles", "theme.config.json");
if (!fs.existsSync(generated)) {
  console.error("✗ tokens.generated.css 不存在，先跑 node src/theme/build-theme.mjs");
  process.exit(1);
}
if (fs.statSync(config).mtimeMs > fs.statSync(generated).mtimeMs) {
  console.warn("⚠ theme.config.json 比 tokens.generated.css 新 —— 先跑一次生成器");
}

/* 预置主题的变量块同理：它是随包发布的样式，过期了用户拿到的
   预置色与 presets.json 对不上，且不会有任何报错。 */
const presetsSrc = path.join(ROOT, "src", "theme", "presets.json");
const presetsCss = path.join(ROOT, "src", "styles", "theme-presets.generated.css");
if (!fs.existsSync(presetsCss)) {
  console.error("✗ theme-presets.generated.css 不存在，先跑 node scripts/build-theme-presets.mjs");
  process.exit(1);
}
if (fs.statSync(presetsSrc).mtimeMs > fs.statSync(presetsCss).mtimeMs) {
  console.warn("⚠ presets.json 比 theme-presets.generated.css 新 —— 先跑一次 build:theme-presets");
}

/* ---------- 2. 清空输出目录 ---------- */

console.log("2/5 准备输出目录");
rmrf(OUT);
fs.mkdirSync(OUT, { recursive: true });

/* ---------- 3. 复制资产 ---------- */

console.log("3/5 复制资产");

const styleCount = copyDir(
  path.join(ROOT, "src", "styles"),
  path.join(OUT, "styles"),
  (name) => name.endsWith(".css") || name.endsWith(".json"),
);

/* ---------- 重写字体路径 ----------
   ⚠️ 源码里写的是 `../../assets/fonts/...`（相对 `src/styles/` 指向仓库的
      `assets/fonts/`）。zip 包的目录结构是 `styles/` 与 `fonts/` 平级，
      同一个相对路径会指到包外 —— 实测构建产物里一个字体文件都没有，
      中文静默掉到系统字体，而这套库最重要的资产之一就是自托管字体。

   npm 安装不走这条路（`files` 里的 `assets/fonts` 与源码同构，
   `../../assets/fonts/` 正好成立），所以**只改 zip 包里的副本**，
   源码一个字不动。 */
const FONT_PATH_FIXES = [
  ["../../assets/fonts/", "../fonts/"],
  ["../assets/fonts/", "../fonts/"],
];
let rewritten = 0;
for (const file of fs.readdirSync(path.join(OUT, "styles")).filter((n) => n.endsWith(".css"))) {
  const abs = path.join(OUT, "styles", file);
  const before = fs.readFileSync(abs, "utf8");
  let after = before;
  for (const [from, to] of FONT_PATH_FIXES) after = after.split(from).join(to);
  if (after !== before) {
    fs.writeFileSync(abs, after);
    rewritten += (before.match(/url\(/g) ?? []).length;
  }
}
if (rewritten) console.log(`   字体路径已重写：${rewritten} 处（zip 包布局与源码不同）`);

const iconCount = copyDir(path.join(ROOT, "src", "icons"), path.join(OUT, "icons"));

const fontCount = copyDir(path.join(ROOT, "assets", "fonts"), path.join(OUT, "fonts"));

const vueCount = copyDir(
  path.join(ROOT, "src", "vue"),
  path.join(OUT, "vue"),
  (name) => !name.endsWith(".spec.ts"),
);

const typeCount = copyDir(path.join(ROOT, "src", "types"), path.join(OUT, "types"));

/* 主题生成器与色彩数学随包发布 —— 使用方项目要调用它换主色。
   不带 src/theme 的话，README 里「改主色」那段就没有可执行的东西。 */
const themeCount = copyDir(path.join(ROOT, "src", "theme"), path.join(OUT, "theme"));

/* ---------- 4. 写说明文件 ---------- */

console.log("4/5 写说明文件");

fs.writeFileSync(path.join(OUT, "VERSION"), `${pkg.version}\n`);

fs.writeFileSync(
  path.join(OUT, "README.md"),
  `# 通用 UI 规范 · ${pkg.version}

解压后即可使用的设计系统资产。**不联网，不依赖运行时 API。**

样式是纯 CSS，直接引即可；组件是 Vue 3 源码，需要 TypeScript + Vue 3.5+ 与构建工具。

## 快速接入

### 1. 引样式

\`\`\`html
<link rel="stylesheet" href="./styles/index.css">
\`\`\`

或者用打包工具：

\`\`\`js
import './styles/index.css'
\`\`\`

**页面引用顺序不可调换**：\`index.css\` 内部已按
base → fonts → fonts-latin → tokens → layout → components → utilities
的固定顺序 @import。

### 2. 换主色

这个包不含仓库的生成器 CLI。改主色的完整做法（含 \`ui-theme init\` / \`build\`、
把配置与产物放进你自己项目）见规范站首页「开始使用」。若只想在本包内改：

改 \`styles/theme.config.json\` 的 \`primary\`，然后跑
\`node theme/build-theme.mjs --config=styles/theme.config.json --out=styles\`。

生成器会重算整套色阶并做 22 项校验（10 浅色 + 12 深色）。**不要手工编辑 \`tokens.generated.css\`。**

### 2b. 预置主题切换

\`styles/theme-presets.generated.css\` 里预置了若干套主色（清单见
\`theme/presets.json\`，当前数量以它为准），每套是一个
\`[data-brand="<id>"]\` 的变量块。用 \`<UiBrandPicker />\` 或自己给 \`<html>\`
写 \`data-brand\` 即可切换，全站生效：

\`\`\`vue
<UiBrandPicker />
\`\`\`

**防首屏闪色**：调 \`brandInitScript(ids)\`（从组件的主题模块导入）拿到一段
脚本，内联进 \`index.html\` 的 \`<head>\`，和深浅色的 \`THEME_INIT_SCRIPT\`
并列。\`ids\` 就是 \`theme/presets.json\` 里的各套 id；
要改成自己的几套，改它之后用仓库脚本 \`build-theme-presets.mjs\` 重新生成
\`theme-presets.generated.css\`（本包不含该脚本，生成的变量块可以整段复制过来）。

没有选择任何预置时页面上没有 \`data-brand\`，用的就是
\`theme.config.json\` 的默认主色 —— 你换了自己的品牌色不会被选择器覆盖。

### 3. 用组件（Vue 3）

\`\`\`js
import { UiModal, UiToast, useToast } from './vue'
\`\`\`

组件是 \`.ts\` / \`.vue\` 源码，需要 **TypeScript + Vue 3.5+**，另需两个运行时依赖：

\`\`\`bash
npm i vue @floating-ui/vue
\`\`\`

\`@floating-ui/vue\` 是浮层定位（下拉、气泡、文字提示）用的 —— **本包不带
它**，漏装时构建会在 \`UiTooltip.vue\` 处报「failed to resolve import」。

**TypeScript 项目还要让 TS 认识 \`.vue\` 导入**：把 \`types/vue-shim.d.ts\`
复制进你的项目源码目录（或加进 \`tsconfig\` 的 \`include\`）。它只是个补丁，
**不是组件类型声明** —— 组件的类型随源码（\`.vue\` 里的 \`defineProps\`）由
你的工具链自行推导。

### 4. 用图标

图标数据已内置进组件，\`<UiIcon name="search" />\` 直接可用 —— **不需要设路径，
也不需要复制 \`icons/\`**。名字清单见 \`icons/manifest.json\`
（\`icons.ui\` / \`icons.brand\`），内置名在编辑器里有类型提示。

缺图标时在自己的项目里补，不需要改这个包。从仓库的图标选择器
（10,025 个可搜）导出 \`my-icons.ts\`，放到项目源码里，在入口调用一次：

\`\`\`ts
import { registerMyIcons } from './icons/my-icons'
registerMyIcons()   // 界面图标 + 品牌图标一起注册
\`\`\`

之后 \`<UiIcon name="rocket" />\` 即可用。**没有类名** —— 图标是 SVG，
名字就是唯一标识。手动加一个：\`registerIcons({ 'my-icon': '<path d="…"/>' })\`。
必须在应用入口同步注册，不能等接口返回或路由切换后。

## 目录

| 目录 | 内容 | 体积 |
|---|---|---|
| \`styles/\` | Foundation CSS + 令牌 | ${kb(size(path.join(OUT, "styles")))} |
| \`icons/\` | 两套图标 sprite（组件已内置数据，通常无需复制） | ${kb(size(path.join(OUT, "icons")))} |
| \`fonts/\` | 思源黑体 101 分包 + Geist | ${kb(size(path.join(OUT, "fonts")))} |
| \`vue/\` | 组件与 composable 源码 | ${kb(size(path.join(OUT, "vue")))} |
| \`types/\` | \`.vue\` 导入补丁（不是组件类型声明） | ${kb(size(path.join(OUT, "types")))} |
| \`theme/\` | 主题生成器与色彩数学 | ${kb(size(path.join(OUT, "theme")))} |

准确的文件数与组件数见同目录 \`MANIFEST.md\` —— 它由打包脚本算出，不会与内容脱节。

## 只想要拉丁字体

\`styles/latin.css\` 与 \`index.css\` 相同，但不含中文字体（省 4.6 MB）。
纯英文站或内部后台可以用它。面向公众的中文站不要用 —— 会掉到系统字体。

## 授权

- 字体：思源黑体 / Geist，均为 SIL OFL
- 图标：Tabler（MIT）、Simple Icons（CC0）
- 保留 \`icons/tabler.svg\` 顶部的版权注释
`,
);

fs.writeFileSync(
  path.join(OUT, "MANIFEST.md"),
  `# 文件清单

生成时间：${new Date().toISOString()}
版本：${pkg.version}

## 统计

| 类别 | 文件数 | 体积 |
|---|---|---|
| styles | ${styleCount} | ${kb(size(path.join(OUT, "styles")))} |
| icons | ${iconCount} | ${kb(size(path.join(OUT, "icons")))} |
| fonts | ${fontCount} | ${kb(size(path.join(OUT, "fonts")))} |
| vue | ${vueCount} | ${kb(size(path.join(OUT, "vue")))} |
| types | ${typeCount} | ${kb(size(path.join(OUT, "types")))} |
| theme | ${themeCount} | ${kb(size(path.join(OUT, "theme")))} |
| **合计** | **${styleCount + iconCount + fontCount + vueCount + typeCount + themeCount}** | **${kb(size(OUT))}** |

## styles

${fs
  .readdirSync(path.join(OUT, "styles"))
  .sort()
  .map((f) => `- \`${f}\``)
  .join("\n")}

## 图标

- \`tabler.svg\`：Tabler Icons，MIT，需保留版权注释
- \`brands.svg\`：Simple Icons，CC0
- \`manifest.json\`：完整图标名清单与分类

## 字体

- \`noto-sans-sc/\`：思源黑体 101 个 unicode-range 分包，按需下载
- \`latin/Geist-Variable.woff2\`：英文可变字体，单文件 68 KB
- \`latin/Geist-Italic-Variable.woff2\`：英文真斜体，73 KB，页面出现斜体时才下载
`,
);

/* ---------- 5. 报告 ---------- */

/* ---------- 5. 压缩成 zip（下载页直接链接它） ---------- */

console.log("5/6 压缩");
const zipPath = path.join(ROOT, "dist-package.zip");
if (fs.existsSync(zipPath)) fs.rmSync(zipPath);

/* ⚠️ 压缩时要**带上外层目录**，且目录名要是使用者看得懂的
   `ui-standards-<版本>`。早先压的是目录内容（`-Path "$OUT\*"`），
   解压后 210 个文件直接倒进使用者当前目录 —— 与已有文件混在一起，
   要清理都分不清哪些是包里的。
   所以先复制出一份带名字的目录，再压这个目录本身。

   ⚠️ 用 copyDir 而不是 fs.cpSync：实测 cpSync 在「中文路径 + 两百多个
   文件」下会让 node **静默退出**（不抛异常、不打印，进程直接结束），
   这正是本轮第一次改完没生效的原因。copyDir 是脚本里已有的实现。 */
const zipRootName = `ui-standards-${pkg.version}`;
const zipStage = path.join(ROOT, ".zip-stage");
rmrf(zipStage);
fs.mkdirSync(path.join(zipStage, zipRootName), { recursive: true });
const stagedCount = copyDir(OUT, path.join(zipStage, zipRootName));
if (stagedCount === 0) throw new Error("暂存目录为空 —— 压缩会产出空包");
const staged = path.join(zipStage, zipRootName);

try {
  const { execFileSync } = await import("node:child_process");
  if (process.platform === "win32") {
    /* PowerShell 的 Compress-Archive 在所有 Windows 上都可用，不依赖外部 zip 工具。
       压**目录本身**（不带 `\*`）才会在压缩包里带一层外层目录。 */
    execFileSync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        `Compress-Archive -Path '${staged}' -DestinationPath '${zipPath}' -CompressionLevel Optimal -Force`,
      ],
      { stdio: "pipe" },
    );
  } else {
    execFileSync("zip", ["-qr", zipPath, zipRootName], { cwd: zipStage, stdio: "pipe" });
  }
  console.log(`  dist-package.zip  ${kb(fs.statSync(zipPath).size)}  （解压得到 ${zipRootName}/）`);
} catch (e) {
  console.warn("  ⚠ 压缩失败：" + String(e).slice(0, 120));
  console.warn("    目录已生成，可手动压缩 dist-package/");
} finally {
  fs.rmSync(zipStage, { recursive: true, force: true });
}

/* ---------- 6. 报告 ---------- */

console.log("6/6 完成");
const totalSize = size(OUT);
console.log(`  输出：dist-package/`);
console.log(`  styles  ${String(styleCount).padStart(3)} 个  ${kb(size(path.join(OUT, "styles")))}`);
console.log(`  icons   ${String(iconCount).padStart(3)} 个  ${kb(size(path.join(OUT, "icons")))}`);
console.log(`  fonts   ${String(fontCount).padStart(3)} 个  ${kb(size(path.join(OUT, "fonts")))}`);
console.log(`  vue     ${String(vueCount).padStart(3)} 个  ${kb(size(path.join(OUT, "vue")))}`);
console.log(`  合计    ${String(styleCount + iconCount + fontCount + vueCount + typeCount).padStart(3)} 个  ${kb(totalSize)}`);
