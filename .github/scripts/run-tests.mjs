#!/usr/bin/env node
/* Runs the app tests that affected.mjs chose, for .github/workflows/checks.yml:

     node .github/scripts/run-tests.mjs a.test.mjs b.test.js …

   Node runs test files side by side, but the tests in one file one after another. PanPhy3D's kernel
   tests are one long file, so they run in parts at the same time (KERNEL_PART), beside the rest.
   What each run prints is shown when it ends, so that they do not mix. */
import { spawn } from "node:child_process";

const SPLIT = "tools/panphy3d/tests/kernel.test.mjs";
const PARTS = 4;

const tests = process.argv.slice(2);
const rest = tests.filter((file) => file !== SPLIT);
const runs = rest.length ? [{ name: "Tests", files: rest, env: {} }] : [];
if (tests.includes(SPLIT)) {
  for (let part = 1; part <= PARTS; part++) runs.push({ name: `Kernel tests, part ${part} of ${PARTS}`, files: [SPLIT], env: { KERNEL_PART: `${part}/${PARTS}` } });
}

const start = Date.now();
const failed = (await Promise.all(runs.map(({ name, files, env }) => new Promise((done) => {
  const child = spawn(process.execPath, ["--test", ...files], { env: { ...process.env, ...env } });
  const printed = [];
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (data) => printed.push(data));
  child.on("error", (error) => printed.push(Buffer.from(`${error}\n`)));
  child.on("close", (code) => {
    const seconds = Math.round((Date.now() - start) / 1000);
    process.stdout.write(`\n== ${name}: ${code === 0 ? "passed" : "FAILED"} after ${seconds} s\n${Buffer.concat(printed)}`);
    done(code === 0 ? null : name);
  });
})))).filter(Boolean);

if (failed.length) {
  console.error(`\nFailed: ${failed.join("; ")}`);
  process.exitCode = 1;
}
