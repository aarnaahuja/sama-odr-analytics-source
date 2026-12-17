import React, { useState } from "react";
import { Period, split } from "./data";
import { C, Card, fmt, pct } from "./ui";
import { gc, mk } from "./Creative";
import { AWARD_NOTE, MED_SETTLED_NOTE, MOVED_NOTE, realKind } from "./real";
import type { Kind } from "./kind";
import closure from "./samay-2026-closure.json";
import { MONTHS_IN } from "./data";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const p2 = (x: number) => pct(x, x < 0.001 ? 2 : x < 0.1 ? 1 : 0);
export const Prov = () => <span className="prov" title={MED_SETTLED_NOTE}>derived</span>;
const YTD = ({ on }: { on: boolean }) => (on ? <span className="ex-tag" title="Samay gives this for the whole of 2026 only">2026 to date</span> : null);
export const Moved = () => <span className="moved" title={MOVED_NOTE}>Moved-from-mediation cases not yet separated</span>;
const KL = { arbitration: "Arbitration", mediation: "Mediation" };

export function Spark({ vals, color = C.forest, wide = false }: { vals: number[]; color?: string; wide?: boolean }) {
  const w = wide ? 150 : 72, h = wide ? 34 : 22, max = Math.max(...vals), min = Math.min(...vals);
  const x = (i: number) => (i / (vals.length - 1)) * (w - 4) + 2;
  const y = (v: number) => h - 3 - ((v - min) / (max - min || 1)) * (h - 6);
  const d = vals.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1)).join("");
  return <svg className="spark" width={w} height={h} aria-hidden><path d={d} fill="none" stroke={color} strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" /><circle cx={x(vals.length - 1)} cy={y(vals[vals.length - 1])} r={2.4} fill={color} /></svg>;
}

/* ---------- headline numbers, one dispute type ---------- */
export function RealKpis({ period, kind }: { period: Period; kind: Kind }) {
  const r = realKind(kind, period);
  const st = r.status;
  const yr = !r.full ? <span className="kpi-prev">2026 to date</span> : null;
  return (
    <div className="kwrap">
      <div className="kstrip three">
        <div className="kpi" title={KL[kind] + " cases created in Samay, " + r.label + (kind === "mediation" ? ". Mediation = all cases minus arbitration." : "")}>
          <label>{KL[kind]} cases</label>
          <div className="kpi-v">{fmt(r.cases)}</div>
          <div className="kpi-s">{r.prev != null ? <span className="kpi-prev" title="2025 is the full year; 2026 runs to 14 Dec">2025: {fmt(r.prev)}</span> : <span className="kpi-prev">{r.label}</span>}<Spark vals={r.months.map((m) => m.v)} /></div>
        </div>
        <div className="kpi" title="Samay status “Consented”">
          <label>Consented</label>
          <div className="kpi-v">{fmt(st[3].v)}</div>
          <div className="kpi-s">{yr ?? <span className="kpi-prev">{p2(st[3].v / r.yearCases)} of cases</span>}</div>
        </div>
        <div className="kpi" title={kind === "arbitration" ? AWARD_NOTE : MED_SETTLED_NOTE}>
          <label>{kind === "arbitration" ? "Award issued" : "Settled"}</label>
          <div className="kpi-v">{fmt(r.settled)}</div>
          <div className="kpi-s">{yr ?? <span className="kpi-prev">{p2(r.settled / r.yearCases)} of cases</span>}</div>
        </div>
      </div>
      <p className="kfoot"><Moved /></p>
    </div>
  );
}

