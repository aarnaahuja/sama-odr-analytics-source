// EVERY NUMBER IN THIS FILE IS EXAMPLE DATA, made up to show how a Sama ODR analytics view could look.
// (Exception: the heatmap rows and its "By month" counts come from real Samay dispute types, see heat() below.)
import { OTHER, typeRows } from "./dtypes";
import type { Kind } from "./kind";
// Replace these figures with real ones (or a live feed) and the whole dashboard updates itself.

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/** States & UTs (names match src/india.json). w = relative dispute volume, lang = main regional language. */
export type State = { name: string; w: number; lang: string; north?: boolean };
export const STATES: State[] = [
  { name: "Maharashtra", w: 210, lang: "Marathi" },
  { name: "Karnataka", w: 165, lang: "Kannada" },
  { name: "Delhi", w: 150, lang: "Hindi", north: true },
  { name: "Tamil Nadu", w: 120, lang: "Tamil" },
  { name: "Uttar Pradesh", w: 115, lang: "Hindi", north: true },
  { name: "Gujarat", w: 85, lang: "Gujarati" },
  { name: "Telangana", w: 82, lang: "Telugu" },
  { name: "West Bengal", w: 70, lang: "Bengali" },
  { name: "Rajasthan", w: 48, lang: "Hindi", north: true },
  { name: "Kerala", w: 45, lang: "Malayalam" },
  { name: "Haryana", w: 44, lang: "Hindi", north: true },
  { name: "Madhya Pradesh", w: 40, lang: "Hindi", north: true },
  { name: "Andhra Pradesh", w: 38, lang: "Telugu" },
  { name: "Punjab", w: 26, lang: "Hindi", north: true },
  { name: "Bihar", w: 24, lang: "Hindi", north: true },
  { name: "Odisha", w: 20, lang: "Hindi" },
  { name: "Assam", w: 14, lang: "Bengali" },
  { name: "Jharkhand", w: 12, lang: "Hindi", north: true },
  { name: "Chhattisgarh", w: 11, lang: "Hindi", north: true },
  { name: "Uttarakhand", w: 9, lang: "Hindi", north: true },
  { name: "Goa", w: 8, lang: "Marathi" },
  { name: "Jammu & Kashmir", w: 7, lang: "Hindi", north: true },
  { name: "Himachal Pradesh", w: 6, lang: "Hindi", north: true },
  { name: "Chandigarh", w: 5, lang: "Hindi", north: true },
  { name: "Puducherry", w: 3, lang: "Tamil" },
  { name: "Tripura", w: 3, lang: "Bengali" },
  { name: "Meghalaya", w: 2, lang: "English" },
  { name: "Manipur", w: 2, lang: "English" },
  { name: "Nagaland", w: 1.5, lang: "English" },
  { name: "Dadra & Nagar Haveli", w: 1.2, lang: "Gujarati" },
  { name: "Daman & Diu", w: 1, lang: "Gujarati" },
  { name: "Mizoram", w: 1, lang: "English" },
  { name: "Sikkim", w: 1, lang: "English" },
  { name: "Arunachal Pradesh", w: 1, lang: "English" },
  { name: "Ladakh", w: 0.6, lang: "Hindi", north: true },
  { name: "Andaman & Nicobar", w: 0.6, lang: "Hindi" },
  { name: "Lakshadweep", w: 0.2, lang: "Malayalam" },
];
/** The eight states shown in the heatmap columns. */
export const TOP8 = ["Maharashtra", "Karnataka", "Delhi", "Tamil Nadu", "Uttar Pradesh", "Gujarat", "Telangana", "West Bengal"];
export const SHORT_STATE: Record<string, string> = { Delhi: "Delhi NCR", "Uttar Pradesh": "Uttar Pradesh" };
export const stateLabel = (n: string) => SHORT_STATE[n] ?? n;

