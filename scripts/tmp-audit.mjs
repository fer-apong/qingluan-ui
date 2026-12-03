import fs from "node:fs";
import path from "node:path";

const dir = "docs-dev/components";
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort();

const rows = [];
for (const f of files) {
  const s = fs.readFileSync(path.join(dir, f), "utf8");
  const secs = [...s.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim());
  const demos = (s.match(/<!--\s*demo:/g) || []).length;
  const pres = (s.match(/^```vue/gm) || []).length;
  const presAny = (s.match(/^```/gm) || []).length;
  // 每个 demo 后面第一段非空内容是不是代码块
  const parts = s.split(/<!--\s*demo:[^>]*-->/);
  let paired = 0;
  for (let i = 1; i < parts.length; i++) {
    if (/^\s*\n*```/.test(parts[i])) paired++;
  }
  const six = ["①", "②", "③", "④", "⑤", "⑥"].every((n) => secs.some((x) => x.startsWith(n)));
  rows.push({ f, six, demos, paired, pres, h2: secs.length });
}

const bad = rows.filter((r) => !r.six || r.demos === 0 || r.paired < r.demos || r.pres !== r.demos);
console.log("总页数:", rows.length);
console.log("六段齐全:", rows.filter((r) => r.six).length);
console.log("有演示:", rows.filter((r) => r.demos > 0).length);
console.log("演示与代码全部配对:", rows.filter((r) => r.demos > 0 && r.paired === r.demos).length);
console.log("\n不达标的页（演示数 / 已配对 / vue代码块数）:");
for (const r of bad) console.log(`  ${r.f.padEnd(24)} six=${r.six} demos=${r.demos} paired=${r.paired} vue=${r.pres} h2=${r.h2}`);
