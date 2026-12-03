#!/usr/bin/env node
/* ============================================================
   版本一致性校验
   ─────────────────────────────────────────────────────────
   版本号在仓库里是手写的，分散在十几处：package.json、site.ts、
   README、ARCHITECTURE、安装命令、下载页版本表……改版本时漏一处，
   结果就是「文档说装 v1.4.3，仓库里只有 v1.4.2」这类问题 —
   读者照着敲命令直接失败，而站点本身看起来一切正常。

   这个脚本把「版本号只有一个真相」变成可执行的检查：
     · package.json 的 version 是唯一来源
     · site.ts 的 VERSION 必须与之一致（页面页脚显示它）
     · 所有 `#vX.Y.Z` 安装 tag 必须等于当前版本
     · 文档里「版本 <b>vX.Y.Z</b>」这类当前版本标记必须一致

   ⚠️ CHANGELOG 与下载页的历史版本表故意包含旧版本号，
      不在检查范围内。

   用法：
     node scripts/check-version.mjs
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const current = pkg.version;

const errors = [];
const warnings = [];

function read(rel) {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

/* ---------- 1. site.ts 的 VERSION ---------- */

const siteTs = read("docs/src/docs/site.ts");
if (!siteTs) {
  errors.push("docs/src/docs/site.ts 不存在");
} else {
  const m = siteTs.match(/export const VERSION\s*=\s*"([^"]+)"/);
  if (!m) {
    errors.push("site.ts 里找不到 `export const VERSION`");
  } else {
    const found = m[1].match(/v(\d+\.\d+\.\d+)/)?.[1];
    if (found !== current) {
      errors.push(
        `site.ts 的 VERSION 是 ${found ?? m[1]}，package.json 是 ${current}`,
      );
    }
    if (!/\d{4}-\d{2}-\d{2}/.test(m[1])) {
      warnings.push(`site.ts 的 VERSION 缺少定稿日期：${m[1]}`);
    }
  }
}

/* ---------- 2. 安装命令里的 git tag ---------- */

const TAG_FILES = [
  "README.md",
  "ARCHITECTURE.md",
  "docs/README.md",
  "docs/index.html",
  "starter/package.json",
];

for (const rel of TAG_FILES) {
  const text = read(rel);
  if (!text) continue;
  const re = /#v(\d+\.\d+\.\d+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1] !== current) {
      errors.push(
        `${rel}:${lineOf(text, m.index)} 安装 tag 是 v${m[1]}，当前版本是 ${current}`,
      );
    }
  }
}

/* ---------- 3. 页面上的「当前版本」标记 ---------- */

const MARK_FILES = ["docs/index.html"];
for (const rel of MARK_FILES) {
  const text = read(rel);
  if (!text) continue;
  const re = /当前版本[^0-9]{0,20}v?(\d+\.\d+\.\d+)|版本\s*<b>v(\d+\.\d+\.\d+)<\/b>/g;
  let m;
  while ((m = re.exec(text))) {
    const found = m[1] ?? m[2];
    if (found !== current) {
      errors.push(
        `${rel}:${lineOf(text, m.index)} 标的是 v${found}，当前版本是 ${current}`,
      );
    }
  }
}
/* ---------- 3b. CHANGELOG 的历史条目不能消失 ---------- */

/* 本轮真出过事：一次脚本化的段落重组把 CHANGELOG 从 1031 行截到 212 行，
   1.0.0–1.4.4 共 10 个版本条目整体丢失。事后靠 git 才找回来。

   ⚠️ 不能用「和 HEAD 的条目数比」当判据 —— 这条本身也会被提交，
      一旦损坏版进了版本库，基线就跟着坏了（实际发生过：HEAD 只剩 2 条，
      工作区 13 条，怎么删都「比 HEAD 多」）。

   可靠判据是「唯一真值」：从 git 历史里收集所有出现过的版本号，
   要求当前 CHANGELOG 里每一个都还在。少一个就是丢了一段历史。 */
{
  const changelog = read("CHANGELOG.md");
  if (changelog) {
    const present = new Set(
      [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\]/gm)].map((m) => m[1]),
    );

    /* 从全部提交历史里收集出现过的版本号（去重，忽略拿不到的情况） */
    const seen = new Set();
    try {
      const files = execFileSync("git", ["log", "--format=", "--name-only", "--", "CHANGELOG.md"], {
        cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
      });
      const commits = execFileSync("git", ["log", "--format=%H", "--", "CHANGELOG.md"], {
        cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
      })
        .trim()
        .split("\n")
        .filter(Boolean);

      for (const sha of commits.slice(0, 60)) {
        let prev = "";
        try {
          prev = execFileSync("git", ["show", `${sha}:CHANGELOG.md`], {
            cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
          });
        } catch {
          continue;
        }
        for (const m of prev.matchAll(/^## \[(\d+\.\d+\.\d+)\]/gm)) seen.add(m[1]);
      }
      void files;
    } catch {
      /* git 不可用时不判失败 */
    }

    const missing = [...seen].filter((v) => !present.has(v));
    if (missing.length) {
      errors.push(
        `CHANGELOG.md 缺少这些历史版本条目：${missing.join(", ")} —— 它们曾出现在版本库里`,
      );
    }
  }
}

/* ---------- 4. 发布包版本 ---------- */
/* ---------- 4. 发布包版本 ---------- */

const distVersion = read("dist-package/VERSION");
if (distVersion && distVersion.trim() !== current) {
  warnings.push(
    `dist-package/VERSION 是 ${distVersion.trim()}，与 ${current} 不一致 —— 跑一次 npm run build:package`,
  );
}

/* ---------- 5. AGENTS.md 的状态快照是否过期 ---------- */