export type Group = "credit" | "digital" | "fees";
export const GROUPS: { value: Group | "all"; label: string }[] = [
  { value: "all", label: "All disputes" },
  { value: "credit", label: "Credit & loans" },
  { value: "digital", label: "Digital payments" },
  { value: "fees", label: "Fees & insurance" },
];
// aff = how strongly each type shows up in TOP8 states (same order), rest = everywhere else.
// season = month-by-month pull (Jan..Dec), e.g. BNPL and UPI spike in the Oct-Nov festive season.
export type DType = { name: string; short: string; w: number; avg: number; group: Group; aff: number[]; rest: number; season: number[] };
export const TYPES: DType[] = [
  { name: "UPI & digital payment failures", short: "UPI & digital payments", w: 22, avg: 18500, group: "digital", aff: [1.35, 1.7, 1.1, 0.85, 0.55, 1.0, 1.35, 0.65], rest: 0.8, season: [0.95, 0.9, 1, 0.95, 1, 0.95, 1, 1.05, 1.05, 1.3, 1.35, 1.1] },
  { name: "Personal & microfinance loans", short: "Personal & microfinance loans", w: 17, avg: 145000, group: "credit", aff: [0.75, 0.65, 0.55, 1.55, 1.8, 0.8, 0.9, 1.45], rest: 1.25, season: [1.05, 1, 1.15, 1.05, 1, 1, 1.05, 1, 1, 0.95, 0.9, 0.95] },
  { name: "Credit card & BNPL billing", short: "Credit card & BNPL billing", w: 15, avg: 62000, group: "credit", aff: [1.45, 1.2, 1.7, 0.75, 0.5, 0.95, 1.0, 0.55], rest: 0.6, season: [1.15, 0.95, 0.95, 0.9, 0.9, 0.9, 0.95, 1, 1, 1.25, 1.45, 1.3] },
  { name: "Unauthorized account debits", short: "Unauthorized account debits", w: 13, avg: 48000, group: "digital", aff: [1.1, 1.25, 1.35, 0.9, 0.85, 1.0, 1.15, 0.85], rest: 0.95, season: [1, 1, 1, 1, 1, 1, 1, 1.05, 1.05, 1.15, 1.15, 1.05] },
  { name: "Insurance claim denials", short: "Insurance claim denials", w: 9, avg: 285000, group: "fees", aff: [1.0, 0.75, 0.85, 1.25, 1.1, 1.6, 0.8, 1.05], rest: 1.0, season: [0.95, 0.95, 1.1, 1, 1, 1.05, 1.15, 1.1, 1.05, 0.95, 0.9, 0.95] },
  { name: "Hidden fees & foreclosure charges", short: "Hidden fees & foreclosure", w: 9, avg: 24000, group: "fees", aff: [1.05, 0.9, 1.15, 1.0, 0.95, 1.1, 0.95, 1.0], rest: 1.0, season: [1, 1, 1.25, 1.1, 1, 1, 1, 1, 1, 0.95, 0.95, 0.95] },
  { name: "Loan restructuring & recovery", short: "Loan restructuring & recovery", w: 8, avg: 320000, group: "credit", aff: [1.1, 0.75, 0.8, 1.2, 1.45, 1.35, 0.85, 1.0], rest: 1.15, season: [1, 1, 1.2, 1.05, 1, 1, 1, 0.95, 1, 0.95, 0.95, 1] },
  { name: "ATM & cash withdrawal failures", short: "ATM & cash failures", w: 7, avg: 9500, group: "digital", aff: [0.65, 0.55, 0.75, 1.0, 1.7, 0.9, 0.85, 1.55], rest: 1.3, season: [1, 1, 1, 1.05, 1.1, 1.1, 1, 1, 1, 1.05, 1, 0.95] },
];

/** How disputes move through the stages, per kind of dispute (example ratios). */
export type Ratios = { refer: number; preRes: number; preWd: number; medRes: number; medWd: number; arbRes: number; arbWd: number };
const RATIOS: Record<Group | "all", Ratios> = {
  all: { refer: 0.78, preRes: 0.3, preWd: 0.04, medRes: 0.52, medWd: 0.08, arbRes: 0.62, arbWd: 0.05 },
  credit: { refer: 0.82, preRes: 0.22, preWd: 0.03, medRes: 0.48, medWd: 0.07, arbRes: 0.64, arbWd: 0.04 },
  digital: { refer: 0.74, preRes: 0.4, preWd: 0.05, medRes: 0.56, medWd: 0.09, arbRes: 0.58, arbWd: 0.06 },
  fees: { refer: 0.79, preRes: 0.27, preWd: 0.04, medRes: 0.53, medWd: 0.08, arbRes: 0.63, arbWd: 0.05 },
};

