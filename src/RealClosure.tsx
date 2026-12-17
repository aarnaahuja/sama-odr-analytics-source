import React, { useState } from "react";
import data from "./samay-2026-closure.json";
import ph from "./samay-2026-phases.json";
import { Period, MONTHS_IN } from "./data";
import { C, Card, fmt, pct } from "./ui";
import { realKind } from "./real";

/* Arbitration by phase (Sama's "Stage Mapping, current stages to new system", Linear, May 2026) and closure; mediation settlement out of closed cases (settled + not settled). Real Samay counts, following the timeline. */
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const inP = (xs: number[] | undefined, period: Period) => (xs ? sum(xs.slice(12 - MONTHS_IN[period])) : 0);
const p1 = (x: number) => (x === 0 ? "0%" : pct(x, x < 0.001 ? 2 : x < 0.1 ? 1 : 0));
const Win = ({ kind, period }: { kind: "arbitration" | "mediation"; period: Period }) => (period === "12m" ? null : <span className="ex-tag win-tag">{realKind(kind, period).label}</span>);
const NoteTag = ({ text, tip }: { text: string; tip: string }) => <span className="ex-tag note-tag" title={tip}>{text}</span>;

type Row = { phase: string; code: string; subState: string; doc: string; months: number[]; total: number; spellings: string[] };
const ROWS = ph.rows as Row[];
const rowsOf = (phase: string, period: Period) => ROWS.filter((r) => r.phase === phase).map((r) => ({ ...r, v: inP(r.months, period) })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v);
const phaseV = (phase: string, period: Period) => sum(rowsOf(phase, period).map((r) => r.v));
const codeV = (phase: string, code: string, period: Period) => sum(ROWS.filter((r) => r.phase === phase && r.code === code).map((r) => inP(r.months, period)));
/** Award passed per Sama's stage mapping: stage 5, 5A (claim rejected) and 5B (contested award), spacing variants included. */
export const awardPassedIn = (period: Period) => codeV("Closed", "5", period) + codeV("Closed", "5A", period) + codeV("Closed", "5B", period);
/** Stage A in the Closed phase. */
const settledIn = (period: Period) => codeV("Closed", "A", period);
/** Notice-only: pre-arbitration notice + Constitution phase (stage 0 notice to nominate, stage 0A provisional appointment). */
const noticeIn = (period: Period) => phaseV("Pre-arbitration", period) + phaseV("Constitution", period);

/* ---------- arbitration: closure ---------- */
export function ClosureRate({ period }: { period: Period }) {
  const all = inP(data.arb_all, period), notice = noticeIn(period), award = awardPassedIn(period), settled = settledIn(period);
  const denom = all - notice, rate = award / (denom || 1);
  const open = denom - award - settled;
  const pre = phaseV("Pre-arbitration", period), s1 = codeV("Pleadings", "1", period);
  const v1 = all - pre, v3 = all - notice - s1;
  const [hov, setHov] = useState<string | null>(null);
  const seg = [
    { k: "award", label: "Award passed", v: award, color: C.forest, note: "Stage 5, 5A (claim rejected) and 5B (contested award): all “Award passed” in Sama’s stage mapping." },
    { k: "settled", label: "Stage A", v: settled, color: "#8CA995", note: "Stage A, in the Closed phase of the mapping." },
    { k: "open", label: "Not closed", v: open, color: "#CDD9D0", note: "Every other counted case: pleadings, evidence, award reserved, vacation, and stage codes the mapping does not cover." },
    { k: "notice", label: "Notice only · left out", v: notice, color: "", note: "Pre-arbitration notice, plus Constitution (stage 0 invitation to nominate, 0A provisional appointment). Nothing beyond notices has happened." },
  ];
  const cur = seg.find((s) => s.k === hov);
  return (
    <Card title="Closure rate" className="res-card clo-card" tag={<><Win kind="arbitration" period={period} /></>}>
      <div className="res-top"><span className="res-v" title="Award passed ÷ (all arbitration cases − notice-only cases)">{p1(rate)}</span></div>
      <p className="res-line"><b>{fmt(award)}</b> award passed ÷ <b>{fmt(denom)}</b> cases <span className="faint">({fmt(all)} − {fmt(notice)} notice-only)</span></p>
      <div className="clo-bar" onMouseLeave={() => setHov(null)}>
        {seg.map((s) => <span key={s.k} className={"clo-seg" + (s.k === "notice" ? " clo-hatch" : "") + (hov && hov !== s.k ? " lo" : "")} style={{ flexGrow: Math.max(s.v, 0.5), background: s.color || undefined }} onMouseEnter={() => setHov(s.k)} />)}
      </div>
      <ul className="clo-rows" onMouseLeave={() => setHov(null)}>
        {seg.map((s) => <li key={s.k} className={hov === s.k ? "hl" : hov ? "lo" : ""} onMouseEnter={() => setHov(s.k)}><i className={s.k === "notice" ? "clo-hatch" : ""} style={{ background: s.color || undefined }} /><span>{s.label}</span><b>{fmt(s.v)}</b><em>{p1(s.v / (all || 1))}</em></li>)}
      </ul>
      <p className="clo-note">{cur ? cur.note : "Left out: " + fmt(notice) + " cases still at pre-arbitration notice or the Constitution phase (stage 0, 0A), where only notices have gone out."}</p>
      <p className="clo-note faint" title={"Closure rate if only the pre-arbitration notice is left out (" + fmt(pre) + "): " + p1(award / (v1 || 1)) + ". If stage 1 (" + fmt(s1) + ", Pleadings: awaiting claimant pleadings) is also left out: " + p1(award / (v3 || 1)) + ". Stage codes the mapping does not cover (such as X, Notice X / Y / Z, LRN) are not left out."}>Stage 1 is Pleadings in the mapping, so it stays in. Hover for other definitions.</p>
    </Card>
  );
}

