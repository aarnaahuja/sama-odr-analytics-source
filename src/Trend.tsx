import React, { useMemo, useState } from "react";
import { MONTHS } from "./data";
import { C, Card, Tip, TipState, fmt, relPos, useSize } from "./ui";
import { mk, gc } from "./Creative";
import { OTHER, typeRows, typeSummary } from "./dtypes";
import type { Kind } from "./kind";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const peakIdx = (v: number[]) => v.indexOf(Math.max(...v));
const RAMP = ["#EFF4F0", "#D4E0D7", "#B3C7B8", "#8FAA97", "#6B8C75", "#4E7058", "#3E5C47"];
const NRAMP = ["#F0F2F0", "#E4E8E5", "#D8DDD9", "#CBD3CD", "#BFC7C1", "#B3BCB5", "#A7B1A9"];

/** Type x month shaded grid: real Samay counts by dispute type (cases created 1 Jan to 14 Dec 2026), one grid per process. Shade is on a square-root scale so small types stay readable; exact numbers are in the hover and the Year column. */
export function TrendGrid({ kind, months = 12, selected = null, onPick }: { kind: Kind; months?: number; selected?: string | null; onPick?: (t: string | null) => void }) {
  const rows = useMemo(() => typeRows(kind), [kind]);
  const sm = typeSummary(kind);
  const [hr, setHr] = useState<number | null>(null);
  const [hc, setHc] = useState<number | null>(null);
  const [tip, setTip] = useState<TipState>(null);
  const [ref, size] = useSize<HTMLDivElement>();
  const sel = selected ? rows.findIndex((r) => r.key === selected) : -1;
  const all = rows.flatMap((r) => r.months), hi = Math.max(...all);
  const bin = (v: number) => Math.min(RAMP.length - 1, Math.floor(Math.sqrt(v / (hi || 1)) * RAMP.length));
  const off = (i: number) => (hr != null ? hr !== i : sel >= 0 && sel !== i);
  const shade = (v: number, i: number) => (off(i) ? NRAMP : RAMP)[bin(v)];
  const totals = rows.map((r) => sum(r.months)), tmax = Math.max(...totals);
  const inP = (j: number) => j >= 12 - months;
  const doneWord = kind === "arbitration" ? "Awards (stage 5)" : "Settled";
  const doneLine = (r: (typeof rows)[number]) => <div className="tip-row"><span>{doneWord}</span><span>{fmt(r.done)} · {r.cases ? (Math.round((r.done / r.cases) * 1000) / 10).toLocaleString("en-US") : 0}%</span></div>;
  const nameTip = (e: React.MouseEvent, i: number) => {
    const r = rows[i];
    setHr(i);
    setTip({ ...relPos(e, ref.current), content: <><b>{r.name}</b><div className="tip-row"><span>Cases, 2026 to 14 Dec</span><span>{fmt(r.cases)}</span></div>{doneLine(r)}{r.count != null && <div className="tip-hint">{r.count} smaller types combined</div>}{r.code && <div className="tip-hint">Code meaning not confirmed</div>}{r.parts && <><div className="tip-hint">Merged from</div>{r.parts.map((x) => <div key={x.name} className="tip-row"><span>{x.name}</span><span>{fmt(x.cases)}</span></div>)}</>}{r.likely.length > 0 && <div className="tip-hint">May be the same as {r.likely.join(", ")} (not merged)</div>}</> });
  };
  return (
    <Card title={"Disputes over time, by type · " + (kind === "arbitration" ? "Arbitration" : "Mediation")} className="tg-card"
      sub={"Top " + sm.shown + " of " + sm.distinct + " types · cases created 1 Jan to 14 Dec 2026" + (kind === "arbitration" ? " · cases that moved from mediation count here" : "")}>
      <div className="tg" ref={ref} onMouseLeave={() => { setHr(null); setHc(null); setTip(null); }}>
        <div className="tg-row tg-headrow"><span />{MONTHS.map((m, j) => <span key={m} className={"tg-mo" + (hc === j ? " on" : "")} title={j === 11 ? "December is partial: 1 to 14 Dec" : undefined}>{j === 11 ? m + "*" : m}</span>)}<span className="tg-mo r">Year</span></div>
        {rows.map((r, i) => {
          const pk = peakIdx(r.months);
          return (
            <div key={r.key} className={"tg-row " + mk(hr === i, hr != null) + (sel === i ? " sel" : "")} style={gc(C.forest)} onMouseEnter={() => setHr(i)} onClick={() => onPick?.(sel === i ? null : r.key)}>
              <span className={"tg-name" + (r.code ? " cd" : "")} onMouseMove={(e) => nameTip(e, i)}>{r.code ? <i>{r.name}</i> : r.name}</span>
              {r.months.map((v, j) => (
                <span key={j} className={"tg-cell" + (j === pk ? " pk" : "") + (inP(j) ? "" : " out")} style={{ background: shade(v, i), animationDelay: (i * 12 + j) * 8 + "ms" }}
                  onMouseMove={(e) => { setHc(j); setTip({ ...relPos(e, ref.current), content: <><b>{r.name}</b><div className="tip-row"><span>{MONTHS[j]} 2026{j === 11 ? " (1 to 14 Dec)" : ""}</span><span>{fmt(v)}</span></div><div className="tip-row"><span>Year so far</span><span>{fmt(totals[i])}</span></div>{doneLine(r)}{r.parts && <div className="tip-hint">Merged: {r.parts.map((x) => x.name).join(" + ")}</div>}{j === pk && <div className="tip-hint">Peak month</div>}<div className="tip-hint">Click to highlight this type</div></> }); }} />
              ))}
              <span className="tg-tot" onMouseMove={(e) => nameTip(e, i)}><i style={{ width: (totals[i] / tmax) * 100 + "%" }} /><b>{fmt(totals[i])}</b></span>
            </div>
          );
        })}
        <div className="tg-key"><span>0</span>{RAMP.map((c) => <i key={c} style={{ background: c }} />)}<span>{fmt(hi)} a month · shade on a square-root scale</span><span className="tg-pkkey"><i />Peak month</span></div>
        <Tip tip={tip} bounds={{ w: size.w, h: 460 }} />
      </div>
    </Card>
  );
}
