#!/usr/bin/env node
/* Runs the app tests that affected.mjs chose, for .github/workflows/checks.yml:

     node .github/scripts/run-tests.mjs a.test.mjs b.test.js …

   Node runs test files side by side, but the tests in one file one after another. PanPhy3D's kernel
   tests are one long file, so they run in parts at the same time (KERNEL_PART), beside the rest.
   Tests with a time limit (those that measure how long something took) run first, one file at a
   time, so that nothing else slows them; the kernel tests' own limits are loose enough without.
   What each run prints is shown when it ends, so that they do not mix. */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const SPLIT = "tools/panphy3d/tests/kernel.test.mjs";
const PARTS = 4;
const TIMED = /\b(performance|Date)\.now\(\) - /;

const tests = process.argv.slice(2);
const others = tests.filter((file) => file !== SPLIT);
const timed = others.filter((file) => TIMED.test(readFileSync(file, "utf8")));
const rest = others.filter((file) => !timed.includes(file));
const runs = rest.length ? [{ name: "Tests", files: rest }] : [];
if (tests.includes(SPLIT)) {
  for (let part = 1; part <= PARTS; part++) runs.push({ name: `Kernel tests, part ${part} of ${PARTS}`, files: [SPLIT], env: { KERNEL_PART: `${part}/${PARTS}` } });
}

// Resolves with the run's name if it failed, or null.
const run = ({ name, files, env = {}, flags = [] }) => new Promise((done) => {
  const start = Date.now();
  const child = spawn(process.execPath, ["--test", ...flags, ...files], { env: { ...process.env, ...env } });
  const printed = [];
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (data) => printed.push(data));
  child.on("error", (error) => printed.push(Buffer.from(`${error}\n`)));
  child.on("close", (code) => {
    const seconds = Math.round((Date.now() - start) / 1000);
    process.stdout.write(`\n== ${name}: ${code === 0 ? "passed" : "FAILED"} after ${seconds} s\n${Buffer.concat(printed)}`);
    done(code === 0 ? null : name);
  });
});

const first = timed.length ? await run({ name: "Timed tests", files: timed, flags: ["--test-concurrency=1"] }) : null;
const failed = [first, ...await Promise.all(runs.map(run))].filter(Boolean);

if (failed.length) {
  console.error(`\nFailed: ${failed.join("; ")}`);
  process.exitCode = 1;
}
