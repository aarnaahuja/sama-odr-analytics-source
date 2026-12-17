// Real figures from Samay (pulled 14 Dec 2026). Every number here comes straight from samay-data-2026.json.
import raw from "./samay-data-2026.json";
import closure from "./samay-2026-closure.json";
import { MONTHS_IN, Period } from "./data";

export const SAMAY = raw;
export const AS_OF = "14 Dec 2026";
export const AWARD_NOTE = "Cases at notice stage 5 (award)";
export const MED_SETTLED_NOTE = "Samay status “Settled” for mediation cases, 2026 to 14 Dec (newer pull).";
const T26 = raw.totals["2026"], T25 = raw.totals["2025"];
const M = raw.monthly_2026;

/** Totals for the selected period, summed from Samay's monthly counts (Dec runs to the 14th). */
export function realFor(period: Period) {
  const n = MONTHS_IN[period];
  const months = M.slice(12 - n);
  const s = (k: "filed" | "arbitration" | "mediation_derived" | "settled_filter_incl_awards_of_that_months_filings") => months.reduce((a, m) => a + m[k], 0);
  const full = period === "12m";
  return {
    n, months, full,
    filed: s("filed"), arb: s("arbitration"), med: s("mediation_derived"), settledFilter: s("settled_filter_incl_awards_of_that_months_filings"),
    awardsArb: full ? T26.awards_arbitration_stage5 : null, settledMed: full ? T26.settled_mediation_derived : null,
    prev: full ? T25 : null,
    label: full ? "2026 to 14 Dec" : n === 1 ? "1–14 Dec 2026" : months[0].month + "–Dec 2026 (Dec to 14th)",
  };
}
/** Monthly series for line/area charts (at least 3 months; there is no daily data). */
export function realMonths(period: Period) {
  const n = Math.max(3, MONTHS_IN[period]);
  return M.slice(12 - n);
}

const ST = raw.status_2026;
export const NO_STATUS = ST.arbitration["Other or blank (derived)"] + ST.mediation_derived["Other or blank"];
export const STATUS = [
  { k: "Neutrals Needs to be Assigned", label: "Awaiting a neutral", v: ST.all_types["Neutrals Needs to be Assigned"], arb: ST.arbitration["Neutrals Needs to be Assigned"], med: ST.mediation_derived["Neutrals Needs to be Assigned"], explain: "Samay status “Neutrals Needs to be Assigned”: registered, but no mediator or arbitrator assigned yet." },
  { k: "none", label: "No listed status", v: NO_STATUS, arb: ST.arbitration["Other or blank (derived)"], med: ST.mediation_derived["Other or blank"], explain: "Cases with no status, or a status outside the five listed. Derived by subtraction in the Samay pull." },
  { k: "Close No Settlement", label: "Closed, no settlement", v: ST.all_types["Close No Settlement"], arb: ST.arbitration["Close No Settlement"], med: ST.mediation_derived["Close No Settlement"], explain: "Samay status “Close No Settlement”." },
  { k: "Consented", label: "Consented", v: ST.all_types["Consented"], arb: ST.arbitration["Consented"], med: ST.mediation_derived["Consented"], explain: "Samay status “Consented”: both sides agreed." },
  { k: "Closed No Consent", label: "Closed, no consent", v: ST.all_types["Closed No Consent"], arb: ST.arbitration["Closed No Consent"], med: ST.mediation_derived["Closed No Consent"], explain: "Samay status “Closed No Consent”." },
  { k: "Hold", label: "On hold", v: ST.all_types["Hold"], arb: ST.arbitration["Hold"], med: ST.mediation_derived["Hold"], explain: "Samay status “Hold”." },
];

const PF = raw.product_families_2026 as Record<string, number>;
const plain = (k: string) => k.startsWith("Credit cards") ? "Credit cards" : k.startsWith("Vehicle") ? "Vehicle loans" : k.startsWith("Personal") ? "Personal loans" : k.startsWith("Property") ? "Property & home loans" : "Unmapped or other";
export const PRODUCTS = Object.entries(PF).map(([k, v]) => ({ raw: k, label: plain(k), v, unmapped: k.startsWith("Unmapped") }));
export const TOTAL_2026 = T26.all;
export const TOTALS = { y2026: T26, y2025: T25 };

// ---- per dispute type (arbitration / mediation) ----
import type { Kind } from "./kind";
import { medSettledIn } from "./Real12";
export const MOVED_NOTE = "Cases that moved from mediation to arbitration aren't separated in this data yet";
const MK = { arbitration: "arbitration", mediation: "mediation_derived" } as const;
/** Real figures for one dispute type. Status, awards / settled and Consented exist for the full year only. For arbitration, "settled" holds awards (notice stage 5). */
export function realKind(kind: Kind, period: Period) {
  const n = MONTHS_IN[period];
  const months = M.slice(12 - n);
  const key = MK[kind];
  const cases = months.reduce((a, m) => a + m[key], 0);
  // mediation statuses come from the newer pull (same file as the settlement card), arbitration from the first pull
  const mn = (k: string) => (closure.med as Record<string, number[]>)[k].reduce((a, b) => a + b, 0);
  const st = kind === "arbitration" ? ST.arbitration : { ...ST.mediation_derived, "Neutrals Needs to be Assigned": mn("Neutrals Needs to be Assigned"), "Consented": mn("Consented"), "Close No Settlement": mn("Close No Settlement"), "Closed No Consent": mn("Closed No Consent"), "Hold": mn("Hold") };
  const yearCases = kind === "arbitration" ? T26.arbitration : T26.mediation_derived;
  const blank = kind === "arbitration" ? ST.arbitration["Other or blank (derived)"] : yearCases - st["Neutrals Needs to be Assigned"] - st["Consented"] - st["Close No Settlement"] - st["Closed No Consent"] - st["Hold"];
  return {
    full: period === "12m", cases, yearCases,
    prev: period === "12m" ? (kind === "arbitration" ? T25.arbitration : T25.mediation_derived) : null,
    settled: kind === "arbitration" ? T26.awards_arbitration_stage5 : medSettledIn("12m"),
    status: [
      { label: "Awaiting a neutral", v: st["Neutrals Needs to be Assigned"], explain: STATUS[0].explain },
      { label: "No listed status", v: blank, explain: STATUS[1].explain },
      { label: "Closed, no settlement", v: st["Close No Settlement"], explain: STATUS[2].explain },
      { label: "Consented", v: st["Consented"], explain: STATUS[3].explain },
      { label: "Closed, no consent", v: st["Closed No Consent"], explain: STATUS[4].explain },
      { label: "On hold", v: st["Hold"], explain: STATUS[5].explain },
    ],
    months: M.slice(12 - Math.max(3, n)).map((m) => ({ month: m.month, v: m[key] })),
    label: period === "12m" ? "2026 to 14 Dec" : n === 1 ? "1–14 Dec 2026" : months[0].month + "–Dec 2026",
  };
}

