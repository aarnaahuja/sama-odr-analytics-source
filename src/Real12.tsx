import codes from "./samay-2026-headline.json";
import { Period, MONTHS_IN } from "./data";
import { awardPassedIn } from "./RealClosure";
import { fmt, pct } from "./ui";
import { MOVED_NOTE, realKind } from "./real";
import { Spark } from "./Real";
import type { Kind } from "./kind";

/* Real 2026 headline figures from Samay (newer pull, 14 Dec). Follows the timeline (months of 2026, December to the 14th). */
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const p2 = (x: number) => (x === 0 ? "0%" : pct(x, x < 0.001 ? 2 : x < 0.1 ? 1 : 0));
const KL = { arbitration: "Arbitration", mediation: "Mediation" };
const slice = (xs: number[], period: Period) => xs.slice(12 - MONTHS_IN[period]);
const inP = (xs: number[], period: Period) => sum(slice(xs, period));
const ARB_T = codes.arbitration_total as number[];
const MED = codes.mediation as Record<string, number[]>;
const sumAll = (m: Record<string, number[]>, period: Period) => sum(Object.values(m).map((xs) => inP(xs, period)));
const casesIn = (kind: Kind, period: Period) => (kind === "arbitration" ? inP(ARB_T, period) : sumAll(MED, period));
const monthlyAll = (m: Record<string, number[]>) => Array.from({ length: 12 }, (_, i) => sum(Object.values(m).map((xs) => xs[i])));
export const awardsIn = (period: Period) => awardPassedIn(period);
/** Mediation "Settled" status count for the selected 2026 months (newer Samay pull). */
export const medSettledIn = (period: Period) => inP(MED["Settled"] ?? [], period);
const medV = (s: string, period: Period) => inP(MED[s] ?? [], period);
const WIN = (kind: Kind, period: Period) => realKind(kind, period).label;
/* ---------- headline numbers ---------- */
export function Kpis12({ period, kind }: { period: Period; kind: Kind }) {
  const arb = kind === "arbitration";
  const T = casesIn(kind, period);
  const series = arb ? ARB_T : monthlyAll(MED);
  const sp = series.slice(12 - Math.max(3, MONTHS_IN[period]));
  const win = WIN(kind, period);
  const items = arb
    ? [{ l: "Award issued", v: awardsIn(period), s: p2(awardsIn(period) / T) + " of cases · stages 5, 5A, 5B", t: "Cases at stage 5, 5A (claim rejected) or 5B (contested award): all “Award passed” in Sama’s stage mapping." }]
    : [{ l: "Withdrawn", v: medV("Withdrawn", period), s: p2(medV("Withdrawn", period) / T) + " of cases", t: "Samay status “Withdrawn”" }, { l: "Settled", v: medV("Settled", period), s: p2(medV("Settled", period) / T) + " of cases", t: "Samay status “Settled”" }];
  return (
    <div className="kwrap">
      <div className={"kstrip three"}>
        <div className="kpi" title={KL[kind] + " cases created in Samay, " + win}><label>{KL[kind]} cases</label><div className="kpi-v">{fmt(T)}</div><div className="kpi-s"><span className="kpi-prev">{win}</span></div></div>
        {items.map((it) => <div className="kpi" key={it.l} title={it.t}><label>{it.l}</label><div className="kpi-v">{fmt(it.v)}</div><div className="kpi-s"><span className="kpi-prev">{it.s}</span></div></div>)}
        {arb && <div className="kpi" title="Cases filed per month in 2026 (real Samay counts)"><label>Filings trend</label><div className="kpi-v kpi-spark"><Spark vals={sp} wide /></div><div className="kpi-s"><span className="kpi-prev">monthly, {win}</span></div></div>}
      </div>
      <p className="kfoot"><span title={MOVED_NOTE}>Moved-from-mediation cases not yet separated</span></p>
    </div>
  );
}