export const STAGES = ["Pre-mediation", "Mediation", "Arbitration"];
export const MEDIAN_DAYS = [7, 18, 41];
export const AVG_DAYS = [9, 24, 52];
export const TARGET_DAYS = [10, 30, 60]; // example service-level targets
export const SLA_BREACH = [0.06, 0.12, 0.21]; // example share of disputes that ran past each target

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// 2026, all of India: steady adoption, March financial-year-end bump, festive Oct-Nov spike, December easing.
export const FILED_BY_MONTH = [420, 395, 488, 452, 470, 445, 498, 532, 556, 668, 702, 640];
const FILED_DEC_2025 = 392;

export type Period = "30d" | "3m" | "6m" | "12m";
export const PERIODS: { value: Period; label: string }[] = [
  { value: "30d", label: "30D" }, { value: "3m", label: "3M" }, { value: "6m", label: "6M" }, { value: "12m", label: "12M" },
];
export const MONTHS_IN: Record<Period, number> = { "30d": 1, "3m": 3, "6m": 6, "12m": 12 };

export const REGISTERED_BFIS = 64; // example: banks / NBFCs / fintechs that disputes were filed against

/** Whole-number split that follows weights and adds back up to the total. */
export function split(total: number, weights: number[]): number[] {
  const s = sum(weights) || 1;
  const raw = weights.map((w) => (total * w) / s);
  const out = raw.map(Math.floor);
  let left = total - sum(out);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0 && order.length; k = (k + 1) % order.length, left--) out[order[k][1]]++;
  return out;
}

// ---- the joint model: type x state x month ----
const aff = (t: number, s: number) => { const i = TOP8.indexOf(STATES[s].name); return i >= 0 ? TYPES[t].aff[i] : TYPES[t].rest; };
const J = TYPES.map((_, t) => STATES.map((st, s) => st.w * aff(t, s)));
const JR = J.map(sum);
const stateGivenType = (t: number, s: number) => J[t][s] / JR[t];
const typeFrac = (t: number, m: number) => { const w = TYPES.map((x) => x.w * x.season[m]); return w[t] / sum(w); };
const sIdx = (name: string | null) => (name ? STATES.findIndex((s) => s.name === name) : -1);
const tIdx = (name: string | null) => (name ? TYPES.findIndex((t) => t.name === name) : -1);
/** Expected disputes for one type (or all), one state (or all), one month. */
export function cell(t: number | null, s: number | null, m: number) {
  const ts = t == null ? TYPES.map((_, i) => i) : [t];
  return sum(ts.map((i) => FILED_BY_MONTH[m] * typeFrac(i, m) * (s == null ? 1 : stateGivenType(i, s))));
}

export type Filters = { period: Period; province: string | null; type: string | null };
const tOf = (f: Filters) => (tIdx(f.type) >= 0 ? tIdx(f.type) : null);
const sOf = (f: Filters) => (sIdx(f.province) >= 0 ? sIdx(f.province) : null);
const monthsOf = (n: number) => Array.from({ length: n }, (_, i) => 12 - n + i);

export function stages(registered: number, r: Ratios) {
  const referred = Math.round(registered * r.refer);
  const notReferred = registered - referred;
  const preRes = Math.round(referred * r.preRes);
  const preWd = Math.round(referred * r.preWd);
  const toMed = referred - preRes - preWd;
  const medRes = Math.round(toMed * r.medRes);
  const medWd = Math.round(toMed * r.medWd);
  const toArb = toMed - medRes - medWd;
  const arbRes = Math.round(toArb * r.arbRes);
  const arbWd = Math.round(toArb * r.arbWd);
  const inProgress = toArb - arbRes - arbWd;
  return { registered, referred, notReferred, preRes, preWd, toMed, medRes, medWd, toArb, arbRes, arbWd, inProgress, resolved: preRes + medRes + arbRes, withdrawn: preWd + medWd + arbWd };
}
export type Stages = ReturnType<typeof stages>;
export const ratiosFor = (type: string | null, group: Group | "all" = "all"): Ratios => (type ? RATIOS[TYPES[tIdx(type)]?.group ?? "all"] : RATIOS[group]);
const better = (r: Ratios): Ratios => ({ ...r, preRes: r.preRes * 0.9, medRes: r.medRes * 0.95, arbRes: r.arbRes * 0.97 });

