import fs from "node:fs";
import { CSV_HEADER, toCsvRow } from "./scrapeFbt.js";

export const CSV_COLUMNS = CSV_HEADER;
export { toCsvRow };

export function escapeCsvCell(value) {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function rowToCsvLine(cells) {
  return cells.map(escapeCsvCell).join(",");
}

export function buildCsvContent(originalUrl, fbtUrls) {
  const row = toCsvRow(originalUrl, fbtUrls);
  return [rowToCsvLine(CSV_COLUMNS), rowToCsvLine(row)].join("\n") + "\n";
}

export function ensureCsvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, rowToCsvLine(CSV_COLUMNS) + "\n", "utf8");
  }
}

export function appendCsvRow(filePath, originalUrl, fbtUrls) {
  ensureCsvFile(filePath);
  const line = rowToCsvLine(toCsvRow(originalUrl, fbtUrls));
  fs.appendFileSync(filePath, line + "\n", "utf8");
}

export function parseCsvRow(line) {
  const cells = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells;
}
