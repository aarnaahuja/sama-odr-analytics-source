import React, { useState } from "react";
import { DIM_LABEL, Dim, NEUTRALS, NeutralKind, STATES, stateLabel } from "./data";
import { C, Card, Segmented, fmt, pct } from "./ui";

const PAL: Record<Dim, string[]> = { age: [C.sage3, C.sage2, C.sage, C.forest], sex: [C.forest, C.slate], language: [] };

export function NeutralsCard({ sel, setSel, initialKind = "mediators", initialDim = "age" }: { sel: string | null; setSel: (s: string | null) => void; initialKind?: NeutralKind; initialDim?: Dim }) {
  const [kind, setKind] = useState<NeutralKind>(initialKind);
  const [dim, setDim] = useState<Dim>(initialDim);
  const [hov, setHov] = useState<number | null>(null);
  const d = NEUTRALS[kind];
  const cat = d[dim];
  const idx = sel ? STATES.findIndex((p) => p.name === sel) : -1;
  const head = idx >= 0 ? d.totals[idx] : d.totals.reduce((a, b) => a + b, 0);
  const scope = idx >= 0 ? cat.rows.map((r) => r[idx]) : cat.rows.map((r) => r.reduce((a, b) => a + b, 0));
  const total = dim === "language" ? head : scope.reduce((a, b) => a + b, 0);
  const order = STATES.map((p, i) => ({ i, name: p.name, total: d.totals[i] })).sort((a, b) => b.total - a.total);
  let rows = order.slice(0, 4);
  if (idx >= 0 && !rows.some((r) => r.i === idx)) rows = [...rows.slice(0, 3), order.find((o) => o.i === idx)!];
  const langOrder = cat.names.map((n, i) => ({ n, i, v: scope[i] })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const topLangs = (si: number) => NEUTRALS[kind].language.names.map((n, g) => ({ n, v: NEUTRALS[kind].language.rows[g][si] })).sort((a, b) => b.v - a.v).slice(0, 3).filter((x) => x.v > 0).map((x) => x.n).join(" · ");

  return (
    <Card className="neutrals" title="Neutrals"
      right={<Segmented small label="Role" value={kind} onChange={setKind} options={[{ value: "mediators", label: "Mediators" }, { value: "arbitrators", label: "Arbitrators" }]} />}>
      <div className="n-bar">
        {sel && <span className="pill-btn on">{stateLabel(sel)}<button aria-label="Clear state" onClick={() => setSel(null)}>×</button></span>}
        <span className="grow" />
        <Segmented small label="Breakdown" value={dim} onChange={setDim} options={(Object.keys(DIM_LABEL) as Dim[]).map((k) => ({ value: k, label: DIM_LABEL[k] }))} />
      </div>
      <div className="n-big"><span>{fmt(head)}</span><em>{kind}{sel ? " · " + stateLabel(sel) : ""}</em></div>
      {dim !== "language" ? (<>
        <div className="n-stack">
          {scope.map((v, i) => <span key={i} style={{ width: (v / (total || 1)) * 100 + "%", background: PAL[dim][i] }} className={hov === i ? "hl" : hov != null ? "dim" : ""} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} />)}
        </div>
        <ul className="n-key">
          {cat.names.map((n, i) => (
            <li key={n} className={hov === i ? "hl" : ""} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
              <i style={{ background: PAL[dim][i] }} /><span>{n}</span><b>{pct(scope[i] / (total || 1))}</b>
            </li>
          ))}
        </ul>
      </>) : (
        <div className="n-langs">
          {langOrder.slice(0, 5).map((x) => (
            <div key={x.n} className="n-lang"><span>{x.n}</span><span className="n-lbar"><i style={{ width: (x.v / (head || 1)) * 100 + "%" }} /></span><b>{pct(x.v / (head || 1))}</b></div>
          ))}
        </div>
      )}
      <div className="n-rows">
        {rows.map((r) => (
          <button key={r.name} className={"n-row" + (r.i === idx ? " sel" : "")} onClick={() => setSel(r.i === idx ? null : r.name)}>
            <span className="n-name">{stateLabel(r.name)}</span>
            {dim === "language" ? <span className="n-langtxt">{topLangs(r.i)}</span> :
              <span className="n-mini">{cat.rows.map((row, g) => <i key={g} style={{ width: (row[r.i] / (r.total || 1)) * 100 + "%", background: PAL[dim][g] }} className={hov === g ? "hl" : hov != null ? "dim" : ""} />)}</span>}
            <b>{fmt(r.total)}</b>
          </button>
        ))}
      </div>
    </Card>
  );
}

/** Neutrals by state for one role (follows the page Arbitration / Mediation switch). Bar length = total; split women / men. */
export function NeutralsByState({ kind }: { kind: NeutralKind }) {
  const d = NEUTRALS[kind];
  const [hov, setHov] = useState<number | null>(null);
  const rows = STATES.map((p, i) => ({ i, name: p.name, total: d.totals[i], w: d.sex.rows[0][i], m: d.sex.rows[1][i] })).sort((a, b) => b.total - a.total).slice(0, 9);
  const max = Math.max(1, ...rows.map((r) => r.total));
  const role = kind === "mediators" ? "mediators" : "arbitrators";
  const h = hov != null ? rows[hov] : null;
  return (
    <Card className="nbs-card" title={(kind === "mediators" ? "Mediators" : "Arbitrators") + " by state"}
      right={<span className="nbs-key"><span><i style={{ background: C.roseL }} />Women</span><span><i style={{ background: C.slate }} />Men</span></span>}>
      <div className="nbs" onMouseLeave={() => setHov(null)}>
        {rows.map((r, k) => (
          <div key={r.name} className={"nbs-row" + (hov === k ? " hl" : hov != null ? " lo" : "")} onMouseEnter={() => setHov(k)}>
            <span className="nbs-name">{stateLabel(r.name)}</span>
            <span className="nbs-bar" style={{ width: (r.total / max) * 100 + "%" }}>
              <i style={{ width: (r.w / (r.total || 1)) * 100 + "%", background: hov != null && hov !== k ? "#EEF0EE" : C.roseL }} />
              <i style={{ width: (r.m / (r.total || 1)) * 100 + "%", background: hov != null && hov !== k ? "#EEF0EE" : C.slate }} />
            </span>
            <b>{fmt(r.total)}</b>
          </div>
        ))}
      </div>
      <div className="cnote">{h ? <span><b>{stateLabel(h.name)}</b> · {fmt(h.total)} {role} · {fmt(h.w)} women ({pct(h.w / (h.total || 1))}), {fmt(h.m)} men</span> : <span>Top states by number of {role}. Hover a row for the split.</span>}</div>
    </Card>
  );
}