export function build(f: Filters) {
  const n = MONTHS_IN[f.period];
  const t = tOf(f), s = sOf(f);
  const filedM = FILED_BY_MONTH.map((_, m) => cell(t, s, m));
  const registered = Math.round(sum(monthsOf(n).map((m) => filedM[m])));
  const prevRegistered = Math.round(f.period === "12m" ? registered * 0.79 : sum(monthsOf(2 * n).slice(0, n).map((m) => filedM[m])));
  const r = ratiosFor(f.type);
  const st = stages(registered, r);
  const prev = stages(prevRegistered, better(r));

  const typesInScope = TYPES.map((x, i) => ({ x, i })).filter(({ i }) => t == null || i === t);
  const types = typesInScope.map(({ x, i }) => { const c = Math.round(sum(monthsOf(n).map((m) => cell(i, s, m)))); return { ...x, count: c, claim: c * x.avg }; });
  const typesAll = TYPES.map((x, i) => { const c = Math.round(sum(monthsOf(n).map((m) => cell(i, s, m)))); return { ...x, count: c, claim: c * x.avg }; });
  const claimValue = sum(types.map((x) => x.claim));
  const prevClaim = Math.round(claimValue * (prevRegistered / (registered || 1)) * 0.95);

  // resolutions lag filings by roughly a month
  const resFrac = st.resolved / (registered || 1);
  const prevFiled = (m: number) => (m === 0 ? FILED_DEC_2025 * (filedM[0] / FILED_BY_MONTH[0]) : filedM[m - 1]);
  const resolvedM = filedM.map((v, m) => resFrac * 1.06 * (0.6 * prevFiled(m) + 0.4 * v));
  let series: { label: string; filed: number; resolved: number }[];
  if (f.period === "30d") {
    const dw = Array.from({ length: 31 }, (_, i) => { const dow = (i + 2) % 7; return 10 + Math.sin(i / 2.3) * 1.6 + Math.cos(i * 1.7) * 1.2 + (dow === 5 || dow === 6 ? -3.6 : 0) - (i > 23 ? 2.2 : 0); });
    const fd = split(Math.round(filedM[11]), dw), rd = split(Math.round(resolvedM[11]), dw.map((w, i) => w + Math.sin(i / 1.4)));
    series = fd.map((v, i) => ({ label: "Dec " + (i + 1), filed: v, resolved: rd[i] }));
  } else {
    series = MONTHS.map((m, i) => ({ label: m, filed: Math.round(filedM[i]), resolved: Math.round(resolvedM[i]) })).slice(12 - n);
  }
  return { ...st, prev, claimValue, prevClaim, types, typesAll, series };
}
export type Model = ReturnType<typeof build>;

/** Flow model for one breakdown group, within the current filters. */
export function buildFlow(f: Filters, group: Group | "all") {
  const n = MONTHS_IN[f.period];
  const s = sOf(f);
  const ts = TYPES.map((_, i) => i).filter((i) => (tIdx(f.type) >= 0 ? TYPES[i].name === f.type : group === "all" || TYPES[i].group === group));
  const per = ts.map((i) => sum(monthsOf(n).map((m) => cell(i, s, m))));
  const registered = Math.round(sum(per));
  const avgClaim = sum(ts.map((i, k) => per[k] * TYPES[i].avg)) / (sum(per) || 1);
  const r = ratiosFor(f.type, tIdx(f.type) >= 0 ? "all" : group);
  return { s: stages(registered, r), prev: stages(Math.round(registered * (f.period === "12m" ? 0.79 : 0.9)), better(r)), avgClaim };
}

