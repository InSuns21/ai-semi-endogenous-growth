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

function parseCsv(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) {
    throw new Error("Input CSV is empty.");
  }
  const header = lines[0].split(",");
  const idx = {};
  header.forEach((h, i) => {
    idx[h.trim()] = i;
  });
  const required = ["date", "A_t", "g_A_t", "L_H_t"];
  for (const r of required) {
    if (!(r in idx)) {
      throw new Error(`Missing required column: ${r}`);
    }
  }
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(",");
    rows.push({
      date: cols[idx.date] || "",
      A_t: Number(cols[idx.A_t]),
      g_A_t: Number(cols[idx.g_A_t]),
      L_H_t: Number(cols[idx.L_H_t]),
      L_AI_t: idx.L_AI_t != null ? Number(cols[idx.L_AI_t]) : NaN,
      C_t_optional: idx.C_t_optional != null ? Number(cols[idx.C_t_optional]) : NaN,
      E_t_optional: idx.E_t_optional != null ? Number(cols[idx.E_t_optional]) : NaN,
    });
  }
  return rows;
}

function transpose(A) {
  const rows = A.length;
  const cols = A[0].length;
  const T = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      T[j][i] = A[i][j];
    }
  }
  return T;
}

function matMul(A, B) {
  const n = A.length;
  const k = A[0].length;
  const m = B[0].length;
  const out = Array.from({ length: n }, () => Array(m).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < m; j += 1) {
      let s = 0;
      for (let t = 0; t < k; t += 1) {
        s += A[i][t] * B[t][j];
      }
      out[i][j] = s;
    }
  }
  return out;
}

function matVecMul(A, v) {
  return A.map((row) => row.reduce((s, x, i) => s + x * v[i], 0));
}

function invertMatrix(M) {
  const n = M.length;
  const A = M.map((row) => row.slice());
  const I = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  );

  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(A[r][col]) > Math.abs(A[pivot][col])) {
        pivot = r;
      }
    }
    if (Math.abs(A[pivot][col]) < 1e-12) {
      throw new Error("Matrix is singular; cannot invert.");
    }

    if (pivot !== col) {
      [A[pivot], A[col]] = [A[col], A[pivot]];
      [I[pivot], I[col]] = [I[col], I[pivot]];
    }

    const diag = A[col][col];
    for (let j = 0; j < n; j += 1) {
      A[col][j] /= diag;
      I[col][j] /= diag;
    }

    for (let r = 0; r < n; r += 1) {
      if (r === col) {
        continue;
      }
      const f = A[r][col];
      for (let j = 0; j < n; j += 1) {
        A[r][j] -= f * A[col][j];
        I[r][j] -= f * I[col][j];
      }
    }
  }
  return I;
}

function ols(y, X) {
  const n = y.length;
  const k = X[0].length;
  if (n <= k) {
    throw new Error(`Not enough observations: n=${n}, k=${k}`);
  }

  const Xt = transpose(X);
  const XtX = matMul(Xt, X);
  const XtXInv = invertMatrix(XtX);
  const Xty = matVecMul(Xt, y);
  const beta = matVecMul(XtXInv, Xty);
  const yHat = matVecMul(X, beta);
  const resid = y.map((v, i) => v - yHat[i]);

  const rss = resid.reduce((s, r) => s + r * r, 0);
  const yMean = y.reduce((s, v) => s + v, 0) / n;
  const tss = y.reduce((s, v) => s + (v - yMean) ** 2, 0);
  const r2 = tss > 0 ? 1 - rss / tss : 0;
  const sigma2 = rss / (n - k);
  const varBeta = XtXInv.map((row) => row.map((v) => v * sigma2));
  const se = varBeta.map((row, i) => Math.sqrt(Math.max(row[i], 0)));

  return { n, k, beta, se, r2, rss, sigma2 };
}

function toNum(v, d = 6) {
  if (!Number.isFinite(v)) {
    return null;
  }
  return Number(v.toFixed(d));
}

function addMonths(isoDate, monthsToAdd) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + monthsToAdd, d));
  return dt.toISOString().slice(0, 10);
}

