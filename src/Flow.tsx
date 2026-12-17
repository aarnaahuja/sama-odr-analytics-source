import React, { useEffect, useMemo, useState } from "react";
import { Filters, GROUPS, Group, Stages, buildFlow } from "./data";
import { C, Segmented, Tip, TipState, fmt, pct, relPos, useMoney, useSize } from "./ui";

type NodeId = "reg" | "ref" | "out" | "pre" | "med" | "arb" | "P" | "R" | "W";
type NKind = "stage" | "res" | "prog" | "wd" | "out";
type LKind = "main" | "res" | "wd" | "out" | "prog";
type FNode = { id: NodeId; name: string; col: number; v: number; prev: number; kind: NKind };
type FLink = { id: string; s: NodeId; t: NodeId; v: number; kind: LKind; label: string };
type Act = { type: "node" | "link"; id: string } | null;
type Metric = "count" | "claim" | "share";

const LINK_COLOR: Record<LKind, string> = { main: C.slate, res: C.sage, wd: C.sandD, out: C.sandD, prog: C.slate };
const NODE_COLOR: Record<NKind, string> = { stage: C.slateD, res: C.forest, prog: C.slate, wd: C.sandD, out: C.sandD };

function model(s: Stages, p: Stages) {
  const nodes: FNode[] = [
    { id: "reg", name: "Formal registered", col: 0, v: s.registered, prev: p.registered, kind: "stage" },
    { id: "ref", name: "Referred to ODR", col: 1, v: s.referred, prev: p.referred, kind: "stage" },
    { id: "out", name: "Handled outside ODR", col: 1, v: s.notReferred, prev: p.notReferred, kind: "out" },
    { id: "pre", name: "Pre-mediation", col: 2, v: s.referred, prev: p.referred, kind: "stage" },
    { id: "med", name: "Mediation", col: 3, v: s.toMed, prev: p.toMed, kind: "stage" },
    { id: "arb", name: "Arbitration", col: 4, v: s.toArb, prev: p.toArb, kind: "stage" },
    { id: "P", name: "In progress", col: 5, v: s.inProgress, prev: p.inProgress, kind: "prog" },
    { id: "R", name: "Resolved in ODR", col: 5, v: s.resolved, prev: p.resolved, kind: "res" },
    { id: "W", name: "Withdrawn", col: 5, v: s.withdrawn, prev: p.withdrawn, kind: "wd" },
  ];
  // listed in source-port order, top to bottom
  const links: FLink[] = [
    { id: "reg-ref", s: "reg", t: "ref", v: s.referred, kind: "main", label: "Referred" },
    { id: "reg-out", s: "reg", t: "out", v: s.notReferred, kind: "out", label: "Outside ODR" },
    { id: "ref-pre", s: "ref", t: "pre", v: s.referred, kind: "main", label: "Entered pre-mediation" },
    { id: "pre-med", s: "pre", t: "med", v: s.toMed, kind: "main", label: "Escalated" },
    { id: "pre-R", s: "pre", t: "R", v: s.preRes, kind: "res", label: "Resolved" },
    { id: "pre-W", s: "pre", t: "W", v: s.preWd, kind: "wd", label: "Withdrawn" },
    { id: "med-arb", s: "med", t: "arb", v: s.toArb, kind: "main", label: "Escalated" },
    { id: "med-R", s: "med", t: "R", v: s.medRes, kind: "res", label: "Resolved" },
    { id: "med-W", s: "med", t: "W", v: s.medWd, kind: "wd", label: "Withdrawn" },
    { id: "arb-P", s: "arb", t: "P", v: s.inProgress, kind: "prog", label: "Ongoing" },
    { id: "arb-R", s: "arb", t: "R", v: s.arbRes, kind: "res", label: "Resolved" },
    { id: "arb-W", s: "arb", t: "W", v: s.arbWd, kind: "wd", label: "Withdrawn" },
  ];
  return { nodes, links };
}
// target-port order, top to bottom (latest stage on top so ribbons never cross inside a collector)
const TARGET_ORDER: Partial<Record<NodeId, string[]>> = { R: ["arb-R", "med-R", "pre-R"], W: ["arb-W", "med-W", "pre-W"] };

const EXPLAIN: Record<string, string> = {
  reg: "Every formal complaint registered against a bank, NBFC, fintech or insurer.",
  ref: "Disputes referred into Sama's online resolution process.",
  out: "Settled directly or handled through other channels.",
  pre: "A first, assisted negotiation between the consumer and the institution.",
  med: "A neutral mediator helps both sides reach a settlement.",
  arb: "An arbitrator hears the case and issues a binding award.",
  R: "Closed with a settlement or award inside ODR.",
  W: "Withdrawn by the consumer before an outcome.",
  P: "Arbitration cases still awaiting an award.",
};

