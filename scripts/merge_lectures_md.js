#!/usr/bin/env node
"use strict";

const fs = require("fs/promises");
const path = require("path");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const t = argv[i];
    if (!t.startsWith("--")) {
      continue;
    }
    const key = t.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      out[key] = "true";
      continue;
    }
    out[key] = next;
    i += 1;
  }
  return out;
}

function toBool(v) {
  if (v == null) return false;
  return String(v).toLowerCase() !== "false";
}

function normalizeText(s) {
  // Remove UTF-8 BOM if present.
  if (s.charCodeAt(0) === 0xfeff) {
    return s.slice(1);
  }
  return s;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (toBool(args.help) || toBool(args.h)) {
    console.log(
      [
        "Usage:",
        "  node scripts/merge_lectures_md.js [--out <path>] [--dir <path>] [--no-file-heading]",
        "",
        "Options:",
        "  --out <path>            Output markdown path.",
        "  --dir <path>            Directory to search (default: current dir).",
        "  --pattern <regex>       Regex with capture group for lecture number.",
        "                          default: ^第(\\d+)回_講義資料_演習解答付\\.md$",
        "  --title <text>          Top title line (default: # 講義資料（第x回〜第y回）).",
        "  --no-file-heading       Do not insert '# <filename>' before each file body.",
        "  --help                  Show this help.",
      ].join("\n")
    );
    return;
  }
  const dir = args.dir ? path.resolve(args.dir) : process.cwd();
  const pattern = args.pattern
    ? new RegExp(args.pattern)
    : /^第(\d+)回_講義資料_演習解答付\.md$/;
  const includeFileHeading = !toBool(args["no-file-heading"]);

  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = entries
    .filter((e) => e.isFile())
    .map((e) => {
      const m = e.name.match(pattern);
      if (!m) return null;
      return {
        name: e.name,
        path: path.join(dir, e.name),
        no: Number(m[1]),
      };
    })
    .filter((x) => x && Number.isFinite(x.no))
    .sort((a, b) => a.no - b.no);

  if (files.length === 0) {
    throw new Error(
      `No lecture markdown files matched in "${dir}". pattern=${pattern}`
    );
  }

  const minNo = files[0].no;
  const maxNo = files[files.length - 1].no;
  const title =
    args.title || `# 講義資料（第${minNo}回〜第${maxNo}回）`;
  const outPath = args.out
    ? path.resolve(args.out)
    : path.join(dir, `講義資料_全${files.length}回_結合.md`);

  const lines = [];
  lines.push(title, "");

  for (const f of files) {
    lines.push("---", "");
    if (includeFileHeading) {
      lines.push(`# ${path.basename(f.name, ".md")}`, "");
    }
    const raw = await fs.readFile(f.path, "utf8");
    const body = normalizeText(raw).replace(/\r\n/g, "\n").trimEnd();
    lines.push(body, "");
  }

  await fs.writeFile(outPath, `${lines.join("\n")}\n`, "utf8");
  console.log(`Merged ${files.length} files -> ${outPath}`);
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
