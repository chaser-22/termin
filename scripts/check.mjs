// All checks with short output: one line per step, details only when something fails.
// `npm run check` for lint, types and tests; add `-- --build` before merging.
import { spawnSync } from "node:child_process";

const steps = [
  ["route types", "npx next typegen"], // without this, typecheck fails after `.next` is deleted
  ["lint", "npx eslint"],
  ["typecheck", "npx tsc --noEmit"],
  ["tests", "npx vitest run"],
];
if (process.argv.includes("--build")) steps.push(["build", "npm run build"]);

let failed = false;
for (const [name, command] of steps) {
  const r = spawnSync(command, { shell: true, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });
  const ok = r.status === 0;
  const count = name === "tests" && r.stdout.match(/Tests\s+(.*)/)?.[1];
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${count ? `: ${count}` : ""}`);
  if (!ok) {
    failed = true;
    console.log(`${r.stdout}${r.stderr}`.trim().split("\n").slice(-30).join("\n"));
  }
}
process.exit(failed ? 1 : 0);