function traced(act: Act, links: FLink[]) {
  const set = new Set<string>();
  if (!act) return set;
  const up = (n: string) => links.filter((l) => l.t === n).forEach((l) => { if (!set.has(l.id)) { set.add(l.id); up(l.s); } });
  const down = (n: string) => links.filter((l) => l.s === n).forEach((l) => { if (!set.has(l.id)) { set.add(l.id); down(l.t); } });
  if (act.type === "node") { up(act.id); down(act.id); }
  else { const l = links.find((x) => x.id === act.id)!; set.add(l.id); up(l.s); down(l.t); }
  return set;
}

export function FlowCard({ f, motion, focus: initFocus, title }: { f: Filters; motion: number; focus?: string | null; title?: string }) {
  const money = useMoney();
  const [metric, setMetric] = useState<Metric>("count");
  const [group, setGroup] = useState<Group | "all">("all");
  const [hover, setHover] = useState<Act>(null);
  const [sel, setSel] = useState<Act>(initFocus ? { type: "node", id: initFocus } : null);
  const [tip, setTip] = useState<TipState>(null);
  const [ref, size] = useSize<HTMLDivElement>();
  const g = f.type ? "all" : group;
  const fm = useMemo(() => buildFlow(f, g), [f, g]);
  const { nodes, links } = useMemo(() => model(fm.s, fm.prev), [fm]);
  const reg = fm.s.registered || 1;
  const val = (v: number) => (metric === "count" ? fmt(v) : metric === "claim" ? money(v * fm.avgClaim) : pct(v / reg, 1));
  const act = hover ?? sel;
  const lit = useMemo(() => traced(act, links), [act, links]);
  const litNodes = new Set<string>(act?.type === "node" ? [act.id] : []);
  links.forEach((l) => { if (lit.has(l.id)) { litNodes.add(l.s); litNodes.add(l.t); } });

  // ---- layout ----
  const W = size.w, H = 440, top = 64, bottom = 14, bw = 12, padL = 2, labelR = 150, gap = 14;
  const plotH = H - top - bottom;
  const k = (plotH - gap) / reg;
  const step = (W - padL - labelR - bw) / 5;
  const colX = (c: number) => padL + c * step;
  const N: Record<string, FNode & { x: number; y0: number; h: number }> = {};
  const place = (id: NodeId, y0: number) => { const n = nodes.find((x) => x.id === id)!; N[id] = { ...n, x: colX(n.col), y0, h: n.v * k }; };
  ["reg", "ref", "pre", "med", "arb", "P"].forEach((id) => place(id as NodeId, top));
  place("out", top + fm.s.referred * k + gap);
  place("R", top + fm.s.inProgress * k + gap + 4);
  place("W", Math.max(N.R.y0 + N.R.h + gap, top + plotH - fm.s.withdrawn * k));
  const sOff: Record<string, number> = {}, tOff: Record<string, number> = {};
  const ports = links.map((l) => {
    const so = sOff[l.s] ?? 0; sOff[l.s] = so + l.v * k;
    let to: number;
    const order = TARGET_ORDER[l.t];
    if (order) to = order.slice(0, order.indexOf(l.id)).reduce((a, id) => a + (links.find((x) => x.id === id)!.v * k), 0);
    else { to = tOff[l.t] ?? 0; tOff[l.t] = to + l.v * k; }
    const s = N[l.s], t = N[l.t];
    return { ...l, x0: s.x + bw, x1: t.x, a0: s.y0 + so, a1: s.y0 + so + l.v * k, b0: t.y0 + to, b1: t.y0 + to + l.v * k };
  });
  const ribbon = (p: (typeof ports)[0]) => {
    const xm0 = p.x0 + (p.x1 - p.x0) * 0.5, xm1 = xm0;
    return "M" + p.x0 + "," + p.a0 + "C" + xm0 + "," + p.a0 + " " + xm1 + "," + p.b0 + " " + p.x1 + "," + p.b0 + "L" + p.x1 + "," + p.b1 + "C" + xm1 + "," + p.b1 + " " + xm0 + "," + p.a1 + " " + p.x0 + "," + p.a1 + "Z";
  };
  // right-hand collector labels, nudged apart so they never collide
  const coll = (["P", "R", "W"] as NodeId[]).map((id) => ({ id, y: N[id].y0 + N[id].h / 2 }));
  for (let i = 1; i < coll.length; i++) if (coll[i].y - coll[i - 1].y < 38) coll[i].y = coll[i - 1].y + 38;
  if (coll[2].y > top + plotH - 8) { coll[2].y = top + plotH - 8; for (let i = 1; i >= 0; i--) if (coll[i + 1].y - coll[i].y < 38) coll[i].y = coll[i + 1].y - 38; }
  const collY = Object.fromEntries(coll.map((c) => [c.id, c.y]));

  const op = (id: string) => (act ? 1 : 0.34);
  const nodeOp = (id: string) => (act ? (litNodes.has(id) ? 1 : 0.3) : 1);
  const move = (e: React.MouseEvent, content: React.ReactNode) => setTip({ ...relPos(e, ref.current), content });
  const nodeById = (id: string) => nodes.find((n) => n.id === id)!;
  const linkTip = (l: FLink) => (<><b>{nodeById(l.s).name} → {nodeById(l.t).name}</b><div className="tip-big">{val(l.v)}</div>
    <div className="tip-row"><span>Of {nodeById(l.s).name.toLowerCase()}</span><span>{pct(l.v / (nodeById(l.s).v || 1), 1)}</span></div>
    <div className="tip-row"><span>Of all registered</span><span>{pct(l.v / reg, 1)}</span></div>
    <div className="tip-row"><span>Claim value</span><span>{money(l.v * fm.avgClaim)}</span></div></>);
  const nodeTip = (n: FNode) => (<><b>{n.name}</b><div className="tip-big">{val(n.v)}</div><div className="tip-row"><span>Of all registered</span><span>{pct(n.v / reg, 1)}</span></div><div className="tip-hint">Click to trace this path</div></>);
  const toggle = (a: Act) => setSel((s) => (s && a && s.type === a.type && s.id === a.id ? null : a));

  // ---- inspector ----
  const focus: Act = sel;
  const fNode = focus?.type === "node" ? nodeById(focus.id) : null;
  const fLink = focus?.type === "link" ? links.find((l) => l.id === focus.id)! : null;
  useEffect(() => {
    if (!sel) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setSel(null); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [sel]);
  const inflow = fNode ? links.filter((l) => l.t === fNode.id) : [];
  const outflow = fNode ? links.filter((l) => l.s === fNode.id) : [];
  const s = fm.s;
  void s;
  return (
    <section className="card flow" id="flow">
      <header className="card-head"><div className="card-titles"><h2>{title ?? "Dispute flow"}</h2></div>
        <div className="card-right flow-ctrls">
          <Segmented small label="Breakdown" value={g} onChange={(v) => setGroup(v as Group | "all")} options={GROUPS.map((o) => ({ value: o.value, label: o.value === "all" ? "All" : o.label.split(/[ &]/)[0], disabled: !!f.type && o.value !== "all" }))} />
          <Segmented small label="Metric" value={metric} onChange={setMetric} options={[{ value: "count", label: "Disputes" }, { value: "claim", label: "Value" }, { value: "share", label: "%" }]} />
        </div>
      </header>
      <div className={"flow-body" + (sel ? " open" : "")}>
        <div className="flow-canvas" ref={ref} style={{ height: H }} onMouseLeave={() => { setHover(null); setTip(null); }}>
          {W > 300 && (
            <svg width={W} height={H} key={"m" + motion} className="sankey">
              <rect x={0} y={0} width={W} height={H} fill="transparent" style={{ cursor: "default" }} onClick={() => setSel(null)} onMouseEnter={() => setHover(null)} />
              {/* stage headers */}
              {(["reg", "ref", "pre", "med", "arb"] as NodeId[]).map((id) => {
                const n = N[id];
                const on = !act || litNodes.has(id);
                return (
                  <g key={"h" + id} className="fhead" opacity={on ? 1 : 0.45} onMouseEnter={() => setHover({ type: "node", id })} onClick={() => toggle({ type: "node", id })}>
                    <text x={n.x} y={16} className="fh-name">{n.name}</text>
                    <text x={n.x} y={40} className="fh-val">{val(n.v)}</text>
                  </g>
                );
              })}
              {/* ribbons */}
              {(act ? [...ports].sort((a, b) => +lit.has(a.id) - +lit.has(b.id)) : ports).map((p) => (
                <path key={p.id} d={ribbon(p)} fill={LINK_COLOR[p.kind]} fillOpacity={op(p.id)} className={"ribbon" + (act ? (lit.has(p.id) ? " on" : " off") : "")}
                  onMouseEnter={() => setHover({ type: "link", id: p.id })} onMouseMove={(e) => move(e, linkTip(p))} onClick={() => toggle({ type: "link", id: p.id })} />
              ))}
              {/* branch labels at the source side of each ribbon */}
              {ports.filter((p) => p.a1 - p.a0 >= 26 && p.id !== "ref-pre" && p.id !== "reg-ref").map((p) => (
                <text key={"bl" + p.id} x={p.x0 + 8} y={(p.a0 + p.a1) / 2 + 4} className={"branch-l " + p.kind} opacity={act && !lit.has(p.id) ? 0.35 : 1} pointerEvents="none">
                  {p.label} <tspan fontWeight={600}>{pct(p.v / (nodeById(p.s).v || 1))}</tspan>
                </text>
              ))}
              {/* nodes */}
              {Object.values(N).map((n) => (
                <g key={n.id} className="fnode" opacity={nodeOp(n.id)} onMouseEnter={() => setHover({ type: "node", id: n.id })} onMouseMove={(e) => move(e, nodeTip(n))} onClick={() => toggle({ type: "node", id: n.id })}>
                  <rect x={n.x} y={n.y0} width={bw} height={Math.max(2, n.h)} rx={3} fill={NODE_COLOR[n.kind]} className={act && !litNodes.has(n.id) ? "noff" : ""} />
                  {act?.type === "node" && act.id === n.id && <rect x={n.x - 3} y={n.y0 - 3} width={bw + 6} height={Math.max(2, n.h) + 6} rx={5} fill="none" stroke={C.ink} strokeOpacity={0.35} />}
                </g>
              ))}
              {/* terminal labels */}
              {(["out", "P", "R", "W"] as NodeId[]).map((id) => {
                const n = N[id];
                const cy = id === "out" ? n.y0 + n.h / 2 : collY[id];
                const on = !act || litNodes.has(id);
                return (
                  <g key={"t" + id} opacity={on ? 1 : 0.4} className="fterm" onMouseEnter={() => setHover({ type: "node", id })} onClick={() => toggle({ type: "node", id })}>
                    {id !== "out" && Math.abs(cy - (n.y0 + n.h / 2)) > 2 && <path d={"M" + (n.x + bw + 3) + "," + (n.y0 + n.h / 2) + "L" + (n.x + bw + 8) + "," + cy} stroke={C.faint} strokeWidth={0.8} fill="none" />}
                    <text x={n.x + bw + 10} y={cy - 3} className={"ft-name " + n.kind}>{n.name}</text>
                    <text x={n.x + bw + 10} y={cy + 13} className="ft-val">{val(n.v)}</text>
                  </g>
                );
              })}
            </svg>
          )}
          <Tip tip={tip} bounds={{ w: size.w, h: H }} />
        </div>
        <aside className="drawer" aria-hidden={!sel}>
          {sel && (
            <div className="dr-in" key={sel.type + sel.id}>
              <button className="dr-x" aria-label="Close" onClick={() => setSel(null)}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button>
              <div className="dr-k">{fLink ? "Flow" : "Stage"}</div>
              {fNode && (<>
                <div className="dr-name">{fNode.name}</div>
                <div className="dr-v">{val(fNode.v)}</div>
                <div className="dr-d">{fNode.prev ? <span className={fNode.v >= fNode.prev ? "up" : "down"}>{(fNode.v >= fNode.prev ? "+" : "−") + Math.abs(((fNode.v - fNode.prev) / fNode.prev) * 100).toFixed(0)}% vs previous</span> : null}<span>{pct(fNode.v / reg)} of registered</span></div>
                <p className="dr-p">{EXPLAIN[fNode.id]}</p>
                {(outflow.length ? outflow : inflow).length > 0 && <div className="dr-h">{outflow.length ? "Goes next" : "Comes from"}</div>}
                <ul className="dr-list">
                  {(outflow.length ? outflow : inflow).map((l) => (
                    <li key={l.id}><i style={{ background: LINK_COLOR[l.kind] }} /><span>{outflow.length ? (l.kind === "main" ? nodeById(l.t).name.replace("odr", "ODR") : l.label) : nodeById(l.s).name}</span><b>{val(l.v)}</b><em>{pct(l.v / (fNode.v || 1))}</em></li>
                  ))}
                </ul>
              </>)}
              {fLink && (<>
                <div className="dr-name">{nodeById(fLink.s).name} → {nodeById(fLink.t).name}</div>
                <div className="dr-v">{val(fLink.v)}</div>
                <p className="dr-p">{pct(fLink.v / (nodeById(fLink.s).v || 1))} of disputes at {nodeById(fLink.s).name.toLowerCase()} {fLink.kind === "res" ? "are resolved there" : fLink.kind === "wd" ? "are withdrawn" : "move on to " + nodeById(fLink.t).name.toLowerCase()}.</p>
                <ul className="dr-list"><li><i style={{ background: LINK_COLOR[fLink.kind] }} /><span>Claim value</span><b>{money(fLink.v * fm.avgClaim)}</b><em /></li></ul>
              </>)}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
