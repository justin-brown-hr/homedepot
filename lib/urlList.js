import fs from "node:fs";
import path from "node:path";

export const URL_LIST_FILES = {
  all: "1.txt",
  part1: "1-part1.txt",
  part2: "1-part2.txt",
};

export function resolveUrlListPath(rootDir, listFile) {
  const name = listFile || URL_LIST_FILES.all;
  if (path.isAbsolute(name)) return name;
  return path.join(rootDir, name);
}

export function loadUrlList(rootDir, listFile) {
  const filePath = resolveUrlListPath(rootDir, listFile);
  if (!fs.existsSync(filePath)) {
    throw new Error(`URL list not found: ${filePath}`);
  }
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  return lines
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && l.includes("homedepot.com"));
}

export function countUrlList(rootDir, listFile) {
  try {
    return loadUrlList(rootDir, listFile).length;
  } catch {
    return 0;
  }
}
