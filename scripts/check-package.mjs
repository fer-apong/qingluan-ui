#!/usr/bin/env node
/* ============================================================
   zip 包（dist-package）自洽性检查
   ------------------------------------------------------------
   为什么要有：`dist-package/` 是「解压即用」的那份，但它的目录结构与
   仓库不同 —— `styles/` 与 `fonts/` 平级，而源码里字体路径相对
   `src/styles/` 写的是 `../../assets/fonts/`。同一个路径在包里指到包外。

   实测后果：用 zip 包构建，产物里**一个字体文件都没有**，CSS 里全是
   `url(../../assets/fonts/…)` 这种无效路径，中文静默掉到系统字体 ——
   而这套库最重要的资产之一就是自托管字体。整条链路（check /
   typecheck / 单测 / 文档站构建）都不会发现，因为它们都跑在仓库布局上。

   查四件事：
     ① 包里每个 CSS 的 `url(...)` 都能在包内解析到真实文件
     ② `styles/` 与 `fonts/` 都在（缺任一个说明打包步骤断了）
     ③ 包的入口文件与版本号齐全
     ④ README 里提到的、包内不存在的运行时依赖必须写进 README

   用法：
     npm run build:package          先产出 dist-package/
     node scripts/check-package.mjs
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "dist-package");
const LIST_ONLY = process.argv.includes("--list");

const errors = [];
const notes = [];

/* ⚠️ dist-package/ 不进版本库（它是构建产物）。没有它时**跳过而不是失败** ——
   否则 clone 下来第一次 npm run check 就红，而原因是「还没打包」。
   要检查 zip 包的发布流程里，先跑 build:package 再跑它。 */
if (!fs.existsSync(OUT)) {
  if (LIST_ONLY) {
    console.log("dist-package/ 不存在 —— 跳过（先跑 npm run build:package）");
    process.exit(0);
  }
  console.log("· zip 包自洽性：dist-package/ 不存在，跳过（先跑 npm run build:package）");
  process.exit(0);
}

/* ---------- ① CSS 里的 url() 必须能在包内解析 ---------- */