/** State values for the map (follows period and dispute type, not the state filter). */
export function stateValues(f: Filters) {
  const n = MONTHS_IN[f.period];
  const t = tOf(f);
  const r = ratiosFor(f.type);
  const base = stages(1000, r).resolved / 1000;
  return STATES.map((st, i) => {
    const filed = Math.round(sum(monthsOf(n).map((m) => cell(t, i, m))));
    const rate = Math.min(0.92, base * (0.86 + (((i * 7) % 9) / 30) + (TOP8.includes(st.name) ? 0.04 : 0)));
    return { name: st.name, filed, resolved: Math.round(filed * rate), rate: filed ? Math.round(filed * rate) / filed : 0 };
  });
}

/** Heatmap rows: the top 8 real Samay dispute types ("Unspecified" is a placeholder, so it is skipped) (by 2026 case volume) for the selected tab, using the dashboard's merged names.
 *  "By month" = REAL Samay case counts per type, all India, cases created 1 Jan to 14 Dec 2026 (types-2026.json).
 *  "By state" = EXAMPLE values: Samay's state split is pending. Each type's real 2026 volume is spread over states with example weights. */
export const HEAT_ROWS = 8;
const unit = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };
const STATE_W = sum(STATES.map((s) => s.w));
export function heat(f: Filters, mode: "state" | "month", kind: Kind) {
  const top = typeRows(kind).filter((r) => r.key !== OTHER && r.name !== "Unspecified").slice(0, HEAT_ROWS);
  const n = MONTHS_IN[f.period];
  const base = { rows: top.map((r) => r.name), rowFull: top.map((r) => r.name), code: top.map((r) => r.code), parts: top.map((r) => r.parts ?? []) };
  if (mode === "state") {
    let cols = [...TOP8];
    // a selected state outside the top 8 joins as a temporary ninth column
    if (f.province && !cols.includes(f.province)) cols = [...cols, f.province];
    const vals = top.map((r) => cols.map((c) => { const st = STATES[sIdx(c)]; return Math.round(((r.cases * n) / 12) * ((st?.w ?? 0) / STATE_W) * (0.55 + 0.9 * unit(kind + r.name + c))); }));
    return { ...base, cols, vals, real: false, active: (_: number) => true };
  }
  const vals = top.map((r) => MONTHS.map((_, m) => r.months[m] ?? 0));
  return { ...base, cols: MONTHS, vals, real: true, active: (j: number) => j >= 12 - n };
}

// ---- mediators and arbitrators (example) ----
export type Dim = "age" | "language" | "sex";
export const DIM_LABEL: Record<Dim, string> = { age: "Age", language: "Language", sex: "Sex" };
export type NeutralKind = "mediators" | "arbitrators";
export const LANGS = ["English", "Hindi", "Marathi", "Tamil", "Telugu", "Kannada", "Bengali", "Gujarati", "Malayalam"];
function grid(totals: number[], weights: number[], tilt: (s: number, g: number) => number = () => 0) {
  const per = totals.map((t, i) => split(t, weights.map((w, j) => Math.max(0.5, w + ((i * 3 + j * 5) % 4) + tilt(i, j)))));
  return weights.map((_, g) => per.map((p) => p[g]));
}
function langs(totals: number[]) {
  // a neutral can work in several languages, so these counts add up to more than the head-count
  return LANGS.map((l) => totals.map((t, i) => {
    const st = STATES[i];
    const share = l === "English" ? 0.84 + ((i * 5) % 7) / 60 : l === "Hindi" ? (st.north ? 0.96 : ["Maharashtra", "Gujarat", "Telangana", "Goa"].includes(st.name) ? 0.62 : 0.24) : st.lang === l ? 0.9 : (i * 11 + l.length) % 13 === 0 ? 0.08 : 0;
    return Math.round(t * share);
  }));
}
const MED_TOTALS = split(412, STATES.map((s) => Math.pow(s.w, 0.78)));
const ARB_TOTALS = split(138, STATES.map((s) => Math.pow(s.w, 1.0)));
const femaleTilt = (s: number, g: number) => (["Kerala", "Tamil Nadu", "Karnataka", "Maharashtra"].includes(STATES[s].name) ? (g === 0 ? 6 : 0) : 0);
export const NEUTRALS = {
  mediators: {
    totals: MED_TOTALS,
    age: { names: ["Under 35", "35–44", "45–54", "55+"], rows: grid(MED_TOTALS, [16, 34, 30, 20]) },
    language: { names: LANGS, rows: langs(MED_TOTALS) },
    sex: { names: ["Women", "Men"], rows: grid(MED_TOTALS, [41, 59], femaleTilt) },
  },
  arbitrators: {
    totals: ARB_TOTALS,
    age: { names: ["Under 35", "35–44", "45–54", "55+"], rows: grid(ARB_TOTALS, [4, 22, 38, 36]) },
    language: { names: LANGS, rows: langs(ARB_TOTALS) },
    sex: { names: ["Women", "Men"], rows: grid(ARB_TOTALS, [29, 71], femaleTilt) },
  },
};

