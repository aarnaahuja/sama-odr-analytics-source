import React, { useEffect, useMemo, useState } from "react";
import { C, Card, Tip, TipState, fmt, pct, relPos, useSize } from "./ui";
import { TOTALS } from "./real";
import type { Kind } from "./kind";

/* Case lifecycle Sankey, one per dispute type (shape from the "Sama Standards Map").
   All counts below are EXAMPLE figures: the Samay pull has no per-phase data yet. */
type Exit = { name: string; v: number; note: string };
type Phase = { name: string; v: number; note: string; exits: Exit[] };
const BAND = "#7FA38A";
const EXIT = "#7C8A99";

export const LIFECYCLE: Record<Kind, Phase[]> = {
  arbitration: [
    { name: "Intake", v: 276, note: "Case filed and checked for completeness.", exits: [{ name: "Withdrawn", v: 12, note: "Claimant withdrew before notice." }, { name: "Rejected", v: 3, note: "Rejected at scrutiny." }, { name: "Ongoing", v: 39, note: "Still at intake." }] },
    { name: "Notice", v: 222, note: "Notice served on the respondent.", exits: [{ name: "Withdrawn", v: 11, note: "Withdrawn after notice." }, { name: "Abated", v: 13, note: "Proceedings abated." }, { name: "Ongoing", v: 22, note: "Waiting on notice or reply." }] },
    { name: "Pleadings", v: 176, note: "Statements of claim and defence exchanged.", exits: [{ name: "Withdrawn", v: 36, note: "Withdrawn during pleadings." }, { name: "Abated", v: 12, note: "Abated during pleadings." }, { name: "Ongoing", v: 4, note: "Pleadings still open." }] },
    { name: "Hearing", v: 124, note: "Hearings before the arbitrator.", exits: [{ name: "Withdrawn", v: 21, note: "Withdrawn at hearing stage." }, { name: "Abated", v: 9, note: "Abated at hearing stage." }] },
    { name: "Stage 5 · Award passed", v: 94, note: "Samay notice stage 5, “Award passed”: proceedings complete; final award passed and uploaded.", exits: [{ name: "Award issued", v: 94, note: "Award signed at notice stage 5." }] },
  ],
  mediation: [
    { name: "Intake", v: 300, note: "Case registered for mediation.", exits: [{ name: "Withdrawn", v: 14, note: "Withdrawn before consent was sought." }, { name: "Rejected", v: 6, note: "Not fit for mediation." }, { name: "Ongoing", v: 49, note: "Still at intake." }] },
    { name: "Consent", v: 231, note: "Both sides asked to consent to mediation.", exits: [{ name: "No consent", v: 21, note: "Like Samay's “Closed No Consent”." }, { name: "Ongoing", v: 12, note: "Waiting on consent." }] },
    { name: "Mediator assigned", v: 198, note: "A mediator is assigned (Samay's “Neutrals Needs to be Assigned” sits before this).", exits: [{ name: "Withdrawn", v: 9, note: "Withdrawn after assignment." }, { name: "Ongoing", v: 29, note: "Waiting for the first hearing." }] },
    { name: "Hearing", v: 160, note: "Mediation hearings held.", exits: [{ name: "No settlement", v: 31, note: "Like Samay's “Close No Settlement”." }, { name: "On hold", v: 6, note: "Like Samay's “Hold”." }, { name: "Ongoing", v: 11, note: "Hearings continuing." }] },
    { name: "Outcome", v: 112, note: "Mediation concluded.", exits: [{ name: "Settled", v: 74, note: "Settlement signed (like Samay's “Consented”)." }, { name: "No settlement", v: 38, note: "Closed without settlement." }] },
  ],
};

type Band = { id: string; kind: "next" | "exit"; phase: number; exit?: number; v: number; d: string; };
type Sel = { t: "phase"; i: number } | { t: "exit"; i: number; j: number } | null;

