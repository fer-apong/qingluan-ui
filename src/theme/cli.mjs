#!/usr/bin/env node
/* ============================================================
   ui-theme —— 主题生成器 CLI
   ------------------------------------------------------------
   两个子命令：

     npx ui-theme init            在当前项目写配置 + 接线 import
     npx ui-theme build           生成令牌（读配置、写 src/styles）
     npx ui-theme check           只校验，不写文件

   为什么需要这一层：
     裸跑 build-theme.mjs 要自己拼 --config 与 --out 两个绝对路径，
     还要记得在 CSS 入口里 @import 生成结果 —— 漏掉这一步的表现是
     「改了主色没生效」，而且不报错。CLI 把这些约定固化下来。

   ⚠️ 本 CLI 不重新实现任何色彩数学：build / check 都是转调
      build-theme.mjs，保证 CLI 与直接调用产出完全一致。
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const GENERATOR = path.join(__dirname, "build-theme.mjs");

const DEFAULT_CONFIG = "ui.config.json";
const DEFAULT_OUT = path.join("src", "styles");
const CONFIG_TEMPLATE = `{
  "primary": "#41B5C2",
  "note": "项目主色"
}
`;

/* onPrimary 不写进模板：新项目默认走自动判定（更稳妥）。
   要固定「品牌色打底 + 白字」时手动加一行：
     "onPrimary": "light"
   推导会跳过文字色翻转，实心底保持 primary 本身。 */

/** 可能的样式入口，按优先级找第一个存在的 */
const STYLE_ENTRIES = [
  "src/styles/index.css",
  "src/style.css",
  "src/main.css",
  "src/assets/main.css",
  "src/app.css",
];

function log(message) {
  process.stdout.write(`${message}\n`);
}

function fail(message, hint) {
  process.stderr.write(`\n✗ ${message}\n`);
  if (hint) process.stderr.write(`  ${hint}\n`);
  process.stderr.write("\n");
  process.exit(1);
}

function readPkg() {
  const file = path.join(process.cwd(), "package.json");
  if (!fs.existsSync(file)) {
    fail("当前目录没有 package.json", "请在 Vue 3 项目的根目录执行");
  }
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    fail("package.json 不是合法 JSON");
  }
}

function isUiStandardsInstalled(pkg) {
  const all = { ...pkg.dependencies, ...pkg.devDependencies };
  return Boolean(all["ui-standards"]);
}

/* ---------- init ---------- */

function runInit(argv) {
  const pkg = readPkg();
  if (!isUiStandardsInstalled(pkg)) {
    log("⚠ 当前项目还没装 ui-standards。先装再跑生成器：");
    log("    npm i ui-standards");
    log("");
  }

  const configPath = path.join(process.cwd(), DEFAULT_CONFIG);
  if (fs.existsSync(configPath)) {
    log(`· ${DEFAULT_CONFIG} 已存在，保留原内容`);
  } else {
    fs.writeFileSync(configPath, CONFIG_TEMPLATE);
    log(`✓ 写好 ${DEFAULT_CONFIG}（主色 #41B5C2，改成你的品牌色）`);
  }

  const outDir = path.join(process.cwd(), DEFAULT_OUT);
  fs.mkdirSync(outDir, { recursive: true });

  /* 找样式入口并接线 */
  const entry = STYLE_ENTRIES.map((rel) => path.join(process.cwd(), rel)).find((abs) =>
    fs.existsSync(abs),
  );

  if (!entry) {
    log("");
    log("⚠ 没找到样式入口（找过这些）：");
    for (const rel of STYLE_ENTRIES) log(`    ${rel}`);
    log("");
    log("  请在项目里建一个（例如 src/styles/index.css），内容两行：");
    log('    @import "ui-standards/styles";');
    log('    @import "./tokens.generated.css";');
  } else {
    const rel = path.relative(process.cwd(), entry).split(path.sep).join("/");
    const content = fs.readFileSync(entry, "utf8");
    const hasBase = content.includes("ui-standards/styles");
    const hasTokens = content.includes("tokens.generated.css");

    if (hasBase && hasTokens) {
      log(`· ${rel} 已接好，未改动`);
    } else {
      const head = [
        !hasBase ? '@import "ui-standards/styles";' : "",
        !hasTokens ? '@import "./tokens.generated.css";' : "",
      ]
        .filter(Boolean)
        .join("\n");
      /* 接在文件最前面：生成结果必须排在基础样式之后才生效，
         所以基础样式在最前、生成结果紧跟其后。 */
      fs.writeFileSync(entry, `${head}\n${content}`);
      log(`✓ ${rel} 已补上 import（生成的令牌排在基础样式之后）`);
    }
  }

  log("");
  log("下一步：");
  log(`  1. 编辑 ${DEFAULT_CONFIG} 换主色`);
  log("  2. npx ui-theme build");
  log("");

  void argv;
}

/* ---------- build / check ---------- */

function runGenerator(mode) {
  const config = path.join(process.cwd(), DEFAULT_CONFIG);
  if (!fs.existsSync(config)) {
    fail(
      `找不到 ${DEFAULT_CONFIG}`,
      "先跑 npx ui-theme init，或手动指定 --config=<路径>",
    );
  }

  const args = [
    GENERATOR,
    `--config=${DEFAULT_CONFIG}`,
    `--out=${DEFAULT_OUT}`,
  ];
  if (mode === "check") args.push("--check");

  try {
    execFileSync(process.execPath, args, { stdio: "inherit" });
  } catch {
    /* 生成器自己会打印失败原因并以非零码退出，这里不重复报错 */
    process.exit(1);
  }

  if (mode === "build") {
    /* 生成器只写文件；接线由 init 负责。这里只提醒，不擅自改用户文件。 */
    log("");
    log("提示：如果页面颜色没变，检查样式入口里是否有这两行 ——");
    log('  @import "ui-standards/styles";');
    log('  @import "./tokens.generated.css";');
    log("");
  }
}

/* ---------- 入口 ---------- */

const command = process.argv[2] ?? "help";

switch (command) {
  case "init":
    runInit(process.argv.slice(3));
    break;
  case "build":
    runGenerator("build");
    break;
  case "check":
    runGenerator("check");
    break;
  case "help":
  case "--help":
  case "-h":
    log("");
    log("ui-theme —— 主题生成器");
    log("");
    log("  npx ui-theme init     在当前项目写配置并接线样式入口");
    log("  npx ui-theme build    按配置生成令牌到 src/styles/");
    log("  npx ui-theme check    只校验配置与色阶，不写文件");
    log("");
    log("可选：直接调用底层生成器，自定义路径");
    log(`  node ${path.relative(process.cwd(), GENERATOR) || GENERATOR} --config=x.json --out=src/styles`);
    log("");
    break;
  default:
    fail(`未知子命令 "${command}"`, "可用：init / build / check / help");
}

void ROOT;