/* ---------- settlement rate, one dispute type ---------- */
export function RealResolution({ period, kind }: { period: Period; kind: Kind }) {
  const r = realKind(kind, period);
  const arb = kind === "arbitration";
  const rate = r.settled / r.yearCases;
  const cons = r.status[3].v;
  return (
    <Card title={arb ? "Award rate" : "Settlement rate"} className="res-card" tag={<YTD on={!r.full} />}>
      <div className="res-top">
        <span className="res-v" title={arb ? AWARD_NOTE : undefined}>{p2(rate)}</span>
      </div>
      <p className="res-line">{fmt(r.settled)} of {fmt(r.yearCases)} {kind} cases {arb ? "reached an award" : "settled"} in 2026</p>
      <div className="res-bar one"><span style={{ left: 0, width: Math.max(0.4, rate * 100) + "%", background: C.forest }} /></div>
      <p className="res-sub" title="Samay status Consented: both sides agreed. Not the same as an award.">Consented <b>{fmt(cons)}</b> <span>{p2(cons / r.yearCases)} of cases</span></p>
    </Card>
  );
}
const ProvTip = ({ text, label = "provisional" }: { text: string; label?: string }) => <span className="prov prov-h" tabIndex={0}>{label}<span className="prov-tip" role="tooltip">{text}</span></span>;