/** Hubs for the live arcs on the map (lon, lat). */
export const HUBS: Record<string, [number, number]> = {
  Mumbai: [72.88, 19.08], Bengaluru: [77.59, 12.97], "Delhi NCR": [77.21, 28.61], Hyderabad: [78.49, 17.39],
  Chennai: [80.27, 13.08], Pune: [73.86, 18.52], Kolkata: [88.36, 22.57], Ahmedabad: [72.57, 23.02], Lucknow: [80.95, 26.85],
};
export const ARCS: { a: string; b: string; at: "a" | "b" }[] = [
  { a: "Mumbai", b: "Bengaluru", at: "a" },
  { a: "Delhi NCR", b: "Hyderabad", at: "a" },
  { a: "Chennai", b: "Pune", at: "a" },
  { a: "Kolkata", b: "Ahmedabad", at: "a" },
];
/** Pill text per tab and per arc origin. Only real Sama statuses / phases (no amounts); the cities are example data. */
export const PILLS: Record<Kind, Record<string, string>> = {
  arbitration: { Mumbai: "Evidence · Mumbai", "Delhi NCR": "Pleadings · Delhi NCR", Chennai: "Constitution · Chennai", Kolkata: "Award issued · Kolkata" },
  mediation: { Mumbai: "Consented · Mumbai", "Delhi NCR": "Withdrawn · Delhi NCR", Chennai: "Settled · Chennai", Kolkata: "Closed, no settlement · Kolkata" },
};


// ---- v6 helpers ----
/** Monthly disputes per type for 2026 (follows the state filter). */
export function typeMonthly(f: Filters) {
  const s = sOf(f);
  return TYPES.map((t, i) => ({ name: t.short, full: t.name, vals: MONTHS.map((_, m) => Math.round(cell(i, s, m))) }));
}
function ninv(p: number) {
  const q = p < 0.5 ? p : 1 - p;
  const t = Math.sqrt(-2 * Math.log(q));
  const z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t);
  return p < 0.5 ? -z : z;
}
/** Example per-dispute resolution times (days) for one stage: log-normal, matching its median and average. */
export function durations(stage: number, n = 110) {
  const med = MEDIAN_DAYS[stage], avg = AVG_DAYS[stage];
  const mu = Math.log(med), sigma = Math.sqrt(2 * Math.log(avg / med));
  return Array.from({ length: n }, (_, k) => Math.exp(mu + sigma * ninv((k + 0.5) / n)));
}
const AGE_F_TILT = [1.35, 1.1, 0.9, 0.72];
/** Age x sex for a neutral panel (all India when si < 0). Women lean younger. */
export function ageBySex(kind: NeutralKind, si: number) {
  const n = NEUTRALS[kind];
  const pick = (rows: number[][]) => rows.map((r) => (si < 0 ? sum(r) : r[si]));
  const a = pick(n.age.rows);
  const women = pick(n.sex.rows)[0];
  const c = women / (sum(a.map((v, g) => v * AGE_F_TILT[g])) || 1);
  return n.age.names.map((age, g) => { const w = Math.min(a[g], Math.round(a[g] * c * AGE_F_TILT[g])); return { age, w, m: a[g] - w }; });
}
/** Example settlement: share of the claimed amount actually paid out, per stage, and relative claim size. */
export const SETTLE_RATE = [0.58, 0.66, 0.79];
export const CLAIM_WEIGHT = [0.75, 1.05, 1.7];

