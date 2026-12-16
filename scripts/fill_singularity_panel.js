#!/usr/bin/env node
"use strict";

/**
 * Fill singularity panel template with minimum data sources.
 *
 * Core sources:
 * - OpenAlex monthly AI work counts -> A_t, g_A_t
 * - L_H_t mode:
 *   - worldbank       : SP.POP.SCIE.RD.P6 (interpolated + extrapolated)
 *   - openalex_proxy  : monthly OpenAlex counts as human research proxy
 *
 * Optional sources via CSV (local path or URL):
 * - L_AI_t  : --lai-csv date,value
 * - C_t     : --c-csv date,value
 * - E_t     : --e-csv date,value
 *
 * Output columns:
 * date,A_t,g_A_t,L_H_t,L_AI_t,C_t_optional,E_t_optional,scenario_tag
 */

const fs = require("fs/promises");
const path = require("path");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      continue;
    }
    const key = token.slice(2);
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

function pad2(n) {
  return String(n).padStart(2, "0");
}

function parseIsoDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
  };
}

function monthEndDate(year, month) {
  // month: 1-12
  const d = new Date(Date.UTC(year, month, 0)); // next month day 0 = month end
  return d.toISOString().slice(0, 10);
}

function monthStartDate(year, month) {
  return `${year}-${pad2(month)}-01`;
}

function buildMonthEnds(startIso, endIso) {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  let y = s.year;
  let m = s.month;
  const endY = e.year;
  const endM = e.month;
  const out = [];
  while (y < endY || (y === endY && m <= endM)) {
    out.push({
      year: y,
      month: m,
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

function defaultStartEnd() {
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)); // end of prev month
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 35, 1)); // 36 months window
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "singularity-panel-builder/1.0",
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} for ${url}\n${text.slice(0, 300)}`);
  }
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "singularity-panel-builder/1.0",
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} for ${url}\n${text.slice(0, 300)}`);
  }
  return res.text();
}

function parseSimpleCsv(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length < 2) {
    throw new Error("CSV must contain header and at least one data row.");
  }
  const header = lines[0].split(",").map((c) => c.trim().toLowerCase());
  const dateIdx = header.indexOf("date");
  const valueIdx = header.indexOf("value");
  if (dateIdx === -1 || valueIdx === -1) {
    throw new Error("CSV must have headers: date,value");
  }

  const map = new Map();
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(",").map((c) => c.trim());
    if (cols.length <= Math.max(dateIdx, valueIdx)) {
      continue;
    }
    const date = cols[dateIdx];
    const value = Number(cols[valueIdx]);
    if (!Number.isFinite(value)) {
      continue;
    }
    map.set(date, value);
  }
  return map;
}

async function loadSeriesFromCsvOrUrl(source) {
  let text;
  if (/^https?:\/\//i.test(source)) {
    text = await fetchText(source);
  } else {
    text = await fs.readFile(source, "utf8");
  }
  return parseSimpleCsv(text);
}

function monthKeyFromIso(iso) {
  return iso.slice(0, 7);
}

function seriesToMonthlyAligned(months, seriesMap) {
  // Exact month-end match preferred; fallback to same YYYY-MM.
  return months.map((m) => {
    if (seriesMap.has(m.date)) {
      return seriesMap.get(m.date);
    }
    const key = monthKeyFromIso(m.date);
    for (const [d, v] of seriesMap.entries()) {
      if (monthKeyFromIso(d) === key) {
        return v;
      }
    }
    return null;
  });
}

function quantile(sortedArr, q) {
  if (sortedArr.length === 0) {
    return null;
  }
  const pos = (sortedArr.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sortedArr[base + 1] === undefined) {
    return sortedArr[base];
  }
  return sortedArr[base] + rest * (sortedArr[base + 1] - sortedArr[base]);
}

function winsorize(values, lowQ = 0.01, highQ = 0.99) {
  const finite = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (finite.length === 0) {
    return values.slice();
  }
  const lo = quantile(finite, lowQ);
  const hi = quantile(finite, highQ);
  return values.map((v) => {
    if (!Number.isFinite(v)) {
      return v;
    }
    return Math.min(hi, Math.max(lo, v));
  });
}