/* ---------- case status waffle, one dispute type ---------- */
const SCOL = [C.slate, "#D3D9DF", C.sandD, C.forest, C.roseL, C.sage2];
const OTHER = "#5B6660";
/* mediation: every Samay status from the newer pull, for the selected months; only "Neutrals Needs to be Assigned" is left out */
const MED_ST: Record<string, { label: string; color: string; explain: string }> = {
  "Withdrawn": { label: "Withdrawn", color: C.slate, explain: "Samay status “Withdrawn”." },
  "Temporary Non Starter": { label: "Temporary non-starter", color: C.sand, explain: "Samay status “Temporary Non Starter”. Meaning not documented by Samay." },
  "Close No Settlement": { label: "Closed, no settlement", color: C.sandD, explain: "Samay status “Close No Settlement”." },
  "Settled": { label: "Settled", color: C.forest, explain: "Samay status “Settled”." },
  "Consented": { label: "Consented", color: C.sage, explain: "Samay status “Consented”: both sides agreed." },
  "Permanent Non Starter": { label: "Permanent non-starter", color: "#A9B3BD", explain: "Samay status “Permanent Non Starter”. Meaning not documented by Samay." },
  "Closed No Consent": { label: "Closed, no consent", color: C.roseL, explain: "Samay status “Closed No Consent”." },
  "Hold": { label: "On hold", color: C.sage2, explain: "Samay status “Hold”." },
  "Waiting for Action": { label: "Waiting for action", color: C.sage3, explain: "Samay status “Waiting for Action”." },
};
const LEFT_OUT = "Neutrals Needs to be Assigned";
const APART = "Withdrawn";
function MedWaffle({ period }: { period: Period }) {
  const n = MONTHS_IN[period];
  const med = closure.med as Record<string, number[]>;
  const inP = (xs: number[]) => sum(xs.slice(12 - n));
  const all = sum(Object.values(med).map(inP));
  const left = inP(med[LEFT_OUT] ?? []);
  const wd = inP(med[APART] ?? []);
  const rows = Object.entries(med).filter(([k]) => k !== LEFT_OUT && k !== APART).map(([k, xs]) => ({ k, v: inP(xs), ...(MED_ST[k] ?? { label: k, color: "#C9CFCB", explain: "Samay status “" + k + "”." }) })).sort((a, b) => b.v - a.v);
  const shown = sum(rows.map((r) => r.v));
  const [hov, setHov] = useState<string | null>(null);
  const cells = split(100, rows.map((r) => r.v));
  const seq: number[] = [];
  cells.forEach((c, g) => { for (let k = 0; k < c; k++) seq.push(g); });
  const win = period === "12m" ? null : <span className="ex-tag win-tag">{realKind("mediation", period).label}</span>;
  return (
    <Card title="Case status" className="waffle-card rw-card med-st" tag={win}>
      <div className="waffle-wrap">
        <div className="waffle" onMouseLeave={() => setHov(null)}>
          {seq.map((g, i) => <i key={i} style={{ background: rows[g].color, animationDelay: ((i % 10) + Math.floor(i / 10)) * 22 + "ms" }} className={mk(hov === rows[g].k, hov != null)} onMouseEnter={() => setHov(rows[g].k)} />)}
        </div>
        <ul className="wkey">
          {rows.map((r) => (
            <li key={r.k} className={hov === r.k ? "hl" : hov != null ? "lo" : ""} onMouseEnter={() => setHov(r.k)} onMouseLeave={() => setHov(null)} title={r.explain}>
              <i style={{ background: r.color }} /><span>{r.label}</span><b>{fmt(r.v)}</b><em title={"Share of all " + fmt(all) + " mediation cases"}>{!all || !r.v ? "0%" : r.v / all < 0.0001 ? "<0.01%" : p2(r.v / all)}</em>
            </li>
          ))}
        </ul>
      </div>
      <div className="wnote">1 square ≈ {fmt(shown / 100)} cases · 100 squares = the {fmt(shown)} cases shown · % is of all {fmt(all)} mediation cases{period === "12m" ? "" : " in " + realKind("mediation", period).label}</div>
      <div className="wnote wleft">{fmt(left)} cases marked “Neutrals Needs to be Assigned” are left out; that status label is often out of date.</div>
      <div className="wnote wleft wsep">Withdrawn: {fmt(wd)} cases ({!all || !wd ? "0%" : wd / all < 0.0001 ? "<0.01%" : p2(wd / all)}) are left out of this chart and counted separately.</div>
    </Card>
  );
}
export function RealWaffle({ period, kind }: { period: Period; kind: Kind }) {
  if (kind === "mediation") return <MedWaffle period={period} />;
  return <ArbWaffle period={period} kind={kind} />;
}
function ArbWaffle({ period, kind }: { period: Period; kind: Kind }) {
  const r = realKind(kind, period);
  const S = r.status, T = r.yearCases;
  const [hov, setHov] = useState<number | null>(null);
  // "Neutrals Needs to be Assigned" (S[0]) is left out: the label is often out of date
  // arbitration: Consented, Closed no settlement and Closed no consent are mediation (conciliation) statuses, so they are not shown
  const idx = kind === "arbitration" ? [1, 5] : [1, 2, 3, 4, 5];
  const shown = sum(idx.map((i) => S[i].v));
  const cells = split(100, idx.map((i) => S[i].v));
  const seq: number[] = [];
  cells.forEach((c, g) => { for (let k = 0; k < c; k++) seq.push(idx[g]); });
  return (
    <Card title="Case status" className="waffle-card rw-card" tag={<YTD on={!r.full} />}>
      <div className="waffle-wrap">
        <div className="waffle" onMouseLeave={() => setHov(null)}>
          {seq.map((g, i) => <i key={i} style={{ background: SCOL[g], animationDelay: ((i % 10) + Math.floor(i / 10)) * 22 + "ms" }} className={mk(hov === g, hov != null)} onMouseEnter={() => setHov(g)} />)}
        </div>
        <ul className="wkey">
          {idx.map((i) => (
            <li key={i} className={hov === i ? "hl" : hov != null ? "lo" : ""} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} title={S[i].explain}>
              <i style={{ background: SCOL[i] }} /><span>{S[i].label}</span><b>{fmt(S[i].v)}</b><em title={"Share of all " + fmt(T) + " " + kind + " cases"}>{p2(S[i].v / T)}</em>
            </li>
          ))}
        </ul>
      </div>
      <div className="wnote">1 square ≈ {fmt(shown / 100)} cases · 100 squares = the {fmt(shown)} cases shown · % is of all {fmt(T)} {kind} cases</div>
      {kind === "arbitration" && <div className="wnote">Mediation statuses (Consented, Closed no settlement, Closed no consent) are not shown for arbitration.</div>}
      <div className="wnote wleft">{fmt(S[0].v)} cases marked “Neutrals Needs to be Assigned” are left out; that status label is often out of date.</div>
    </Card>
  );
}

/* ---------- product groups: not split by type in Samay ---------- */
export function RealProducts({ kind }: { kind: Kind }) {
  return (
    <Card id="types" title="Top product groups">
      <p className="na-note">Not available for {kind} alone. Samay's product groups cover all cases together, so showing them here would mix arbitration and mediation.</p>
    </Card>
  );
}
