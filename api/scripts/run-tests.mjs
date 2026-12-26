// npm test — chạy mọi phần kiểm thử cùng lúc, mỗi phần 1 API + 1 MongoDB tạm riêng nên không ảnh hưởng nhau.
// node scripts/run-tests.mjs dot4 → chỉ chạy 1 phần. Thêm --all để in cả các mục đạt.
import { spawn } from "node:child_process";
import fs from "node:fs";

const all = process.argv.includes("--all");
const asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const suites = asked.length ? asked : ["nen", ...fs.readdirSync(new URL(".", import.meta.url)).flatMap((f) => f.match(/^test-(dot\d+)\.mjs$/)?.[1] ?? []).sort()];
const run = (suite, i) =>
  new Promise((done) => {
    let out = "";
    const p = spawn(process.execPath, ["scripts/test-clb.mjs", suite, String(4111 + i)], { stdio: ["ignore", "pipe", "pipe"] });
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("exit", (code) => {
      const passed = (out.match(/^✔/gm) ?? []).length;
      const failed = (out.match(/^✘/gm) ?? []).length;
      if (all || code) console.log(`\n===== ${suite}\n${all ? out : out.split("\n").filter((l) => !l.startsWith("✔")).join("\n")}`);
      done({ suite, passed, failed, code });
    });
  });
const results = await Promise.all(suites.map(run));
for (const r of results) console.log(`${r.code ? "✘" : "✔"} ${r.suite}: ${r.passed} mục đạt${r.failed ? `, ${r.failed} mục lỗi` : ""}`);
console.log(`Tổng: ${results.reduce((s, r) => s + r.passed, 0)} mục đạt, ${results.reduce((s, r) => s + r.failed, 0)} mục lỗi`);
process.exit(results.some((r) => r.code) ? 1 : 0);
