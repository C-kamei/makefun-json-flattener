// Fastest Nested JSON Flattener to Dotted CSV — final (Round 3 adopted).
//
// Reads a JSON array of objects from /input/<id>.in (or $MAKEFUN_INPUT_DIR)
// and writes a deterministic CSV table to /output/<id>.out (or
// $MAKEFUN_OUTPUT_DIR). When no .in file exists (the brief's sample check),
// reads stdin and writes stdout instead.
//
// Frozen spec (RULES.txt / competition.yaml):
// - Flatten nested plain objects with '.' keys; arrays stay compact
//   JSON.stringify text; null/missing fields are empty cells.
// - Columns are every unique name, sorted with JS default sort() (UTF-16
//   code units, whole names, dots included). Row order preserved.
// - A number is written as JSON.stringify writes it (= String(v) for finite
//   numbers); true/false as-is; strings as decoded text.
// - An empty object {} names no column. A key may itself hold '.', ',', '"',
//   spaces, or be named like a built-in (__proto__, constructor): all maps
//   here are null-prototype objects, never plain {}.
// - CSV: LF line ends, LF after the last line too, a field quoted exactly
//   when it holds ',', '"', LF or CR (quotes doubled inside), no BOM.
//   Header is always written: [] gives a file holding one LF; a table with
//   no column has an empty header line and an empty line per row.
// - Input is valid JSON, <= 4 MiB, nesting <= 32 levels, top level an array
//   of objects. No network, Node.js standard library only.
//
// Method: JSON.parse once; one recursive walk per row collects columns and
// the row's flattened [name, cell] pairs; columns are sorted once; each row
// fills a cells array by column index and is joined, skipping quote() for
// empty cells (sparse tables are mostly empty). No hashing shortcuts,
// no locale/case/numeric collation anywhere.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

let text;
let outName = null;
let inName = null;
try {
  const names = readdirSync(inDir);
  inName = names.find((f) => f.endsWith(".in")) ?? names[0];
} catch {
  // No /input directory: fall back to stdin/stdout (sample check mode).
}
if (inName !== undefined && inName !== null) {
  text = readFileSync(`${inDir}/${inName}`, "utf8");
  outName = inName.replace(/\.in$/, "") + ".out";
} else {
  text = readFileSync(0, "utf8");
}

const rows = JSON.parse(text);


// Phase 1: collect columns and each row's flattened pairs.
const cols = Object.create(null);
const flat = new Array(rows.length);

function cellOf(v) {
  if (v === null) return "";
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return JSON.stringify(v);
  return String(v); // number (JSON.stringify form) or boolean
}

function walk(obj, prefix, out) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    const name = prefix ? prefix + "." + k : k;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      walk(v, name, out);
    } else {
      if (cols[name] === undefined) cols[name] = true;
      out.push(name, cellOf(v));
    }
  }
}

for (let i = 0; i < rows.length; i++) {
  const pairs = [];
  walk(rows[i], "", pairs);
  flat[i] = pairs;
}

// Phase 2: sort columns (JS default sort = UTF-16 code units), index them.
const names = Object.keys(cols).sort();
const n = names.length;
const index = Object.create(null);
for (let i = 0; i < n; i++) index[names[i]] = i;

const header = names.map(quote).join(",");
const lines = new Array(rows.length + 1);
lines[0] = header;
for (let i = 0; i < rows.length; i++) {
  const pairs = flat[i];
  const cells = new Array(n).fill("");
  for (let j = 0; j < pairs.length; j += 2) {
    cells[index[pairs[j]]] = pairs[j + 1];
  }
  // Empty cells need no quoting (quote("") is ""), so skip the four
  // includes() checks for them; sparse tables are mostly empty cells.
  let line = "";
  for (let c = 0; c < n; c++) {
    if (c) line += ",";
    const cell = cells[c];
    if (cell !== "") line += quote(cell);
  }
  lines[i + 1] = line;
}

const out = lines.join("\n") + "\n";
if (outName !== null) {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/${outName}`, out, "utf8");
} else {
  process.stdout.write(out);
}

function quote(s) {
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return '"' + s.replaceAll('"', '""') + '"';
  }
  return s;
}
