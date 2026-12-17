import React, { useMemo, useState } from "react";
import { Filters, heat, stateLabel } from "./data";
import { gc, mk } from "./Creative";
import { Card, ExampleCtx, Segmented, Tip, TipState, fmt, relPos, useSize } from "./ui";
import type { Kind } from "./kind";

const CODE: Record<string, string> = { Maharashtra: "MH", Karnataka: "KA", Delhi: "DL", "Tamil Nadu": "TN", "Uttar Pradesh": "UP", Gujarat: "GJ", Telangana: "TG", "West Bengal": "WB", Rajasthan: "RJ", Kerala: "KL", Haryana: "HR", "Madhya Pradesh": "MP", "Andhra Pradesh": "AP", Punjab: "PB", Bihar: "BR", Odisha: "OD" };
const STEPS = ["#EFF4F0", "#DCE6DE", "#C3D3C7", "#9AB09F", "#7A967F", "#5A7863", "#3E5C47"];

export function HeatmapCard({ f, kind, onPickProvince, initialMode = "state", sel }: { f: Filters; kind: Kind; onPickProvince: (p: string) => void; initialMode?: "state" | "month"; sel?: string | null }) {
  const pick = sel !== undefined ? sel : f.province;
  const [mode, setMode] = useState<"state" | "month">(initialMode);
  const [hov, setHov] = useState<[number, number] | null>(null);
  const [hr, setHr] = useState<number | null>(null);
  const [hc, setHc] = useState<number | null>(null);
  const anyH = hov != null || hr != null || hc != null;
  const litCell = (i: number, j: number) => (hov ? i === hov[0] || j === hov[1] : hr != null ? i === hr : j === hc);
  const glowCell = (i: number, j: number) => (hov ? i === hov[0] && j === hov[1] : litCell(i, j));
  const [tip, setTip] = useState<TipState>(null);
  const [ref, size] = useSize<HTMLDivElement>();
  const h = useMemo(() => heat({ ...f, province: pick }, mode, kind), [f, mode, pick, kind]);
  const selCol = mode === "state" && pick ? h.cols.indexOf(pick) : -1;
  // quantile bins: every shade is used, so the regional pattern reads at a glance
  // zeros keep the lightest shade; the other shades split the non-zero cells into equal-count bins
  const flat = h.vals.flatMap((r) => r.filter((v, j) => h.active(j) && v > 0)).sort((a, b) => a - b);
  const cuts = STEPS.slice(2).map((_, i) => flat[Math.floor(((i + 1) / (STEPS.length - 1)) * flat.length)] ?? Infinity);
  const step = (v: number) => (v <= 0 ? 0 : 1 + cuts.filter((c) => v >= c).length);
  const short = (v: number) => (mode === "month" && v >= 1000 ? (v >= 9950 ? Math.round(v / 1000) : (v / 1000).toFixed(1).replace(/\.0$/, "")) + "k" : fmt(v));
  const rowT = h.vals.map((r) => r.reduce((a, b, j) => a + (h.active(j) ? b : 0), 0));
  const colT = h.cols.map((_, j) => h.vals.reduce((a, r) => a + r[j], 0));
  const grand = rowT.reduce((a, b) => a + b, 0) || 1;
  const cols = h.cols.length;
  const narrow = size.w > 0 && size.w < 760;

  return (
    <ExampleCtx.Provider value={!h.real}>
    <Card id="heatmap" title="Dispute heatmap" sub={mode === "month" ? "All India" : undefined}
      right={<Segmented small label="Columns" value={mode} onChange={setMode} options={[{ value: "state", label: "By state" }, { value: "month", label: "By month" }]} />}>
      <div className={"hm" + (narrow ? " narrow" : "") + (mode === "month" ? " month" : "")} ref={ref} onMouseLeave={() => { setHov(null); setTip(null); }} style={{ "--cols": cols } as React.CSSProperties}>
        <div className="hm-grid">
          <span className="hm-corner" />
          {h.cols.map((c, j) => (
            <span key={c} className={"hm-col" + (mode === "state" && pick === c ? " sel" : "") + ((hov && hov[1] === j) || hc === j ? " hl" : "") + (h.active(j) ? "" : " off")} onMouseEnter={() => setHc(j)} onMouseLeave={() => setHc(null)}>
              {mode === "state" ? <button onClick={() => onPickProvince(c)} title={"Filter by " + stateLabel(c)}>{narrow ? CODE[c] ?? c.slice(0, 2).toUpperCase() : stateLabel(c)}</button> : narrow ? c.slice(0, 1) : c}
            </span>
          ))}
          {h.rows.map((r, i) => (
            <React.Fragment key={r}>
              <span className={"hm-row" + ((hov && hov[0] === i) || hr === i ? " hl" : "")} title={h.rowFull[i] + (h.code[i] ? " (code meaning not confirmed)" : "")} onMouseEnter={() => setHr(i)} onMouseLeave={() => setHr(null)}>{r}</span>
              {h.vals[i].map((v, j) => {
                const s = step(v);
                return (
                  <span key={j} className={"hm-cell" + (h.active(j) ? "" : " off") + (s >= 4 ? " dark" : "") + (selCol >= 0 ? (j === selCol ? " selc" : " flat") : "") + " " + mk(glowCell(i, j), anyH) + (anyH && litCell(i, j) && !glowCell(i, j) ? " half" : "")}
                    style={{ background: STEPS[s], ...gc(STEPS[Math.max(4, s)]) }} onClick={() => mode === "state" && onPickProvince(h.cols[j])}
                    onMouseMove={(e) => { setHov([i, j]); const e2 = mode === "state" ? (rowT[i] * colT[j]) / grand : 0; setTip({ ...relPos(e, ref.current), content: (<><b>{h.rowFull[i]}</b><div className="tip-big">{fmt(v)}</div><div className="tip-row"><span>{mode === "state" ? stateLabel(h.cols[j]) : h.cols[j] + " 2026" + (j === 11 ? " (to 14 Dec)" : "")}</span><span>{Math.round((v / (rowT[i] || 1)) * 100)}% of row</span></div>{mode === "state" && <div className="tip-row"><span>vs expected</span><span>{(v / (e2 || 1)).toFixed(2)}×</span></div>}{h.code[i] && <div className="tip-hint">Code meaning not confirmed</div>}{h.parts[i].length > 0 && <div className="tip-hint">Merged from {h.parts[i].map((x) => x.name).join(" + ")}</div>}{mode === "state" && <div className="tip-hint">Click to filter by {stateLabel(h.cols[j])}</div>}</>) }); }}>
                    <em>{short(v)}</em>
                  </span>
                );
              })}
            </React.Fragment>
          ))}
        </div>
        <div className="hm-legend"><span>Fewer</span><div>{STEPS.map((c) => <i key={c} style={{ background: c }} />)}</div><span>More</span>{h.real && <span className="hm-note">Samay case counts, 1 Jan to 14 Dec 2026{pick ? " · state split pending from Samay" : ""}</span>}</div>
        <Tip tip={tip} bounds={size} />
      </div>
    </Card>
    </ExampleCtx.Provider>
  );
}
