#!/usr/bin/env node
"use strict";

const fs = require("fs/promises");
const path = require("path");
const { marked } = require("marked");
const katex = require("katex");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const t = argv[i];
    if (!t.startsWith("--")) continue;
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

function toBool(v, def = false) {
  if (v == null) return def;
  return String(v).toLowerCase() !== "false";
}

function normalizeText(s) {
  if (!s) return "";
  if (s.charCodeAt(0) === 0xfeff) return s.slice(1);
  return s.replace(/\r\n/g, "\n");
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(s) {
  return s.replace(/<[^>]*>/g, "");
}

function slugify(raw) {
  const s = decodeEntities(stripTags(raw))
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "");
  return s || "section";
}

function copyDirRecursive(src, dst) {
  return fs.mkdir(dst, { recursive: true }).then(async () => {
    const entries = await fs.readdir(src, { withFileTypes: true });
    for (const e of entries) {
      const s = path.join(src, e.name);
      const d = path.join(dst, e.name);
      if (e.isDirectory()) {
        await copyDirRecursive(s, d);
      } else {
        await fs.copyFile(s, d);
      }
    }
  });
}

async function ensureKatexAssets(assetsDir) {
  const pkg = path.dirname(require.resolve("katex/package.json"));
  const srcDist = path.join(pkg, "dist");
  const dstDist = path.join(assetsDir, "katex");
  await fs.mkdir(assetsDir, { recursive: true });
  await copyDirRecursive(srcDist, dstDist);
  return {
    cssHref: path.posix.join(path.basename(assetsDir), "katex", "katex.min.css"),
  };
}

function mergeMarkdown(files, title, includeFileHeading, includeTitleHeading) {
  const lines = [];
  if (includeTitleHeading) {
    lines.push(`# ${title}`, "");
  }
  for (let i = 0; i < files.length; i += 1) {
    const f = files[i];
    if (i > 0 || includeTitleHeading) {
      lines.push("---", "");
    }
    if (includeFileHeading) {
      lines.push(`# ${path.basename(f.name, ".md")}`, "");
    }
    lines.push(f.body.trimEnd(), "");
  }
  return `${lines.join("\n")}\n`;
}

function renderMathInMarkdown(md) {
  const codeFenceRe = /```[\s\S]*?```/g;
  const parts = [];
  let last = 0;
  let m;
  while ((m = codeFenceRe.exec(md)) !== null) {
    if (m.index > last) parts.push({ type: "text", value: md.slice(last, m.index) });
    parts.push({ type: "code", value: m[0] });
    last = m.index + m[0].length;
  }
  if (last < md.length) parts.push({ type: "text", value: md.slice(last) });

  const math = [];
  const token = (i) => `@@MATH_${i}@@`;

  const renderDisplay = (tex) =>
    `<div class="math-block">${katex.renderToString(tex, {
      displayMode: true,
      throwOnError: false,
      strict: "ignore",
      trust: true,
    })}</div>`;
  const renderInline = (tex) =>
    katex.renderToString(tex, {
      displayMode: false,
      throwOnError: false,
      strict: "ignore",
      trust: true,
    });

  const processed = parts
    .map((p) => {
      if (p.type === "code") return p.value;
      let s = p.value;
      s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
        const idx = math.length;
        math.push(renderDisplay(tex.trim()));
        return token(idx);
      });
      s = s.replace(/(^|[^\\$])\$(?!\$)([^\n$]+?)\$(?!\$)/g, (_, pre, tex) => {
        const idx = math.length;
        math.push(renderInline(tex.trim()));
        return `${pre}${token(idx)}`;
      });
      return s;
    })
    .join("");

  let html = marked.parse(processed);
  html = html.replace(/@@MATH_(\d+)@@/g, (_, i) => math[Number(i)] || "");
  return html;
}

