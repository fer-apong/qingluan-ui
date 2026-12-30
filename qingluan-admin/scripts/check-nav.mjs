#!/usr/bin/env node
/**
 * 菜单/权限四方对账：nav.config.ts ↔ router 组件挂接 ↔ Java 白名单 ↔
 * 契约 x-permission。页面清单是唯一真源，这里只对账不生成——任何一侧
 * 漂移都是失败（首跑战果：抓到幻影权限点 page:org）。
 * 跑法：npm run check:nav（web/ 下）或
 *      node --experimental-strip-types scripts/check-nav.mjs（admin 根下）。
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];

/* ---- 1) 页面清单（TS 标注由 node strip-types 剥除，无额外依赖） ---- */
const { NAV_GROUPS, NAV_PAGES } = await import(
  pathToFileURL(join(root, "web", "src", "nav.config.ts")).href
);

const manifestPerms = new Set();
const seenPaths = new Set();
for (const page of NAV_PAGES) {
  if (seenPaths.has(page.path)) problems.push(`清单路径重复：${page.path}`);
  seenPaths.add(page.path);
  if (page.group !== null && !NAV_GROUPS.some((g) => g.id === page.group)) {
    problems.push(`页面 ${page.path} 引用了不存在的分组「${page.group}」`);
  }
  if (page.permission) manifestPerms.add(page.permission);
  for (const action of page.actions ?? []) manifestPerms.add(action.permission);
}
if (new Set(NAV_GROUPS.map((g) => g.id)).size !== NAV_GROUPS.length) {
  problems.push("清单分组 id 有重复");
}
if (new Set(NAV_GROUPS.map((g) => g.order)).size !== NAV_GROUPS.length) {
  problems.push("清单分组 order 有重复（侧栏排序会不稳定）");
}

/* ---- 2) router 组件挂接：每个清单页面都要有组件（缺失运行时才抛，这里提前报） ---- */
const routerSrc = readFileSync(join(root, "web", "src", "router", "index.ts"), "utf8");
for (const path of seenPaths) {
  if (!routerSrc.includes(`"${path}":`)) {
    problems.push(`router 组件映射缺 ${page_label(path)}（启动时会抛错，先在这里报）`);
  }
}
for (const match of routerSrc.matchAll(/"(\/[a-z-]+)":/g)) {
  const key = match[1];
  if (!seenPaths.has(key)) {
    problems.push(`router 组件映射多了 ${key}：清单里没有这个页面（死映射）`);
  }
}

function page_label(path) {
  const page = NAV_PAGES.find((p) => p.path === path);
  return page ? `${path}（${page.title}）` : path;
}

/* ---- 3) Java 权限点白名单 ---- */
const serviceSrc = readFileSync(
  join(root, "server", "src", "main", "java", "com", "qingluan", "admin", "role", "RoleService.java"),
  "utf8",
);
const whitelist = serviceSrc.match(/PERMISSION_WHITELIST = Set\.of\(([^;]+)\)/s);
if (!whitelist) {
  problems.push("RoleService 里找不到 PERMISSION_WHITELIST（移动过位置？改脚本的路径）");
} else {
  const javaPerms = new Set(
    [...whitelist[1].matchAll(/"([A-Za-z:]+)"/g)].map((m) => m[1]),
  );
  for (const perm of manifestPerms) {
    if (!javaPerms.has(perm)) problems.push(`Java 白名单缺 ${perm}（清单有，后端会拒绝合法角色）`);
  }
  for (const perm of javaPerms) {
    if (!manifestPerms.has(perm)) problems.push(`Java 白名单多 ${perm}（清单没有——幻影权限点？）`);
  }
}

/* ---- 4) 契约 x-permission ---- */
/* 路由级权限例外（只拦路由、后端无端点挂它的权限点）：page:org。
   依据：/org/tree 故意「登录即可」——站内信选人组件要给没有 page:org
   的发信人用（§8.4，郑海峰 = 普通员工 + message:send）。给 tree 挂
   x-permission 就是谎报后端行为，所以这里显式豁免契约对账；
   白名单对账（第 3 节）不豁免——page:org 必须在白名单里。 */
const ROUTE_ONLY_PERMS = new Set(["page:org"]);
const contractDir = join(root, "contract", "paths");
const contractPerms = new Set();
for (const file of readdirSync(contractDir)) {
  if (!file.endsWith(".yaml") && !file.endsWith(".yml")) continue;
  const src = readFileSync(join(contractDir, file), "utf8");
  for (const m of src.matchAll(/x-permission:\s*([A-Za-z][A-Za-z:]*[A-Za-z])/g)) {
    contractPerms.add(m[1]);
  }
}
for (const perm of manifestPerms) {
  if (ROUTE_ONLY_PERMS.has(perm)) continue;
  if (!contractPerms.has(perm)) problems.push(`契约缺 x-permission: ${perm}（清单有，契约没写）`);
}
for (const perm of contractPerms) {
  if (!manifestPerms.has(perm)) problems.push(`契约多 x-permission: ${perm}（清单没有，契约漂了）`);
}

/* ---- 汇总 ---- */
if (problems.length > 0) {
  console.error(`check-nav：${problems.length} 处失配`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}
console.log(
  `check-nav：四方一致（${NAV_GROUPS.length} 个分组 / ${NAV_PAGES.length} 个页面 / ${manifestPerms.size} 个权限点）`,
);