function movingAverage(values, windowSize = 3) {
  const out = [];
  for (let i = 0; i < values.length; i += 1) {
    const start = Math.max(0, i - windowSize + 1);
    const slice = values.slice(start, i + 1).filter((v) => Number.isFinite(v));
    if (slice.length === 0) {
      out.push(null);
      continue;
    }
    out.push(slice.reduce((a, b) => a + b, 0) / slice.length);
  }
  return out;
}

async function fetchOpenAlexMonthlyCounts(months, query, mailto) {
  const counts = [];
  for (const m of months) {
    const searchPart = query ? `search=${encodeURIComponent(query)}&` : "";
    const url =
      "https://api.openalex.org/works?" +
      searchPart +
      `filter=from_publication_date:${m.from},to_publication_date:${m.to}` +
      "&per-page=1" +
      (mailto ? `&mailto=${encodeURIComponent(mailto)}` : "");

    const json = await fetchJson(url);
    const count = json && json.meta && Number.isFinite(json.meta.count) ? json.meta.count : 0;
    counts.push(count);
    // Light throttling for API friendliness.
    await sleep(120);
  }
  return counts;
}

async function fetchWorldBankResearcherSeries(countryCode) {
  const url =
    "https://api.worldbank.org/v2/country/" +
    encodeURIComponent(countryCode) +
    "/indicator/SP.POP.SCIE.RD.P6?format=json&per_page=20000";
  const json = await fetchJson(url);
  if (!Array.isArray(json) || json.length < 2 || !Array.isArray(json[1])) {
    throw new Error("Unexpected World Bank response format.");
  }

  const annual = new Map();
  for (const row of json[1]) {
    if (!row || row.value == null) {
      continue;
    }
    const year = Number(row.date);
    const value = Number(row.value);
    if (!Number.isFinite(year) || !Number.isFinite(value)) {
      continue;
    }
    annual.set(year, value);
  }
  return annual;
}

function interpolateAnnualToMonthly(months, annualMap, options = {}) {
  const extrapolateLinear = options.extrapolateLinear !== false;
  const years = Array.from(annualMap.keys()).sort((a, b) => a - b);
  if (years.length === 0) {
    return months.map(() => null);
  }
  if (years.length === 1) {
    return months.map(() => annualMap.get(years[0]));
  }

  const firstY = years[0];
  const lastY = years[years.length - 1];
  const firstV = annualMap.get(firstY);
  const secondY = years[1];
  const secondV = annualMap.get(secondY);
  const lastPrevY = years[years.length - 2];
  const lastPrevV = annualMap.get(lastPrevY);

  return months.map((m) => {
    const t = m.year + (m.month - 0.5) / 12;

    // Left extrapolation
    if (t <= firstY) {
      if (!extrapolateLinear) {
        return firstV;
      }
      const slope = (secondV - firstV) / (secondY - firstY);
      return firstV + slope * (t - firstY);
    }

    // Right extrapolation
    if (t >= lastY) {
      if (!extrapolateLinear) {
        return annualMap.get(lastY);
      }
      const slope = (annualMap.get(lastY) - lastPrevV) / (lastY - lastPrevY);
      return annualMap.get(lastY) + slope * (t - lastY);
    }

    // Interior interpolation
    let lower = firstY;
    let upper = lastY;
    for (let i = 0; i < years.length - 1; i += 1) {
      const y0 = years[i];
      const y1 = years[i + 1];
      if (t >= y0 && t <= y1) {
        lower = y0;
        upper = y1;
        break;
      }
    }
    const v0 = annualMap.get(lower);
    const v1 = annualMap.get(upper);
    const w = (t - lower) / (upper - lower);
    return v0 + w * (v1 - v0);
  });
}

function toFixedOrEmpty(value, digits = 6) {
  if (!Number.isFinite(value)) {
    return "";
  }
  return Number(value).toFixed(digits);
}

