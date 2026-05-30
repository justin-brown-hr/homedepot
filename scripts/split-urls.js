#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const input = path.join(root, process.argv[2] || "1.txt");

if (!fs.existsSync(input)) {
  console.error(`Not found: ${input}`);
  process.exit(1);
}

const lines = fs
  .readFileSync(input, "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));

if (!lines.length) {
  console.error("No URLs in file.");
  process.exit(1);
}

const mid = Math.ceil(lines.length / 2);
const part1 = lines.slice(0, mid);
const part2 = lines.slice(mid);

const out1 = path.join(root, "1-part1.txt");
const out2 = path.join(root, "1-part2.txt");

fs.writeFileSync(out1, part1.join("\n") + "\n");
fs.writeFileSync(out2, part2.join("\n") + "\n");

console.log(`Split ${lines.length} URLs from ${path.basename(input)}`);
console.log(`  ${out1}  →  ${part1.length} URLs (machine 1)`);
console.log(`  ${out2}  →  ${part2.length} URLs (machine 2)`);
console.log("");
console.log("Machine 1: npm run batch:1   or UI → Part 1");
console.log("Machine 2: npm run batch:2   or UI → Part 2");