/* §6 是「当前状态」快照，靠人覆盖写。人一定会忘 —— 所以这里对两件事：
     ① §6 最后一次**提交**之后，src/ 与 docs/ 有没有新提交（说明状态变了）
     ② §6 说「工作区：干净」但实际是脏的（说明描述与事实相反）

   ⚠️ 基线是自动推导的，不要求人手写 commit hash。
      手写会有一个死结：你把 §6 和代码改动一起提交时，还不知道这次的
      commit hash 是多少，于是永远差一次提交对不上。
      这里用「最近一次改动 §6 这一节的提交」当基线 —— 自指，无需维护。

      用 `git log -L` 按行范围追，而不是「最近一次改动整个 AGENTS.md」：
      否则改 §2 的错别字也会把基线推到现在，真正的过期就被盖掉了。

      若 AGENTS.md 还没进版本库、或 -L 的区间匹配不到（标题被改过），
      退回「最近一次改动该文件」→ 再退回 HEAD。

   只报警告、不失败：写到一半的工作区本来就该是脏的，
   把准确的脏状态写进 §6 之后就不该再报。 */

const AGENTS = "AGENTS.md";

function gitShort(args) {
  /* stderr 收起来：AGENTS.md 还没进版本库时 `git log -L` 会报 fatal，
     那是预期内的分支，不该把 fatal 打到使用者脸上。 */
  return execFileSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
}

function sectionHead(revArgs) {
  /* §6 的行范围：从「## 6.」到「## 7.」。标题文字改了也不要紧，只认序号。 */
  return gitShort([
    "log",
    ...revArgs,
    "-L",
    "/^## 6\\./,/^## 7\\./:" + AGENTS,
    "--format=%h",
    "-n",
    "1",
  ])
    .split("\n")
    .map((l) => l.trim())
    .find((l) => /^[0-9a-f]{7,40}$/.test(l)) ?? "";
}

const agents = read(AGENTS);
if (agents) {
  let baseline = "";
  try {
    baseline = sectionHead([]);
  } catch {
    /* 文件未被跟踪、或区间匹配不到 —— 下面退到文件级 */
  }
  if (!baseline) {
    try {
      baseline = gitShort(["log", "-1", "--format=%h", "--", AGENTS]);
    } catch {
      /* 不在仓库里 */
    }
  }
  if (!baseline) {
    try {
      baseline = gitShort(["rev-parse", "--short", "HEAD"]);
    } catch {
      baseline = "";
    }
  }

  if (baseline) {
    try {
      const since = Number(
        execFileSync("git", ["rev-list", "--count", `${baseline}..HEAD`, "--", "src", "docs"], {
          cwd: ROOT,
          encoding: "utf8",
        }).trim(),
      );
      if (since > 0) {
        warnings.push(
          `AGENTS.md §6 可能过期：自 ${baseline}（上次改动 §6）以来 src/ 与 docs/ 有 ${since} 个提交 —— 覆盖那一节`,
        );
      }
      if (/^-\s*工作区[：:]\s*干净/m.test(agents)) {
        const dirty = execFileSync("git", ["status", "--porcelain"], {
          cwd: ROOT,
          encoding: "utf8",
        })
          .split("\n")
          .filter(Boolean);
        if (dirty.length > 0) {
          warnings.push(
            `AGENTS.md §6 写着「工作区：干净」，实际有 ${dirty.length} 个未提交改动 —— 改成真实状态`,
          );
        }
      }
    } catch {
      /* 单次 git 调用失败不阻塞版本校验 */
    }
  }
}

/* ---------- 5. 版本 tag 必须就在 HEAD 上 ----------
   `git describe --tags` 是「我现在是哪个版本」的唯一可靠答案。它报出
   `vX.Y.Z-1-gabcdef` 时，说明 tag 之后还有提交 —— 使用者 clone 下来
   看到的 HEAD 不是任何一个发布点。

   ⚠️ 这个坑已经踩了五个版本：每次发版都是「提交代码 → 打 tag → 再提交
      一次 AGENTS.md 快照」，于是 tag 永远落后 HEAD 一个提交，所有
      `git describe` 输出都带着 `-1-g`。check 完全没有察觉，因为版本号
      对账只看文件内容、不看 git 引用。
   ⚠️ 这是警告不是错误：tag 已经推出去的不改写（DEVELOPMENT.md §7），
      只能靠下一个版本收口。所以这里不阻断，只把事实说出来。 */
try {
  const described = execFileSync("git", ["describe", "--tags"], {
    cwd: ROOT,
    encoding: "utf8",
  }).trim();
  if (described !== `v${current}`) {
    const after =
      (() => {
        try {
          return Number(
            execFileSync("git", ["rev-list", "--count", `v${current}..HEAD`], {
              cwd: ROOT,
              encoding: "utf8",
            }).trim(),
          );
        } catch {
          return null;
        }
      })();
    if (after !== null && after > 0) {
      warnings.push(
        `v${current} 的 tag 之后还有 ${after} 个提交，\`git describe\` 报的是 ${described} —— ` +
          "发版快照要并入发版提交再打 tag，否则永远差一截（DEVELOPMENT.md §7）",
      );
    }
  }
} catch {
  /* 不在仓库里、或 HEAD 没有任何 tag —— 未发布状态，不判 */
}

/* ---------- 输出 ---------- */

for (const w of warnings) console.warn(`⚠ ${w}`);

if (errors.length) {
  console.error(`\n✗ 版本号不一致（${errors.length} 处）：`);
  for (const e of errors) console.error(`  · ${e}`);
  console.error("\n版本号唯一来源是 package.json，其余位置必须同步。\n");
  process.exit(1);
}

console.log(`✓ 版本号一致（v${current}）`);