async function ensureDirForFile(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const inFile = args.in || "data/singularity_panel_filled_full.csv";
  const outJson = args["out-json"] || "data/singularity_estimation_results.json";
  const outMd = args["out-md"] || "data/singularity_estimation_summary.md";

  const text = await fs.readFile(inFile, "utf8");
  const rows = parseCsv(text).filter(
    (r) =>
      Number.isFinite(r.A_t) &&
      r.A_t > 0 &&
      Number.isFinite(r.g_A_t) &&
      r.g_A_t > 0,
  );

  if (rows.length < 24) {
    throw new Error(
      `Too few valid rows for estimation (${rows.length}). Need at least 24.`,
    );
  }

  const y = rows.map((r) => Math.log(r.g_A_t));
  const lnA = rows.map((r) => Math.log(r.A_t));
  const lnLH = rows.map((r) => (Number.isFinite(r.L_H_t) && r.L_H_t > 0 ? Math.log(r.L_H_t) : NaN));
  const lnLAI = rows.map((r) =>
    Number.isFinite(r.L_AI_t) && r.L_AI_t > 0 ? Math.log(r.L_AI_t) : NaN,
  );
  const lnC = rows.map((r) =>
    Number.isFinite(r.C_t_optional) && r.C_t_optional > 0 ? Math.log(r.C_t_optional) : NaN,
  );
  const lnE = rows.map((r) =>
    Number.isFinite(r.E_t_optional) && r.E_t_optional > 0 ? Math.log(r.E_t_optional) : NaN,
  );

  // Model 1: ln g_A = b0 + b1 ln A
  const X1 = lnA.map((v) => [1, v]);
  const m1 = ols(y, X1);
  const b0 = m1.beta[0];
  const b1 = m1.beta[1];
  const seB1 = m1.se[1];

  const mHat = 1 + b1;
  const mCiLow = 1 + (b1 - 1.96 * seB1);
  const mCiHigh = 1 + (b1 + 1.96 * seB1);
  const KHat = Math.exp(b0);

  let regime;
  if (mCiLow > 1) {
    regime = "singular_regime_supported";
  } else if (mCiHigh < 1) {
    regime = "sub_singular_regime_supported";
  } else {
    regime = "boundary_inconclusive";
  }

  const last = rows[rows.length - 1];
  let tMonths = null;
  let impliedDate = null;
  if (mHat > 1 && KHat > 0) {
    const num = Math.pow(last.A_t, 1 - mHat);
    const den = (mHat - 1) * KHat;
    if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
      tMonths = num / den;
      if (Number.isFinite(tMonths) && tMonths > 0 && tMonths < 1200) {
        impliedDate = addMonths(last.date, Math.round(tMonths));
      }
    }
  }

  // Model 2 (optional control): ln g_A = b0 + b1 ln A + b2 ln L_H
  const rows2 = rows.filter((r, i) => Number.isFinite(lnLH[i]));
  let m2 = null;
  let m2Error = null;
  if (rows2.length >= 24) {
    try {
      const y2 = rows2.map((r) => Math.log(r.g_A_t));
      const X2 = rows2.map((r) => [1, Math.log(r.A_t), Math.log(r.L_H_t)]);
      m2 = ols(y2, X2);
    } catch (err) {
      m2 = null;
      m2Error = err && err.message ? err.message : "model2_failed";
    }
  }

  // Model 3 (full controls): ln g_A = b0 + b1 ln A + b2 ln L_H + b3 ln L_AI + b4 ln C + b5 ln E
  const rows3 = rows.filter(
    (r, i) =>
      Number.isFinite(lnLH[i]) &&
      Number.isFinite(lnLAI[i]) &&
      Number.isFinite(lnC[i]) &&
      Number.isFinite(lnE[i]),
  );
  let m3 = null;
  let m3Error = null;
  if (rows3.length >= 24) {
    try {
      const y3 = rows3.map((r) => Math.log(r.g_A_t));
      const X3 = rows3.map((r) => [
        1,
        Math.log(r.A_t),
        Math.log(r.L_H_t),
        Math.log(r.L_AI_t),
        Math.log(r.C_t_optional),
        Math.log(r.E_t_optional),
      ]);
      m3 = ols(y3, X3);
    } catch (err) {
      m3 = null;
      m3Error = err && err.message ? err.message : "model3_failed";
    }
  }

  // Model 4 (two-stage):
  // Stage 1: ln(L_AI_t) = a0 + a1*ln(A_t) + u_t
  // Stage 2: ln(g_A_t) = b0 + b1*ln(A_t) + b2*ln(L_H_t + L_AI_hat_t) + b3*ln(C_t) + b4*ln(E_t) + e_t
  let m4 = null;
  let m4Error = null;
  let stage1 = null;
  try {
    const rows4s1 = rows.filter(
      (r) =>
        Number.isFinite(r.A_t) &&
        r.A_t > 0 &&
        Number.isFinite(r.L_AI_t) &&
        r.L_AI_t > 0,
    );
    if (rows4s1.length < 24) {
      throw new Error("insufficient_rows_stage1");
    }

    const yS1 = rows4s1.map((r) => Math.log(r.L_AI_t));
    const XS1 = rows4s1.map((r) => [1, Math.log(r.A_t)]);
    const fitS1 = ols(yS1, XS1);
    const a0 = fitS1.beta[0];
    const a1 = fitS1.beta[1];
    const thetaHat = Math.exp(a0);

    stage1 = {
      equation: "ln(L_AI_t) = a0 + a1*ln(A_t) + u_t",
      coefficients: {
        a0: toNum(a0, 8),
        a1: toNum(a1, 8),
      },
      std_error: {
        a0: toNum(fitS1.se[0], 8),
        a1: toNum(fitS1.se[1], 8),
      },
      r2: toNum(fitS1.r2, 6),
      implied: {
        theta_hat: toNum(thetaHat, 10),
        psi_hat: toNum(a1, 8),
      },
      n: fitS1.n,
    };

    const rows4s2 = rows.filter(
      (r) =>
        Number.isFinite(r.g_A_t) &&
        r.g_A_t > 0 &&
        Number.isFinite(r.A_t) &&
        r.A_t > 0 &&
        Number.isFinite(r.L_H_t) &&
        r.L_H_t > 0 &&
        Number.isFinite(r.C_t_optional) &&
        r.C_t_optional > 0 &&
        Number.isFinite(r.E_t_optional) &&
        r.E_t_optional > 0,
    );
    if (rows4s2.length < 24) {
      throw new Error("insufficient_rows_stage2");
    }

    const yS2 = rows4s2.map((r) => Math.log(r.g_A_t));
    const XS2 = rows4s2.map((r) => {
      const lnA = Math.log(r.A_t);
      const lAIHat = Math.exp(a0 + a1 * lnA);
      const lnLHplusLAIhat = Math.log(r.L_H_t + lAIHat);
      const lnC = Math.log(r.C_t_optional);
      const lnE = Math.log(r.E_t_optional);
      return [1, lnA, lnLHplusLAIhat, lnC, lnE];
    });
    const fitS2 = ols(yS2, XS2);
    m4 = {
      equation:
        "ln(g_A_t) = b0 + b1*ln(A_t) + b2*ln(L_H_t + L_AI_hat_t) + b3*ln(C_t_optional) + b4*ln(E_t_optional) + e_t",
      coefficients: {
        b0: toNum(fitS2.beta[0], 8),
        b1: toNum(fitS2.beta[1], 8),
        b2: toNum(fitS2.beta[2], 8),
        b3: toNum(fitS2.beta[3], 8),
        b4: toNum(fitS2.beta[4], 8),
      },
      std_error: {
        b0: toNum(fitS2.se[0], 8),
        b1: toNum(fitS2.se[1], 8),
        b2: toNum(fitS2.se[2], 8),
        b3: toNum(fitS2.se[3], 8),
        b4: toNum(fitS2.se[4], 8),
      },
      r2: toNum(fitS2.r2, 6),
      implied_m_hat_from_b1: toNum(1 + fitS2.beta[1], 8),
      implied_m_95ci_from_b1: [
        toNum(1 + (fitS2.beta[1] - 1.96 * fitS2.se[1]), 8),
        toNum(1 + (fitS2.beta[1] + 1.96 * fitS2.se[1]), 8),
      ],
      n: fitS2.n,
    };
  } catch (err) {
    m4 = null;
    m4Error = err && err.message ? err.message : "model4_failed";
  }

  const result = {
    input_file: inFile,
    sample: {
      n_model1: m1.n,
      n_model2: m2 ? m2.n : 0,
      n_model3: m3 ? m3.n : 0,
      n_model4_stage1: stage1 ? stage1.n : 0,
      n_model4_stage2: m4 ? m4.n : 0,
      start_date: rows[0].date,
      end_date: last.date,
    },
    model1_ln_g_on_ln_A: {
      equation: "ln(g_A_t) = b0 + b1*ln(A_t) + e_t",
      coefficients: {
        b0: toNum(b0, 8),
        b1: toNum(b1, 8),
      },
      std_error: {
        b0: toNum(m1.se[0], 8),
        b1: toNum(m1.se[1], 8),
      },
      r2: toNum(m1.r2, 6),
      implied: {
        K_hat: toNum(KHat, 10),
        m_hat: toNum(mHat, 8),
        m_95ci: [toNum(mCiLow, 8), toNum(mCiHigh, 8)],
        regime,
        implied_time_to_singularity_months: toNum(tMonths, 4),
        implied_singularity_date_if_applicable: impliedDate,
      },
    },
    model2_ln_g_on_ln_A_ln_LH: m2
      ? {
          equation: "ln(g_A_t) = b0 + b1*ln(A_t) + b2*ln(L_H_t) + e_t",
          coefficients: {
            b0: toNum(m2.beta[0], 8),
            b1: toNum(m2.beta[1], 8),
            b2: toNum(m2.beta[2], 8),
          },
          std_error: {
            b0: toNum(m2.se[0], 8),
            b1: toNum(m2.se[1], 8),
            b2: toNum(m2.se[2], 8),
          },
          r2: toNum(m2.r2, 6),
        }
      : m2Error
      ? { skipped: true, reason: m2Error }
      : null,
    model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E: m3
      ? {
          equation:
            "ln(g_A_t) = b0 + b1*ln(A_t) + b2*ln(L_H_t) + b3*ln(L_AI_t) + b4*ln(C_t_optional) + b5*ln(E_t_optional) + e_t",
          coefficients: {
            b0: toNum(m3.beta[0], 8),
            b1: toNum(m3.beta[1], 8),
            b2: toNum(m3.beta[2], 8),
            b3: toNum(m3.beta[3], 8),
            b4: toNum(m3.beta[4], 8),
            b5: toNum(m3.beta[5], 8),
          },
          std_error: {
            b0: toNum(m3.se[0], 8),
            b1: toNum(m3.se[1], 8),
            b2: toNum(m3.se[2], 8),
            b3: toNum(m3.se[3], 8),
            b4: toNum(m3.se[4], 8),
            b5: toNum(m3.se[5], 8),
          },
          r2: toNum(m3.r2, 6),
          implied_m_hat_from_b1: toNum(1 + m3.beta[1], 8),
          implied_m_95ci_from_b1: [
            toNum(1 + (m3.beta[1] - 1.96 * m3.se[1]), 8),
            toNum(1 + (m3.beta[1] + 1.96 * m3.se[1]), 8),
          ],
        }
      : m3Error
      ? { skipped: true, reason: m3Error }
      : null,
    model4_two_stage_LAI_then_main:
      stage1 && m4
        ? {
            stage1_lai_on_a: stage1,
            stage2_main_with_lai_hat: m4,
          }
        : {
            skipped: true,
            reason: m4Error || "stage1_or_stage2_missing",
          },
    notes: [
      "g_A_t is computed from log differences in monthly A_t.",
      "Time-to-singularity is only reported when m_hat > 1 and finite.",
      "This is a reduced-form estimation around the large-A approximation.",
      "Model 4 implements the requested two-stage workflow for L_AI_t.",
    ],
  };

  const md = [
    "# Singularity Estimation Summary",
    "",
    `- Input: \`${inFile}\``,
    `- Sample: ${result.sample.start_date} to ${result.sample.end_date} (n=${result.sample.n_model1})`,
    "",
    "## Model 1",
    "- Equation: `ln(g_A_t) = b0 + b1 ln(A_t) + e_t`",
    `- b0 = ${result.model1_ln_g_on_ln_A.coefficients.b0} (se ${result.model1_ln_g_on_ln_A.std_error.b0})`,
    `- b1 = ${result.model1_ln_g_on_ln_A.coefficients.b1} (se ${result.model1_ln_g_on_ln_A.std_error.b1})`,
    `- R2 = ${result.model1_ln_g_on_ln_A.r2}`,
    "",
    "### Implied Nonlinearity",
    `- K_hat = ${result.model1_ln_g_on_ln_A.implied.K_hat}`,
    `- m_hat = ${result.model1_ln_g_on_ln_A.implied.m_hat}`,
    `- m 95% CI = [${result.model1_ln_g_on_ln_A.implied.m_95ci[0]}, ${result.model1_ln_g_on_ln_A.implied.m_95ci[1]}]`,
    `- Regime = ${result.model1_ln_g_on_ln_A.implied.regime}`,
    `- Implied time-to-singularity (months) = ${result.model1_ln_g_on_ln_A.implied.implied_time_to_singularity_months}`,
    `- Implied singularity date (if applicable) = ${result.model1_ln_g_on_ln_A.implied.implied_singularity_date_if_applicable}`,
    "",
    "## Model 2 (Control with L_H)",
    result.model2_ln_g_on_ln_A_ln_LH &&
    !result.model2_ln_g_on_ln_A_ln_LH.skipped
      ? `- b1(lnA) = ${result.model2_ln_g_on_ln_A_ln_LH.coefficients.b1}, b2(lnL_H) = ${result.model2_ln_g_on_ln_A_ln_LH.coefficients.b2}, R2 = ${result.model2_ln_g_on_ln_A_ln_LH.r2}`
      : result.model2_ln_g_on_ln_A_ln_LH &&
        result.model2_ln_g_on_ln_A_ln_LH.skipped
      ? `- Skipped: ${result.model2_ln_g_on_ln_A_ln_LH.reason}`
      : "- Not estimated (insufficient valid L_H observations).",
    "",
    "## Model 3 (Control with L_H, L_AI, C, E)",
    result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E &&
    !result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E.skipped
      ? `- b1(lnA) = ${result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E.coefficients.b1}, R2 = ${result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E.r2}, implied m = ${result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E.implied_m_hat_from_b1}, m95CI = [${result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E.implied_m_95ci_from_b1[0]}, ${result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E.implied_m_95ci_from_b1[1]}]`
      : result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E &&
        result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E.skipped
      ? `- Skipped: ${result.model3_ln_g_on_ln_A_ln_LH_ln_LAI_ln_C_ln_E.reason}`
      : "- Not estimated (insufficient valid rows for optional controls).",
    "",
    "## Model 4 (Two-Stage: L_AI then Main)",
    result.model4_two_stage_LAI_then_main &&
    !result.model4_two_stage_LAI_then_main.skipped
      ? `- Stage1: a1(psi_hat) = ${result.model4_two_stage_LAI_then_main.stage1_lai_on_a.implied.psi_hat}, theta_hat = ${result.model4_two_stage_LAI_then_main.stage1_lai_on_a.implied.theta_hat}, R2 = ${result.model4_two_stage_LAI_then_main.stage1_lai_on_a.r2}`
      : `- Skipped: ${result.model4_two_stage_LAI_then_main.reason}`,
    result.model4_two_stage_LAI_then_main &&
    !result.model4_two_stage_LAI_then_main.skipped
      ? `- Stage2: b1(lnA) = ${result.model4_two_stage_LAI_then_main.stage2_main_with_lai_hat.coefficients.b1}, R2 = ${result.model4_two_stage_LAI_then_main.stage2_main_with_lai_hat.r2}, implied m = ${result.model4_two_stage_LAI_then_main.stage2_main_with_lai_hat.implied_m_hat_from_b1}, m95CI = [${result.model4_two_stage_LAI_then_main.stage2_main_with_lai_hat.implied_m_95ci_from_b1[0]}, ${result.model4_two_stage_LAI_then_main.stage2_main_with_lai_hat.implied_m_95ci_from_b1[1]}]`
      : "",
    "",
  ].join("\n");

  await ensureDirForFile(outJson);
  await fs.writeFile(outJson, JSON.stringify(result, null, 2) + "\n", "utf8");
  await fs.writeFile(outMd, md + "\n", "utf8");

  console.log(`Wrote: ${outJson}`);
  console.log(`Wrote: ${outMd}`);
  console.log(
    `Result: m_hat=${result.model1_ln_g_on_ln_A.implied.m_hat}, regime=${result.model1_ln_g_on_ln_A.implied.regime}`,
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