let urlCount = 0;
let missing = 0;
for (const file of fs.readdirSync(path.join(OUT, "styles")).filter((n) => n.endsWith(".css"))) {
  const abs = path.join(OUT, "styles", file);
  const css = fs.readFileSync(abs, "utf8");
  for (const m of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
    const ref = m[2].trim();
    if (/^(https?:|data:|#)/.test(ref)) continue;
    urlCount++;
    /* 去掉 ?query / #hash 再查 */
    const clean = ref.split("?")[0].split("#")[0];
    const target = clean.startsWith("/")
      ? path.join(OUT, clean)
      : path.resolve(path.dirname(abs), clean);
    /* ⚠️ 必须同时判「是否跳出包目录」。只判 existsSync 会漏 —— 检查跑在
       仓库里，`../../assets/fonts/x.woff2` 从 dist-package/styles/ 解析
       正好落到仓库的 assets/fonts/，文件当然存在，于是断链被放过。
       实测这个假绿：把路径还原成 `../../assets/fonts/` 后检查仍报 ✓。
       使用者解压到任意目录时，那个路径指向的是他自己的上级目录。 */
    const inside = !path.relative(OUT, target).startsWith("..");
    if (!inside) {
      missing++;
      errors.push(
        `${file}: url(${ref}) 跳出了包目录 —— 解压到任意位置都会失效（中文掉到系统字体）`,
      );
      continue;
    }
    if (!fs.existsSync(target)) {
      missing++;
      if (missing <= 5) {
        errors.push(`${file}: url(${ref}) 在包内找不到 —— 解压后中文会掉到系统字体`);
      }
    }
  }
}

/* ---------- ② 关键目录 ---------- */

for (const dir of ["styles", "fonts", "vue", "icons", "theme"]) {
  if (!fs.existsSync(path.join(OUT, dir))) {
    errors.push(`包内缺少 ${dir}/ —— 打包步骤断了`);
  }
}

/* ---------- ③ 入口与版本 ---------- */

for (const file of ["README.md", "VERSION", "MANIFEST.md"]) {
  if (!fs.existsSync(path.join(OUT, file))) errors.push(`包内缺少 ${file}`);
}

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
if (fs.existsSync(path.join(OUT, "VERSION"))) {
  const v = fs.readFileSync(path.join(OUT, "VERSION"), "utf8").trim();
  if (v !== pkg.version) errors.push(`VERSION 是 ${v}，package.json 是 ${pkg.version}`);
}

/* ---------- ④ 漏装的运行时依赖必须写明 ---------- */

/* 组件源码里 import 了哪些非相对、非 vue 的包 —— 那些包内不带，
   使用者必须自己装，README 必须提到。 */
const runtimeDeps = new Set();
const walkVue = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkVue(p);
    else if (/\.(vue|ts)$/.test(e.name)) {
      /* ⚠️ 先去注释：源码注释里写着 `import … from "ui-standards"` 这类示例，
         直接扫会把包自己的名字当成外部依赖。 */
      const src = fs
        .readFileSync(p, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      for (const m of src.matchAll(/from\s+["']([^"']+)["']/g)) {
        const id = m[1];
        if (id.startsWith(".") || id.startsWith("/")) continue;
        if (id === "vue" || id.startsWith("vue/")) continue;
        /* 包自己的名字（示例/自引用）不算外部依赖 */
        if (id === "ui-standards" || id.startsWith("ui-standards/")) continue;
        runtimeDeps.add(id.split("/").slice(0, id.startsWith("@") ? 2 : 1).join("/"));
      }
    }
  }
};
walkVue(path.join(OUT, "vue"));

const readme = fs.readFileSync(path.join(OUT, "README.md"), "utf8");
for (const dep of runtimeDeps) {
  if (!readme.includes(dep)) {
    errors.push(`README 没提运行时依赖 ${dep} —— 使用者会撞上「failed to resolve import」`);
  }
}

/* ---------- ⑤ zip 必须是单一顶层目录 ---------- */

/* ⚠️ 压目录内容（`-Path "$OUT\*"`）时，解压会把 210 个文件直接倒进
   使用者当前目录 —— 与已有文件混在一起，要清理都分不清哪些是包里的。
   判据：所有条目都以同一个顶层目录名开头，且该名字带版本。 */
const zipPath = path.join(ROOT, "dist-package.zip");
if (fs.existsSync(zipPath)) {
  const { execFileSync } = await import("node:child_process");
  let list = "";
  try {
    list = execFileSync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        `Add-Type -A System.IO.Compression.FileSystem; ` +
          `$z=[IO.Compression.ZipFile]::OpenRead('${zipPath.replace(/'/g, "''")}'); ` +
          `$z.Entries | ForEach-Object { $_.FullName }; $z.Dispose()`,
      ],
      { encoding: "utf8", stdio: "pipe" },
    );
  } catch {
    list = "";
  }
  if (!list.trim()) {
    notes.push("  · zip 顶层结构：读不到（PowerShell 不可用，跳过）");
  } else {
    const tops = new Set(
      list
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => s.split(/[\\/]/)[0]),
    );
    if (tops.size !== 1) {
      errors.push(
        `zip 里有 ${tops.size} 个顶层项（${[...tops].slice(0, 4).join("、")}…）—— ` +
          `解压会把文件倒进使用者当前目录，应只有一个按版本命名的目录`,
      );
    } else {
      const only = [...tops][0];
      if (!/^ui-standards-\d+\.\d+\.\d+$/.test(only)) {
        errors.push(`zip 顶层目录叫 "${only}"，应形如 ui-standards-${pkg.version}`);
      } else {
        notes.push(`  · zip 顶层：${only}/（解压不污染当前目录）`);
      }
    }
  }
} else {
  notes.push("  · zip 顶层结构：dist-package.zip 不存在，跳过");
}

/* ---------- 输出 ---------- */

if (LIST_ONLY) {
  console.log(`CSS 引用 ${urlCount} 处，运行时依赖：${[...runtimeDeps].join(", ") || "无"}`);
  process.exit(0);
}

if (errors.length) {
  console.error(`✗ zip 包自洽性检查未通过（${errors.length} 项）：`);
  for (const e of errors) console.error(`  · ${e}`);
  process.exit(1);
}

notes.push(`  · CSS 引用 ${urlCount} 处，全部在包内可解析`);
notes.push(`  · 运行时依赖：${[...runtimeDeps].join(", ") || "无（除 vue）"}`);
console.log(`✓ zip 包自洽（${pkg.version}）`);
for (const n of notes) console.log(n);
