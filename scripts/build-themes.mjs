#!/usr/bin/env node
// Usage: node scripts/build-themes.mjs [--check]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { generatedFiles } from "./themes.mjs";

const root = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");
const check = process.argv.includes("--check");

for (const [file, output] of Object.entries(generatedFiles(read))) {
  const url = new URL(file, root);
  if (existsSync(url) && read(file) === output) continue;
  if (check) {
    console.error(`${file} is out of date; run \`npm run build:themes\`.`);
    process.exitCode = 1;
  } else {
    mkdirSync(new URL(".", url), { recursive: true });
    writeFileSync(url, output);
    console.log(`Wrote ${file}.`);
  }
}