function buildToc(headings) {
  const items = headings
    .map(
      (h) =>
        `<li class="l${h.level}"><a href="#${h.id}">${h.text.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</a></li>`
    )
    .join("\n");
  return `<ol class="toc-list">\n${items}\n</ol>`;
}

function decorateHeadings(html) {
  const used = new Map();
  const toc = [];
  const out = html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (_, lv, inner) => {
    const level = Number(lv);
    const text = decodeEntities(stripTags(inner)).trim();
    let id = slugify(text);
    const n = used.get(id) || 0;
    used.set(id, n + 1);
    if (n > 0) id = `${id}-${n + 1}`;
    if (level <= 3) toc.push({ level, text, id });
    return `<h${level} id="${id}">${inner}</h${level}>`;
  });
  return { html: out, toc };
}

function makeHtmlDocument({ title, tocHtml, bodyHtml, katexCssHref, showInlineToc }) {
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <link rel="stylesheet" href="${katexCssHref}" />
  <style>
    @page { size: A4; margin: 16mm 14mm; }
    :root {
      --ink: #1c2530;
      --muted: #506174;
      --line: #dbe5ef;
      --accent: #1d6fa8;
      --accent-2: #3aa66b;
      --bg-soft: #f6f9fc;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif;
      color: var(--ink);
      line-height: 1.72;
      font-size: 14px;
      background: #fff;
    }
    .page {
      max-width: 980px;
      margin: 0 auto;
      padding: 10mm 2mm 8mm;
    }
    .hero {
      background: linear-gradient(135deg, #f5fbff, #eef8f1);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 14px 16px;
      margin-bottom: 10mm;
    }
    .hero-title {
      margin: 0;
      font-size: 28px;
      letter-spacing: 0.02em;
      font-weight: 700;
    }
    .toc-wrap {
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--bg-soft);
      padding: 10px 14px;
      margin: 0 0 10mm 0;
    }
    .toc-wrap h2 {
      margin: 0 0 6px 0;
      font-size: 18px;
      color: var(--accent);
    }
    .toc-list { margin: 0; padding-left: 1.3em; }
    .toc-list li { margin: 2px 0; }
    .toc-list li.l1 { font-weight: 700; margin-top: 8px; }
    .toc-list li.l2 { margin-left: 10px; }
    .toc-list li.l3 { margin-left: 20px; font-size: 0.96em; color: var(--muted); }
    .toc-list a { color: inherit; text-decoration: none; }
    .toc-list a:hover { text-decoration: underline; }

    h1,h2,h3,h4,h5,h6 { line-height: 1.35; margin: 1.05em 0 0.45em; }
    h1 {
      font-size: 1.9rem;
      padding: 0.3em 0.5em;
      border-left: 6px solid var(--accent);
      border-bottom: 2px solid var(--line);
      background: linear-gradient(90deg, #f7fbff, transparent);
      page-break-before: always;
    }
    h1:first-of-type { page-break-before: auto; }
    h2 {
      font-size: 1.42rem;
      padding: 0.18em 0.5em;
      border-left: 5px solid var(--accent-2);
      background: #f9fcfb;
    }
    h3 {
      font-size: 1.18rem;
      border-bottom: 1px dashed var(--line);
      padding-bottom: 0.15em;
    }
    p { margin: 0.45em 0; }
    ul,ol { margin: 0.35em 0 0.65em; }
    code { font-family: "Consolas", "Courier New", monospace; font-size: 0.92em; }
    pre {
      background: #f7f9fb;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 10px 12px;
      overflow: auto;
      line-height: 1.5;
    }
    blockquote {
      margin: 0.6em 0;
      padding: 0.2em 0.8em;
      border-left: 4px solid #cbd8e6;
      color: #3b4d61;
      background: #fafcff;
    }
    .math-block {
      overflow-x: auto;
      margin: 0.65em 0;
      padding: 2px 0;
    }
    .katex-display { margin: 0.55em 0; }
    hr { border: 0; border-top: 1px solid var(--line); margin: 1em 0; }
  </style>
</head>
<body>
  <div class="page">
    <section class="hero">
      <div class="hero-title">${title}</div>
    </section>
    ${
      showInlineToc
        ? `<section class="toc-wrap">
      <h2>目次</h2>
      ${tocHtml}
    </section>`
        : ""
    }
    <main>${bodyHtml}</main>
  </div>
</body>
</html>`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (toBool(args.help)) {
    console.log(
      [
        "Usage:",
        "  node scripts/build_lectures_bundle.js [--out-md <path>] [--out-html <path>]",
        "",
        "Options:",
        "  --dir <path>             Input directory (default: current dir)",
        "  --pattern <regex>        File pattern with capture group for lecture number",
        "  --title <text>           Document title",
        "  --out-md <path>          Merged markdown output path",
        "  --out-html <path>        Styled html output path",
        "  --assets-dir <path>      Local assets dir for KaTeX files (default: .build_assets)",
        "  --title-heading          Prepend '# <title>' at the start of merged markdown (default: false).",
        "  --file-heading           Prepend '# filename' before each merged file body.",
        "  --inline-toc             Show table of contents inside HTML body (default: false).",
        "  --no-file-heading        Backward-compatible alias to disable file heading.",
        "  --help                   Show this help",
      ].join("\n")
    );
    return;
  }

  const dir = args.dir ? path.resolve(args.dir) : process.cwd();
  const pattern = args.pattern
    ? new RegExp(args.pattern)
    : /^第(\d+)回_講義資料_演習解答付\.md$/;
  let includeFileHeading = toBool(args["file-heading"], false);
  if (toBool(args["no-file-heading"])) {
    includeFileHeading = false;
  }
  const includeTitleHeading = toBool(args["title-heading"], false);
  const showInlineToc = toBool(args["inline-toc"], false);

  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    if (!e.isFile()) continue;
    const m = e.name.match(pattern);
    if (!m) continue;
    files.push({
      no: Number(m[1]),
      name: e.name,
      full: path.join(dir, e.name),
    });
  }
  files.sort((a, b) => a.no - b.no);
  if (files.length === 0) {
    throw new Error(`No files matched: ${pattern}`);
  }

  const minNo = files[0].no;
  const maxNo = files[files.length - 1].no;
  const title = args.title || `講義資料（第${minNo}回〜第${maxNo}回）`;
  const outMd = path.resolve(args["out-md"] || "lectures_all12.md");
  const outHtml = path.resolve(args["out-html"] || "lectures_all12.html");
  const assetsDir = path.resolve(args["assets-dir"] || ".build_assets");

  const readFiles = [];
  for (const f of files) {
    const raw = await fs.readFile(f.full, "utf8");
    readFiles.push({ ...f, body: normalizeText(raw) });
  }

  const mergedMd = mergeMarkdown(readFiles, title, includeFileHeading, includeTitleHeading);
  await fs.writeFile(outMd, mergedMd, "utf8");

  const rendered = renderMathInMarkdown(mergedMd);
  const { html: withIds, toc } = decorateHeadings(rendered);
  const tocHtml = showInlineToc ? buildToc(toc) : "";

  const katexInfo = await ensureKatexAssets(assetsDir);
  const relCss = path
    .relative(path.dirname(outHtml), path.resolve(assetsDir, "katex", "katex.min.css"))
    .split(path.sep)
    .join("/");
  const finalHtml = makeHtmlDocument({
    title,
    tocHtml,
    bodyHtml: withIds,
    katexCssHref: relCss,
    showInlineToc,
  });
  await fs.writeFile(outHtml, finalHtml, "utf8");

  console.log(`Merged markdown: ${outMd}`);
  console.log(`Styled html:     ${outHtml}`);
  console.log(`KaTeX assets:    ${path.resolve(assetsDir, "katex")}`);
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
