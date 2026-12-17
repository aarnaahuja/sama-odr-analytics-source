import React, { useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { scaleLinear } from "d3-scale";
import geo from "./india.json";
import { ARCS, Filters, HUBS, PILLS, stateLabel, stateValues } from "./data";
import type { Kind } from "./kind";
import { C, Card, Segmented, Tip, TipState, fmt, pct, relPos, useMoney, useSize } from "./ui";

type Metric = "filed" | "resolved" | "rate";
const LABELLED = ["Maharashtra", "Uttar Pradesh", "Tamil Nadu", "Rajasthan"];
const NUDGE: Record<string, [number, number]> = { Maharashtra: [20, -14], Karnataka: [-22, 4], "Madhya Pradesh": [0, -4], Gujarat: [-4, 6], "Tamil Nadu": [-2, 4], Telangana: [18, 12] };
const RAMP = ["#F2F5F1", "#C9D7CC", "#7E9A85"];
// pill side per arc: left/right of its anchor so pills sit over sea or empty land, away from state labels
const HUB_STATE: Record<string, string> = { Mumbai: "Maharashtra", Pune: "Maharashtra", Bengaluru: "Karnataka", "Delhi NCR": "Delhi", Hyderabad: "Telangana", Chennai: "Tamil Nadu", Kolkata: "West Bengal", Ahmedabad: "Gujarat", Lucknow: "Uttar Pradesh" };
const PILL_POS: Record<string, [number, number, "l" | "r"]> = { Mumbai: [-14, 42, "l"], "Delhi NCR": [-14, -22, "l"], Chennai: [14, 4, "r"], Kolkata: [14, 8, "r"] };


/* ---------- looping arcs (Lovable-style: grow from origin, hold, retract; 3–4 alive, random pairs) ---------- */
type LoopArc = { id: number; o: string; dst: string; start: number; dur: number; d: string; p0: [number, number]; p1: [number, number] };
const ORIGINS = ARCS.map((a) => a.a);
const HUB_NAMES = Object.keys(HUBS);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const GROW = 0.42, HOLD = 0.56;
function useReducedMotion() {
  const [r, setR] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => { const m = window.matchMedia("(prefers-reduced-motion: reduce)"); const f = () => setR(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return r;
}
function arcPath(p0: [number, number], p1: [number, number]) {
  const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len, ny = dx / len; if (ny > 0) { nx = -nx; ny = -ny; }
  const lift = len * 0.2;
  return "M" + p0[0] + "," + p0[1] + "Q" + (mx + nx * lift * 2) + "," + (my + ny * lift * 2) + " " + p1[0] + "," + p1[1];
}
function useArcLoop(proj: ((p: [number, number]) => [number, number] | null) | null, on: boolean, sel: string | null) {
  const selRef = useRef(sel); selRef.current = sel;
  const [alive, setAlive] = useState<LoopArc[]>([]);
  const aliveRef = useRef<LoopArc[]>([]);
  const els = useRef<Record<number, { path?: SVGPathElement | null; g?: SVGGElement | null }>>({});
  useEffect(() => {
    if (!proj || !on) { aliveRef.current = []; setAlive([]); return; }
    let raf = 0, next = performance.now() + 200, id = 1, target = 3;
    const spawn = (now: number) => {
      const busy = new Set(aliveRef.current.map((a) => a.o));
      const free = ORIGINS.filter((o) => !busy.has(o)); if (!free.length) return;
      const sl = selRef.current, pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
      const mine = free.filter((h) => HUB_STATE[h] === sl);
      const o = sl && mine.length && Math.random() < 0.75 ? pick(mine) : pick(free);
      const opts = HUB_NAMES.filter((h) => h !== o && HUB_STATE[h] !== HUB_STATE[o]);
      const toSel = opts.filter((h) => HUB_STATE[h] === sl);
      const dst = sl && HUB_STATE[o] !== sl && toSel.length && Math.random() < 0.75 ? pick(toSel) : pick(opts);
      const p0 = proj(HUBS[o])!, p1 = proj(HUBS[dst])!;
      const a: LoopArc = { id: id++, o, dst, start: now, dur: 3600 + Math.random() * 1200, d: arcPath(p0, p1), p0, p1 };
      aliveRef.current = [...aliveRef.current, a]; setAlive(aliveRef.current);
    };
    const tick = (now: number) => {
      let changed = false;
      for (const a of aliveRef.current) {
        const t = (now - a.start) / a.dur;
        if (t >= 1) { changed = true; continue; }
        const head = ease(clamp01(t / GROW)), tail = ease(clamp01((t - HOLD) / (1 - HOLD)));
        const e = els.current[a.id];
        if (e?.path) { e.path.style.strokeDasharray = Math.max(0.0001, head - tail) + " 3"; e.path.style.strokeDashoffset = String(-tail); }
        if (e?.g) { if (head >= 0.999 && !e.g.classList.contains("arrived")) e.g.classList.add("arrived"); e.g.style.opacity = String(t > 0.9 ? (1 - t) / 0.1 : 1); }
      }
      if (changed) { aliveRef.current = aliveRef.current.filter((a) => (now - a.start) / a.dur < 1); setAlive(aliveRef.current); }
      if (now >= next && aliveRef.current.length < target) { spawn(now); next = now + 700 + Math.random() * 900; target = Math.random() < 0.5 ? 3 : 4; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [proj, on]);
  return { alive, els };
}

export function MapCard({ f, kind = "arbitration", setProvince, motion, initialMetric = "filed", initialLive = true, sel: selProp, onSel }: { f: Filters; kind?: Kind; setProvince: (s: string | null) => void; motion: number; initialMetric?: Metric; initialLive?: boolean; sel?: string | null; onSel?: (s: string | null) => void }) {
  const money = useMoney();
  const [ref, size] = useSize<HTMLDivElement>();
  const [metric, setMetric] = useState<Metric>(initialMetric);
  const [live, setLive] = useState(initialLive);
  const [hov, setHov] = useState<string | null>(null);
  const [tip, setTip] = useState<TipState>(null);
  const data = useMemo(() => stateValues(f), [f.period, f.type]);
  const by = Object.fromEntries(data.map((p) => [p.name, p]));
  const value = (n: string) => (by[n] ? (metric === "rate" ? by[n].rate : by[n][metric]) : 0);
  const vals = data.filter((p) => p.filed >= 5).map((p) => value(p.name));
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const tt = (v: number) => { const u = Math.max(0, (v - lo) / (hi - lo || 1)); return metric === "rate" ? u : Math.sqrt(u); };
  const color = scaleLinear<string>().domain([0, 0.5, 1]).range(RAMP).clamp(true);
  const fmtV = (v: number) => (metric === "rate" ? pct(v) : fmt(v));
  const [selLocal, setSelLocal] = useState<string | null>(null);
  // shared with the heatmap when the page passes sel / onSel
  const sel = selProp !== undefined ? selProp : selLocal;
  const setSel = onSel ?? setSelLocal;
  void setProvince;
  const touches = (a: { a: string; b: string }) => !sel || HUB_STATE[a.a] === sel || HUB_STATE[a.b] === sel;

  const W = size.w, H = 460;
  const fc: any = geo;
  const proj = useMemo(() => (W > 100 ? geoMercator().fitExtent([[W * 0.16, 34], [W * 0.84, H - 22]], fc) : null), [W]);
  const path = proj ? geoPath(proj) : null;
  const reduced = useReducedMotion();
  const { alive, els } = useArcLoop(proj as any, live && !reduced, sel);
  const ordered = [...fc.features].sort((a: any, b: any) => (a.properties.name === sel ? 1 : b.properties.name === sel ? -1 : a.properties.name === hov ? 1 : b.properties.name === hov ? -1 : 0));
  const focus = by[hov ?? sel ?? ""] ?? null;
  const D = Math.min(W * 0.96, H * 1.18);

  const arcs = proj ? ARCS.map((a, i) => {
    const p0 = proj(HUBS[a.a])!, p1 = proj(HUBS[a.b])!;
    const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
    let nx = -dy / len, ny = dx / len; if (ny > 0) { nx = -nx; ny = -ny; }
    const c = [mx + nx * len * 0.17, my + ny * len * 0.17];
    return { ...a, i, p0, p1, d: "M" + p0[0] + "," + p0[1] + "Q" + c[0] + "," + c[1] + " " + p1[0] + "," + p1[1] };
  }) : [];

  return (
    <Card id="states" className="mapcard" title="Disputes by state"
      right={<div className="map-ctrls">
        <button className={"live-t" + (live ? " on" : "")} role="switch" aria-checked={live} onClick={() => setLive(!live)}><span className="mini-switch"><i /></span>Arcs</button>
        <Segmented small label="Colour by" value={metric} onChange={setMetric} options={[{ value: "filed", label: "Filed" }, { value: "resolved", label: "Resolved" }, { value: "rate", label: "Rate" }]} />
      </div>}>
      <div className="map" ref={ref} style={{ height: H }} onMouseLeave={() => { setHov(null); setTip(null); }}>
        <div className="globe" style={{ width: D, height: D, left: (W - D) / 2, top: 4 }} aria-hidden />
        {path && proj && (
          <svg width={W} height={H} role="img" aria-label="Map of India by state">
            <defs>
              {arcs.map((a) => (
                <linearGradient key={a.i} id={"arcg" + a.i} gradientUnits="userSpaceOnUse" x1={a.p0[0]} y1={a.p0[1]} x2={a.p1[0]} y2={a.p1[1]}>
                  <stop offset="0" stopColor="#3E5C47" stopOpacity={0.25} /><stop offset=".55" stopColor="#5B6E80" stopOpacity={0.75} /><stop offset="1" stopColor="#A87579" stopOpacity={0.9} />
                </linearGradient>
              ))}
            </defs>
            <rect x={0} y={0} width={W} height={H} fill="transparent" onClick={() => setSel(null)} />
            <g className="graticule" aria-hidden>
              {[0.28, 0.5, 0.72].map((t) => <ellipse key={t} cx={W / 2} cy={4 + D * t} rx={(D / 2) * Math.sqrt(1 - Math.pow(1 - 2 * t, 2))} ry={D * 0.045} />)}
            </g>
            {ordered.map((x: any) => {
              const n = x.properties.name as string;
              const isSel = sel === n, isHov = hov === n;
              return <path key={n} d={path(x) ?? ""} fill={sel && !isSel ? (isHov ? "#E3E6E3" : "#EEF0EE") : color(tt(value(n)))} stroke={isSel ? C.forest : isHov ? "#4E5D6C" : "#fff"} strokeWidth={isSel ? 1.6 : isHov ? 1.2 : 0.7} strokeLinejoin="round"
                style={{ cursor: "pointer", transition: "fill .15s ease" }}
                onMouseEnter={() => setHov(n)} onClick={(e) => { e.stopPropagation(); setSel(isSel ? null : n); }}
                onMouseMove={(e) => by[n] && setTip({ ...relPos(e, ref.current), content: (<><b>{stateLabel(n)}</b><div className="tip-row"><span>Filed</span><span>{fmt(by[n].filed)}</span></div><div className="tip-row"><span>Resolved</span><span>{fmt(by[n].resolved)}</span></div><div className="tip-row"><span>Resolution rate</span><span>{pct(by[n].rate)}</span></div><div className="tip-hint">{isSel ? "Click again to reset" : "Click to highlight this state"}</div></>) })} />;
            })}
            {fc.features.filter((x: any) => LABELLED.includes(x.properties.name)).map((x: any) => {
              const [lx, ly] = path.centroid(x); const nd = NUDGE[x.properties.name] ?? [0, 0];
              return <text key={x.properties.name} x={lx + nd[0]} y={ly + 4 + nd[1]} textAnchor="middle" className={"m-label" + (sel && sel !== x.properties.name ? " off" : "")}>{x.properties.name}{by[x.properties.name] && <tspan x={lx + nd[0]} dy={12} className="m-num">{fmtV(value(x.properties.name))}</tspan>}</text>;
            })}
            {live && !reduced && (
              <g className="arcs loop" pointerEvents="none" shapeRendering="geometricPrecision">
                {alive.map((a) => { const off = !!sel && HUB_STATE[a.o] !== sel && HUB_STATE[a.dst] !== sel; return (
                  <g key={a.id} className={"arc" + (off ? " off" : "")} ref={(g) => { (els.current[a.id] ??= {}).g = g; }}>
                    <defs><linearGradient id={"lg" + a.id} gradientUnits="userSpaceOnUse" x1={a.p0[0]} y1={a.p0[1]} x2={a.p1[0]} y2={a.p1[1]}><stop offset="0" stopColor="#5B6E80" stopOpacity={0.3} /><stop offset="1" stopColor="#3E5C47" stopOpacity={0.95} /></linearGradient></defs>
                    <path d={a.d} pathLength={1} className="arc-loop" stroke={"url(#lg" + a.id + ")"} ref={(el) => { (els.current[a.id] ??= {}).path = el; }} style={{ strokeDasharray: "0.0001 3" }} />
                    <circle cx={a.p0[0]} cy={a.p0[1]} r={3} className="end-ring o" />
                    <circle cx={a.p1[0]} cy={a.p1[1]} r={3} className="end-ring d" />
                    <circle cx={a.p0[0]} cy={a.p0[1]} r={12} className="lrip l0" />
                    <circle cx={a.p1[0]} cy={a.p1[1]} r={12} className="lrip l1" />
                    <circle cx={a.p1[0]} cy={a.p1[1]} r={12} className="lrip l2" />
                  </g>); })}
              </g>
            )}
            {live && reduced && (
              <g key={"arcs" + motion} className="arcs" pointerEvents="none" shapeRendering="geometricPrecision">
                {arcs.map((a) => (
                  <g key={a.i} className={"arc" + (touches(a) ? "" : " off")} style={{ "--t": a.i * 0.45 + "s" } as React.CSSProperties}>
                    <path d={a.d} pathLength={1} className="arc-soft" stroke={"url(#arcg" + a.i + ")"} />
                    <circle cx={a.p0[0]} cy={a.p0[1]} r={12} className="rip rip0" stroke="#3E5C47" />
                    <circle cx={a.p1[0]} cy={a.p1[1]} r={12} className="rip rip1" stroke="#B06A6F" />
                    <circle cx={a.p1[0]} cy={a.p1[1]} r={12} className="rip rip2" stroke="#B06A6F" />
                  </g>
                ))}
                {arcs.map((a) => (
                  <g key={"d" + a.i} className={touches(a) ? "" : "hub-off"}>
                    <circle cx={a.p0[0]} cy={a.p0[1]} r={3} fill="#fff" stroke="#3E5C47" strokeWidth={1.2} />
                    <circle cx={a.p1[0]} cy={a.p1[1]} r={3} fill="#fff" stroke="#B06A6F" strokeWidth={1.2} />
                  </g>
                ))}
              </g>
            )}
          </svg>
        )}
        {live && proj && !reduced && alive.map((la) => {
          const src = ARCS.find((x) => x.a === la.o); if (!src) return null;
          const anchor = la.p0; const pp = PILL_POS[la.o] ?? [14, 0, "r"];
          const text = PILLS[kind][src.a].replace(/₹([\d.]+)L/, (_, v) => money(parseFloat(v) * 1e5));
          const est = text.length * 6.4 + 30;
          const left = pp[2] === "l" ? Math.max(8, anchor[0] + pp[0] - est) : Math.min(W - est - 8, anchor[0] + pp[0]);
          const off = !!sel && HUB_STATE[la.o] !== sel && HUB_STATE[la.dst] !== sel;
          const [v, n] = text.split(" · ");
          return (
            <div key={"lp" + la.id} className={"pill lpill " + pp[2] + (off ? " off" : "")} style={{ left, top: anchor[1] + pp[1], animationDuration: la.dur + "ms" }}>
              <i style={{ background: "#3E5C47" }} />{n ? <><span className="pill-v">{v}</span><span className="pill-sep">·</span><span className="pill-n">{n}</span></> : text}
            </div>
          );
        })}
        {live && proj && reduced && arcs.map((a) => {
          const anchor = a.at === "a" ? a.p0 : a.p1; const pp = PILL_POS[a.at === "a" ? a.a : a.b] ?? [14, 0, "r"];
          const text = PILLS[kind][a.a].replace(/₹([\d.]+)L/, (_, v) => money(parseFloat(v) * 1e5));
          const est = text.length * 6.4 + 30;
          const left = pp[2] === "l" ? Math.max(8, anchor[0] + pp[0] - est) : Math.min(W - est - 8, anchor[0] + pp[0]);
          return (
            <div key={"p" + a.i + motion} className={"pill " + pp[2] + (touches(a) ? "" : " off")} style={{ left, top: anchor[1] + pp[1], animationDelay: a.i * -2.1 + "s" }}>
              <i style={{ background: a.i % 2 ? "#5B6E80" : "#3E5C47" }} />{(() => { const [v, n] = text.split(" · "); return n ? <><span className="pill-v">{v}</span><span className="pill-sep">·</span><span className="pill-n">{n}</span></> : text; })()}
            </div>
          );
        })}
        <Tip tip={tip} bounds={size} />
      </div>
      <div className="map-foot">
        <div className="m-legend"><span>{fmtV(lo)}</span><i style={{ background: "linear-gradient(90deg," + RAMP.join(",") + ")" }} /><span>{fmtV(hi)}</span></div>
        {focus ? (
          <div className="m-focus"><b>{stateLabel(focus.name)}</b><span>{fmt(focus.filed)} filed</span><span>{pct(focus.rate)} resolved</span></div>
        ) : <div className="m-focus"><span className="muted">Click a state to highlight it</span></div>}
      </div>
    </Card>
  );
}