/* ---------- arbitration: cases by phase, process order ---------- */
const PH_COL: Record<string, string> = { "Pre-arbitration": "#D9D2C4", Constitution: "#CDD9D0", Pleadings: "#B9CBBE", Evidence: "#A2B9A8", Award: "#6E927A", Closed: C.forest, Vacation: "#B7BFBA", "Not in mapping": "" };
const PH_NOTE: Record<string, string> = {
  "Pre-arbitration": "Pre-arbitration notice, all spellings. Documented in Samay case histories, not a row in the Linear mapping.",
  Constitution: "Arbitrator being nominated and provisionally appointed.",
  Pleadings: "Claim and reply exchanged.",
  Evidence: "Issues framed; evidence being filed.",
  Award: "Proceedings reserved; the award is awaiting client approval.",
  Closed: "Award passed, or stage A.",
  Vacation: "A request to cancel an interim order. The mapping says its phase is whatever it was before, which the data does not show.",
  "Not in mapping": "Stage codes the mapping does not cover. Their meaning is not documented.",
};
export function PhaseCard({ period }: { period: Period }) {
  const [hov, setHov] = useState<string | null>(null);
  const all = inP(data.arb_all, period);
  const list = (ph.phases as string[]).map((p) => ({ p, v: phaseV(p, period), codes: rowsOf(p, period) }));
  const max = Math.max(...list.map((x) => x.v), 1);
  return (
    <Card title="Cases by phase" className="phase-card" tag={<><Win kind="arbitration" period={period} /></>}>
      <ul className="ph-rows" onMouseLeave={() => setHov(null)}>
        {list.map((x) => (
          <li key={x.p} className={(hov === x.p ? "hl " : hov ? "lo " : "") + (x.p === "Vacation" || x.p === "Not in mapping" ? "sep " : "")} onMouseEnter={() => setHov(x.p)}>
            <i className={x.p === "Not in mapping" ? "clo-hatch" : ""} style={{ background: PH_COL[x.p] || undefined }} />
            <span className="ph-name">{x.p}</span>
            <span className="ph-bar"><span className={x.p === "Not in mapping" ? "clo-hatch" : ""} style={{ width: Math.max(0.6, (x.v / max) * 100) + "%", background: PH_COL[x.p] || undefined }} /></span>
            <b>{fmt(x.v)}</b><em>{p1(x.v / (all || 1))}</em>
            {hov === x.p && (
              <div className="ph-tip">
                <div className="ph-tip-h">{x.p}</div>
                <p>{PH_NOTE[x.p]}</p>
                <ul>{x.codes.slice(0, 8).map((c) => <li key={c.code}><span>{x.p === "Pre-arbitration" ? "Pre-arbitration notice" : x.p === "Not in mapping" ? "Code " + c.code : "Stage " + c.code}{c.subState && c.code !== "A" ? <i> · {c.subState}</i> : null}</span><b>{fmt(c.v)}</b></li>)}</ul>
                {x.codes.length > 8 && <p className="ph-more">+{x.codes.length - 8} more codes · {fmt(sum(x.codes.slice(8).map((c) => c.v)))} cases</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="clo-note">Phases follow Sama’s stage mapping (Linear, May 2026), in process order. A stage code the mapping does not cover is counted under “Not in mapping”, not guessed. % is of all {fmt(all)} arbitration cases.</p>
    </Card>
  );
}

/* ---------- mediation: settlement rate = settled / (settled + not settled), closed cases only ---------- */
const NOT_SETTLED = [["Close No Settlement", "Closed, no settlement"], ["Closed No Consent", "Closed, no consent"]] as const;
export function SettlementRate({ period }: { period: Period }) {
  const g = (s: string) => inP((data.med as Record<string, number[]>)[s], period);
  const set = g("Settled");
  const parts = NOT_SETTLED.map(([k, label]) => ({ label, v: g(k) }));
  const notSet = parts.reduce((a, x) => a + x.v, 0);
  const closed = set + notSet;
  const rate = set / (closed || 1);
  const [hov, setHov] = useState<string | null>(null);
  const rows = [{ k: "s", label: "Settled", v: set, color: C.forest }, { k: "n", label: "Not settled", v: notSet, color: "#CDD9D0" }];
  return (
    <Card title="Settlement rate" className="res-card clo-card" tag={<Win kind="mediation" period={period} />}>
      <div className="res-top"><span className="res-v" title="Settled ÷ (settled + not settled)">{p1(rate)}</span></div>
      <p className="res-line">of <b>{fmt(closed)}</b> closed cases, <b>{fmt(set)}</b> settled</p>
      <div className="res-bar one"><span style={{ left: 0, width: Math.max(0.4, rate * 100) + "%", background: C.forest }} /></div>
      <ul className="clo-rows opt" onMouseLeave={() => setHov(null)}>
        {rows.map((o) => <li key={o.k} className={hov === o.k ? "hl" : hov ? "lo" : ""} onMouseEnter={() => setHov(o.k)}><i style={{ background: o.color }} /><span>{o.label}</span><b>{fmt(o.v)}</b><em>{p1(o.v / (closed || 1))}</em></li>)}
      </ul>
      <p className="clo-note">Out of closed cases only. Not settled = {parts.map((x) => x.label + " " + fmt(x.v)).join(" + ")}. Open, withdrawn, consented and other statuses are left out.</p>
    </Card>
  );
}
