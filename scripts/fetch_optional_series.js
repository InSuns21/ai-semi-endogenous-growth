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

function parseIsoDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function monthEndDate(y, m) {
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

function monthStartDate(y, m) {
  return `${y}-${pad2(m)}-01`;
}

function buildMonths(startIso, endIso) {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  const out = [];
  let y = s.y;
  let m = s.m;
  while (y < e.y || (y === e.y && m <= e.m)) {
    out.push({
      y,
      m,
      date: monthEndDate(y, m),
      from: monthStartDate(y, m),
      to: monthEndDate(y, m),
    });
    m += 1;
    if (m === 13) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "optional-series-fetcher/1.0" } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} for ${url}\n${text.slice(0, 300)}`);
  }
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { "User-Agent": "optional-series-fetcher/1.0" } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} for ${url}\n${text.slice(0, 300)}`);
  }
  return res.text();
}

async function fetchOpenAlexCounts(months, query, mailto) {
  const out = [];
  for (const mo of months) {
    const searchPart = query ? `search=${encodeURIComponent(query)}&` : "";
    const url =
      "https://api.openalex.org/works?" +
      searchPart +
      `filter=from_publication_date:${mo.from},to_publication_date:${mo.to}` +
      "&per-page=1" +
      (mailto ? `&mailto=${encodeURIComponent(mailto)}` : "");
    const j = await fetchJson(url);
    const count = j && j.meta && Number.isFinite(j.meta.count) ? j.meta.count : 0;
    out.push({ date: mo.date, value: count });
    await sleep(120);
  }
  return out;
}

function parseFredCsv(text, seriesId) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) {
    throw new Error("FRED CSV empty.");
  }
  const header = lines[0]
    .replace(/^\uFEFF/, "")
    .split(",")
    .map((h) => h.trim());
  const dateIdx = header.findIndex((h) => h === "DATE" || h === "observation_date");
  const valueIdx = header.findIndex((h) => h === seriesId);
  if (dateIdx === -1 || valueIdx === -1) {
    throw new Error(`Unexpected FRED header for series ${seriesId}`);
  }
  const byMonth = new Map();
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(",");
    const d = cols[dateIdx];
    const vRaw = cols[valueIdx];
    if (!d || !vRaw || vRaw === ".") {
      continue;
    }
    const v = Number(vRaw);
    if (!Number.isFinite(v)) {
      continue;
    }
    byMonth.set(d.slice(0, 7), v);
  }
  return byMonth;
}

async function fetchFredMonthly(seriesId, months) {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(seriesId)}`;
  const csv = await fetchText(url);
  const map = parseFredCsv(csv, seriesId);
  return months.map((mo) => {
    const key = mo.date.slice(0, 7);
    const v = map.has(key) ? map.get(key) : null;
    return { date: mo.date, value: v };
  });
}

async function writeDateValueCsv(filePath, rows) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const lines = ["date,value"];
  for (const r of rows) {
    lines.push(`${r.date},${Number.isFinite(r.value) ? r.value : ""}`);
  }
  await fs.writeFile(filePath, lines.join("\n") + "\n", "utf8");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const start = args.start || "2021-01-01";
  const end = args.end || "2025-12-31";
  const outDir = args.outdir || "data";
  const mailto = args.mailto || process.env.OPENALEX_MAILTO || "";

  const laiQuery = args["lai-query"] || "artificial intelligence";
  const cQuery = args["c-query"] || "gpu accelerator data center";
  const eFredId = args["e-fred-id"] || "IPG2211A2N";

  const months = buildMonths(start, end);
  console.log(`[1/3] Fetch L_AI proxy from OpenAlex (${months.length} months) ...`);
  const lai = await fetchOpenAlexCounts(months, laiQuery, mailto);

  console.log("[2/3] Fetch C proxy from OpenAlex ...");
  const c = await fetchOpenAlexCounts(months, cQuery, mailto);

  console.log(`[3/3] Fetch E proxy from FRED (${eFredId}) ...`);
  const e = await fetchFredMonthly(eFredId, months);

  const laiPath = path.join(outDir, "lai_proxy_fetched.csv");
  const cPath = path.join(outDir, "compute_proxy_fetched.csv");
  const ePath = path.join(outDir, "energy_proxy_fetched.csv");
  await writeDateValueCsv(laiPath, lai);
  await writeDateValueCsv(cPath, c);
  await writeDateValueCsv(ePath, e);

  console.log(`Wrote: ${laiPath}`);
  console.log(`Wrote: ${cPath}`);
  console.log(`Wrote: ${ePath}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