export function LifecycleSankey({ kind }: { kind: Kind }) {
  const P = LIFECYCLE[kind];
  const total = P[0].v;
  const [ref, size] = useSize<HTMLDivElement>();
  const [zoom, setZoom] = useState<number | null>(null);
  const [fit, setFit] = useState(1);
  const [hov, setHov] = useState<string | null>(null);
  const [sel, setSel] = useState<Sel>(null);
  const [tip, setTip] = useState<TipState>(null);
  useEffect(() => { setSel(null); setHov(null); }, [kind]);
  useEffect(() => { if (!sel) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setSel(null); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [sel]);

  const colW = 290, nw = 14, top = 74, mainH = 190, padL = 8;
  const k = mainH / total;
  const xs = P.map((_, i) => padL + i * colW);
  const finalX = xs[P.length - 1] + colW * 0.55;
  const yEnd = top + mainH + 46, rowGap = 46;
  const exitPos = (i: number, j: number) => (i === P.length - 1 ? { x: finalX, y: top + j * (P[i].exits[0].v * k + 52) } : { x: xs[i] + colW * 0.42, y: yEnd + j * rowGap });
  const CW = finalX + 190, CH = yEnd + rowGap * 4 + 10;
  const h = (v: number) => Math.max(2, v * k);

  const bands = useMemo(() => {
    const out: Band[] = [];
    const sub = (x0: number, a0: number, x1: number, b0: number, w: number) => {
      const xm = (x0 + x1) / 2;
      return "M" + x0 + "," + a0 + "C" + xm + "," + a0 + " " + xm + "," + b0 + " " + x1 + "," + b0 + "L" + x1 + "," + (b0 + w) + "C" + xm + "," + (b0 + w) + " " + xm + "," + (a0 + w) + " " + x0 + "," + (a0 + w) + "Z";
    };
    P.forEach((ph, i) => {
      const x0 = xs[i] + nw;
      let off = 0;
      if (i < P.length - 1) {
        const w = h(P[i + 1].v);
        out.push({ id: "n" + i, kind: "next", phase: i, v: P[i + 1].v, d: sub(x0, top, xs[i + 1], top, w) });
        off = w;
      }
      ph.exits.forEach((e, j) => {
        const w = h(e.v), p = exitPos(i, j);
        out.push({ id: "e" + i + "-" + j, kind: "exit", phase: i, exit: j, v: e.v, d: sub(x0, top + off, p.x, p.y, w) });
        off += w;
      });
    });
    return out;
  }, [kind]);

  const litBand = (b: Band) => {
    if (!hov) return true;
    if (hov === b.id) return true;
    if (hov.startsWith("p")) { const i = +hov.slice(1); return b.phase === i; }
    return false;
  };
  const anyHov = hov != null;
  const move = (e: React.MouseEvent, c: React.ReactNode) => setTip({ ...relPos(e, ref.current), content: c });
  const bandTip = (b: Band) => { const ph = P[b.phase]; const name = b.kind === "next" ? ph.name + " → " + P[b.phase + 1].name : ph.name + " → " + ph.exits[b.exit!].name; return <><b>{name}</b><div className="tip-big">{fmt(b.v)}</div><div className="tip-row"><span>Of all cases</span><span>{pct(b.v / total)}</span></div></>; };

  const sp = sel?.t === "phase" ? P[sel.i] : null;
  const se = sel?.t === "exit" ? P[sel.i].exits[sel.j] : null;
  const real = kind === "arbitration" ? TOTALS.y2026.arbitration : TOTALS.y2026.mediation_derived;
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const upd = () => setFit(Math.max(0.6, Math.min(1, +(el.clientWidth / CW).toFixed(2))));
    upd(); const ro = new ResizeObserver(upd); ro.observe(el); return () => ro.disconnect();
  }, [CW]);
  const z = zoom ?? fit;
  return (
    <section className="card flow lc-card" id="flow">
      <header className="card-head">
        <div className="card-titles"><h2>{kind === "arbitration" ? "Arbitration lifecycle" : "Mediation lifecycle"}<span className="ex-tag" title="Phase counts aren't in the Samay pull yet">Example data</span></h2></div>
        <div className="card-right lc-ctrls">
          <div className="lc-zoom" role="group" aria-label="Zoom"><button onClick={() => setZoom((v) => Math.max(0.6, +((v ?? fit) - 0.1).toFixed(2)))} aria-label="Zoom out">−</button><span>{Math.round(z * 100)}%</span><button onClick={() => setZoom((v) => Math.min(1.5, +((v ?? fit) + 0.1).toFixed(2)))} aria-label="Zoom in">+</button></div>
        </div>
      </header>
      <div className={"flow-body" + (sel ? " open" : "")}>
        <div className="lc-scroll" ref={ref} onMouseLeave={() => { setHov(null); setTip(null); }}>
          <svg width={CW * z} height={CH * z} viewBox={"0 0 " + CW + " " + CH} className="sankey lc">
            <rect x={0} y={0} width={CW} height={CH} fill="transparent" onClick={() => setSel(null)} onMouseEnter={() => setHov(null)} />
            {bands.map((b) => {
              const on = litBand(b);
              return <path key={b.id} d={b.d} fill={anyHov && !on ? "#EEF0EE" : b.kind === "exit" ? EXIT : BAND} className="lc-band" onMouseEnter={() => setHov(b.id)} onMouseMove={(e) => move(e, bandTip(b))} onClick={() => setSel(b.kind === "exit" ? { t: "exit", i: b.phase, j: b.exit! } : { t: "phase", i: b.phase + 1 })} />;
            })}
            {P.map((ph, i) => (
              <g key={ph.name} className="lc-phase" onMouseEnter={() => setHov("p" + i)}>
                <rect x={xs[i]} y={top} width={nw} height={h(ph.v)} rx={3} fill={anyHov && hov !== "p" + i ? "#DDE1DD" : C.slateD} onClick={() => setSel({ t: "phase", i })} />
                <text x={xs[i]} y={20} className="fh-name">{ph.name}</text>
                <text x={xs[i]} y={44} className="fh-val">{fmt(ph.v)}<tspan className="lc-pc"> {pct(ph.v / total)}</tspan></text>
                <g className="lc-plus" onClick={() => setSel({ t: "phase", i })} transform={"translate(" + (xs[i] + 128) + ",12)"}><title>Phase details</title><rect width={20} height={20} rx={6} /><path d="M10 6v8M6 10h8" /></g>
              </g>
            ))}
            {P.map((ph, i) => ph.exits.map((e, j) => {
              const p = exitPos(i, j), id = "e" + i + "-" + j, on = !anyHov || hov === id || hov === "p" + i;
              return (
                <g key={id} className="lc-end" opacity={on ? 1 : 0.45} onMouseEnter={() => setHov(id)} onClick={() => setSel({ t: "exit", i, j })}>
                  <rect x={p.x} y={p.y} width={8} height={h(e.v)} rx={2} fill={EXIT} />
                  <text x={p.x + 14} y={p.y + Math.min(h(e.v), 30) / 2 + 1} className="ft-name sm">{e.name} <tspan className="ft-val">{fmt(e.v)} · {pct(e.v / total)}</tspan></text>
                </g>
              );
            }))}
          </svg>
          <Tip tip={tip} bounds={{ w: size.w, h: CH * z }} />
        </div>
        <aside className="drawer" aria-hidden={!sel}>
          {sel && (
            <div className="dr-in" key={JSON.stringify(sel)}>
              <button className="dr-x" aria-label="Close" onClick={() => setSel(null)}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button>
              <div className="dr-k">{sp ? "Phase" : "Exit"} · example</div>
              {sp && sel?.t === "phase" && (<>
                <div className="dr-name">{sp.name}</div>
                <div className="dr-v">{fmt(sp.v)}</div>
                <div className="dr-d"><span>{pct(sp.v / total)} of cases that entered</span></div>
                <p className="dr-p">{sp.note}</p>
                <div className="dr-h" style={{ marginTop: 14 }}>Exits here</div>
                <ul className="dr-list">{sp.exits.map((e) => <li key={e.name}><i style={{ background: "#9AA3A6" }} /><span>{e.name}</span><b>{fmt(e.v)}</b><em>{pct(e.v / sp.v)}</em></li>)}</ul>
              </>)}
              {se && sel?.t === "exit" && (<>
                <div className="dr-name">{P[sel.i].name} → {se.name}</div>
                <div className="dr-v">{fmt(se.v)}</div>
                <div className="dr-d"><span>{pct(se.v / total)} of all cases · {pct(se.v / P[sel.i].v)} of {P[sel.i].name.toLowerCase()}</span></div>
                <p className="dr-p">{se.note}</p>
              </>)}
              <p className="dr-src">Example figures. Samay has {fmt(real)} {kind} cases in 2026 but no phase split yet.</p>
            </div>
          )}
        </aside>
      </div>
      <div className="rtm-note">Read left to right: the main band narrows as cases exit. Samay: {fmt(real)} {kind} cases in 2026; phase counts not in the data yet.</div>
    </section>
  );
}