async function ensureDirForFile(filePath) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const defaults = defaultStartEnd();

  const start = args.start || defaults.start;
  const end = args.end || defaults.end;
  const outFile = args.out || "data/singularity_panel_filled.csv";
  const scenarioTag = args.scenario || "baseline";
  const openAlexQuery = args["openalex-query"] || "artificial intelligence";
  const lhMode = args["lh-mode"] || "worldbank";
  const lhOpenAlexQuery = args["lh-openalex-query"] || "";
  const wbExtrapolate = args["wb-extrapolate"] !== "false";
  const worldBankCountry = args.country || "WLD";
  const mailto = args.mailto || process.env.OPENALEX_MAILTO || "";
  const laiCsv = args["lai-csv"] || process.env.L_AI_CSV || "";
  const cCsv = args["c-csv"] || process.env.C_T_CSV || "";
  const eCsv = args["e-csv"] || process.env.E_T_CSV || "";

  const months = buildMonthEnds(start, end);
  if (months.length === 0) {
    throw new Error("No months in requested date range.");
  }

  console.log(`[1/5] Fetch OpenAlex monthly counts (${months.length} months)...`);
  const monthlyCounts = await fetchOpenAlexMonthlyCounts(months, openAlexQuery, mailto);

  console.log("[2/5] Build A_t and g_A_t...");
  const A = [];
  const gA = [];
  let cum = 0;
  for (let i = 0; i < monthlyCounts.length; i += 1) {
    cum += monthlyCounts[i];
    A.push(cum);
    if (i === 0 || A[i - 1] <= 0) {
      gA.push(null);
    } else {
      gA.push(Math.log(A[i]) - Math.log(A[i - 1]));
    }
  }

  console.log("[3/5] Build L_H_t...");
  let LH = months.map(() => null);
  if (lhMode === "worldbank") {
    const wbAnnual = await fetchWorldBankResearcherSeries(worldBankCountry);
    LH = interpolateAnnualToMonthly(months, wbAnnual, {
      extrapolateLinear: wbExtrapolate,
    });
  } else if (lhMode === "openalex_proxy") {
    const q = lhOpenAlexQuery || ""; // empty query -> all works proxy
    let lhRaw = await fetchOpenAlexMonthlyCounts(months, q, mailto);
    lhRaw = winsorize(lhRaw, 0.01, 0.99);
    LH = movingAverage(lhRaw, 3);
  } else {
    throw new Error(`Unknown --lh-mode: ${lhMode}`);
  }

  console.log("[4/5] Load optional series (L_AI_t, C_t, E_t)...");
  let LAI = months.map(() => null);
  let C = months.map(() => null);
  let E = months.map(() => null);

  if (laiCsv) {
    const laiMap = await loadSeriesFromCsvOrUrl(laiCsv);
    let laiRaw = seriesToMonthlyAligned(months, laiMap);
    laiRaw = winsorize(laiRaw, 0.01, 0.99);
    LAI = movingAverage(laiRaw, 3);
  }
  if (cCsv) {
    const cMap = await loadSeriesFromCsvOrUrl(cCsv);
    C = seriesToMonthlyAligned(months, cMap);
  }
  if (eCsv) {
    const eMap = await loadSeriesFromCsvOrUrl(eCsv);
    E = seriesToMonthlyAligned(months, eMap);
  }

  console.log("[5/5] Write panel CSV...");
  const header =
    "date,A_t,g_A_t,L_H_t,L_AI_t,C_t_optional,E_t_optional,scenario_tag";
  const rows = [header];
  for (let i = 0; i < months.length; i += 1) {
    rows.push(
      [
        months[i].date,
        toFixedOrEmpty(A[i], 0),
        toFixedOrEmpty(gA[i], 8),
        toFixedOrEmpty(LH[i], 6),
        toFixedOrEmpty(LAI[i], 6),
        toFixedOrEmpty(C[i], 6),
        toFixedOrEmpty(E[i], 6),
        scenarioTag,
      ].join(","),
    );
  }

  await ensureDirForFile(outFile);
  await fs.writeFile(outFile, rows.join("\n") + "\n", "utf8");
  console.log(`Done: ${outFile}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
