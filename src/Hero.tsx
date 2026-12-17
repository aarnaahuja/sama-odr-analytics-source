import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { area, line, curveMonotoneX } from "d3-shape";
import { scaleLinear, scalePoint } from "d3-scale";
import { MEDIAN_DAYS, Model, Period, REGISTERED_BFIS } from "./data";
import { gc, mk } from "./Creative";
import { C, Card, Segmented, Tip, TipState, Trend, fmt, pct, relPos, useMoney, useSize } from "./ui";

function Spark({ vals, color = C.forest }: { vals: number[]; color?: string }) {
  if (vals.length < 2) return null;
  const w = 72, h = 22, max = Math.max(...vals), min = Math.min(...vals);
  const x = (i: number) => (i / (vals.length - 1)) * (w - 4) + 2;
  const y = (v: number) => h - 3 - ((v - min) / (max - min || 1)) * (h - 6);
  const d = vals.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1)).join("");
  return <svg className="spark" width={w} height={h} aria-hidden><path d={d} fill="none" stroke={color} strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" /><circle cx={x(vals.length - 1)} cy={y(vals[vals.length - 1])} r={2.4} fill={color} /></svg>;
}

export function KpiStrip({ m, bfi }: { m: Model; bfi: boolean }) {
  const money = useMoney();
  const rate = m.resolved / (m.referred || 1);
  return (
    <div className={"kstrip" + (bfi ? " five" : "")}>
      <div className="kpi" title="Formal disputes registered in the period">
        <label>Disputes registered</label>
        <div className="kpi-v">{fmt(m.registered)}</div>
        <div className="kpi-s"><Trend now={m.registered} prev={m.prev.registered} suffix="" /><Spark vals={m.series.map((s) => s.filed)} /></div>
      </div>
      <div className="kpi" title={money(m.claimValue / (m.registered || 1)) + " average claim"}>
        <label>Claim value</label>
        <div className="kpi-v">{money(m.claimValue)}</div>
        <div className="kpi-s"><Trend now={m.claimValue} prev={m.prevClaim} suffix="" /></div>
      </div>
      <div className="kpi" title={pct(m.referred / (m.registered || 1)) + " of registered disputes"}>
        <label>Referred for ODR</label>
        <div className="kpi-v">{fmt(m.referred)}</div>
        <div className="kpi-s"><Trend now={m.referred} prev={m.prev.referred} suffix="" /></div>
      </div>
      <div className="kpi" title={pct(rate) + " of referred disputes"}>
        <label>Resolved in ODR</label>
        <div className="kpi-v">{fmt(m.resolved)}</div>
        <div className="kpi-s"><Trend now={m.resolved} prev={m.prev.resolved} suffix="" /><Spark vals={m.series.map((s) => s.resolved)} color={C.slate} /></div>
      </div>
      {bfi && (
        <div className="kpi bfi" id="bfi" title="Banks, NBFCs & fintechs · optional preview">
          <label>Institutions</label>
          <div className="kpi-v">{REGISTERED_BFIS}</div>
          <div className="kpi-s"><span className="prev-tag">Preview</span></div>
        </div>
      )}
    </div>
  );
}

export function AreaCard({ m, period, motion, title = "Filed vs resolved", rLabel = "Resolved", partialLast = false, tag, hint, single = false, fLabel = "Filed" }: { m: Model; period: Period; motion: number; title?: string; rLabel?: string; partialLast?: boolean; tag?: React.ReactNode; hint?: string; single?: boolean; fLabel?: string }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const [gran, setGran] = useState<"month" | "quarter">("month");
  const [hi, setHi] = useState<number | null>(null);
  const [tip, setTip] = useState<TipState>(null);
  const daily = period === "30d";
  const canQ = period === "6m" || period === "12m";
  const g = canQ ? gran : "month";
  const pts = useMemo(() => {
    if (g === "month") return m.series;
    const out: typeof m.series = [];
    const offset = 12 - m.series.length;
    for (let i = 0; i < m.series.length; i += 3) {
      const s = m.series.slice(i, i + 3);
      out.push({ label: "Q" + (Math.floor((offset + i) / 3) + 1), filed: s.reduce((a, b) => a + b.filed, 0), resolved: s.reduce((a, b) => a + b.resolved, 0) });
    }
    return out;
  }, [m, g]);

  const W = size.w, H = size.h, mt = 16, mr = 112, mb = 28, ml = 36;
  const ymax = Math.max(1, ...pts.map((p) => Math.max(p.filed, p.resolved)));
  const y = scaleLinear().domain([0, ymax * 1.08]).nice(4).range([H - mb, mt]);
  const x = scalePoint<string>().domain(pts.map((p) => p.label)).range([ml + 8, W - mr]);
  const curve = curveMonotoneX;
  type P = (typeof pts)[0];
  const dF = line<P>().x((d) => x(d.label)!).y((d) => y(d.filed)).curve(curve)(pts) ?? "";
  const dR = line<P>().x((d) => x(d.label)!).y((d) => y(d.resolved)).curve(curve)(pts) ?? "";
  const dA = area<P>().x((d) => x(d.label)!).y0(H - mb).y1((d) => y(d.filed)).curve(curve)(pts) ?? "";
  const last = pts[pts.length - 1];
  let yF = y(last?.filed ?? 0), yR = y(last?.resolved ?? 0);
  if (Math.abs(yF - yR) < 30) { const mid = (yF + yR) / 2; const up = yF <= yR; yF = mid + (up ? -15 : 15); yR = mid + (up ? 15 : -15); }

  const fRef = useRef<SVGPathElement>(null), rRef = useRef<SVGPathElement>(null);
  const animKey = motion + "|" + period + "|" + g + "|" + m.registered;
  const [drawn, setDrawn] = useState(false);
  useLayoutEffect(() => {
    if (W < 50) return;
    setDrawn(false);
    const run = (el: SVGPathElement | null, ms: number, delay: number) => {
      if (!el) return;
      const len = el.getTotalLength();
      el.style.transition = "none";
      el.style.strokeDasharray = len + " " + len;
      el.style.strokeDashoffset = String(len);
      el.getBoundingClientRect();
      el.style.transition = "stroke-dashoffset " + ms + "ms cubic-bezier(.45,.05,.2,1) " + delay + "ms";
      el.style.strokeDashoffset = "0";
    };
    run(fRef.current, 1400, 0);
    run(rRef.current, 1400, 180);
    const t = setTimeout(() => setDrawn(true), 1500);
    return () => clearTimeout(t);
  }, [animKey, W > 50]);

  const tickEvery = daily ? 5 : g === "month" ? 2 : 1;
  const onMove = (e: React.MouseEvent) => {
    const { x: mx } = relPos(e, ref.current);
    let best = 0, bd = 1e9;
    pts.forEach((p, i) => { const d = Math.abs(x(p.label)! - mx); if (d < bd) { bd = d; best = i; } });
    setHi(best);
    const p = pts[best];
    setTip({ x: x(p.label)!, y: y(p.filed) + 40, content: (<><b>{p.label}{daily ? "" : " 2026"}{partialLast && best === pts.length - 1 && g === "month" ? " (1–14)" : ""}</b>
      <div className="tip-row"><span><i className="dot" style={{ background: C.forest }} />{fLabel}</span><span>{fmt(p.filed)}</span></div>
      {!single && <><div className="tip-row"><span><i className="dot" style={{ background: C.slate }} />{rLabel}</span><span>{fmt(p.resolved)}</span></div>
      <div className="tip-row"><span>{rLabel} ÷ filed</span><span>{pct(p.resolved / (p.filed || 1), 1)}</span></div></>}{hint && <div className="tip-hint">{hint}</div>}</>) });
  };
  return (
    <Card title={title} tag={tag} className="area-card"
      right={<Segmented small label="Group by" value={daily ? "month" : g} onChange={setGran} options={daily ? [{ value: "month", label: "Daily" }] : [{ value: "month", label: "Monthly" }, { value: "quarter", label: "Quarterly", disabled: !canQ }]} />}>
      <div className="area-plot" ref={ref} onMouseLeave={() => { setHi(null); setTip(null); }}>
        {W > 50 && H > 50 && last && (
          <svg width={W} height={H} onMouseMove={onMove}>
            <defs>
              <linearGradient id="sageFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={C.forest} stopOpacity=".14" /><stop offset="1" stopColor={C.forest} stopOpacity="0" /></linearGradient>
            </defs>
            {y.ticks(3).map((t) => (<g key={t}><line x1={ml} x2={W - mr + 8} y1={y(t)} y2={y(t)} className="gridl" /><text x={ml - 10} y={y(t) + 4} textAnchor="end" className="axis">{t >= 1000 ? fmt(t / 1000) + "k" : fmt(t)}</text></g>))}
            {pts.map((p, i) => (i % tickEvery === 0 || i === pts.length - 1) && (pts.length - 1 - i >= tickEvery / 2 || i === pts.length - 1) ? <text key={p.label} x={x(p.label)} y={H - 6} textAnchor="middle" className="axis">{daily ? p.label.replace("Dec ", "") : p.label}</text> : null)}
            <path key={"a" + animKey} d={dA} fill="url(#sageFill)" className="area-fill" />
            {!single && <path ref={rRef} d={dR} fill="none" stroke={C.slate} strokeWidth={1.6} strokeLinecap="round" />}
            <path ref={fRef} d={dF} fill="none" stroke={C.forest} strokeWidth={2.2} strokeLinecap="round" />
            <g className={"endlabels" + (drawn ? " on" : "")}>
              <circle cx={x(last.label)} cy={y(last.filed)} r={3.5} fill={C.forest} stroke="#fff" strokeWidth={1.5} />
              {!single && <circle cx={x(last.label)} cy={y(last.resolved)} r={3.2} fill="#fff" stroke={C.slate} strokeWidth={1.6} />}
              <text x={x(last.label)! + 12} y={yF + 4} className="end-l" fill={C.forest}>{fLabel} <tspan fontWeight={600}>{fmt(last.filed)}</tspan></text>
              {!single && <text x={x(last.label)! + 12} y={yR + 4} className="end-l" fill={C.slateD}>{rLabel} <tspan fontWeight={600}>{fmt(last.resolved)}</tspan></text>}
            </g>
            {hi != null && (<g>
              <line x1={x(pts[hi].label)} x2={x(pts[hi].label)} y1={mt} y2={H - mb} stroke="#CBD2CD" strokeDasharray="2 3" />
              <circle cx={x(pts[hi].label)} cy={y(pts[hi].filed)} r={4} fill={C.forest} stroke="#fff" strokeWidth={1.5} />
              {!single && <circle cx={x(pts[hi].label)} cy={y(pts[hi].resolved)} r={3.5} fill="#fff" stroke={C.slate} strokeWidth={1.6} />}
            </g>)}
          </svg>
        )}
        <Tip tip={tip} bounds={size} />
      </div>
    </Card>
  );
}

const SEG = [
  { label: "Pre-mediation", color: C.forest },
  { label: "Mediation", color: C.sage },
  { label: "Arbitration", color: C.sage2 },
];
export function ResolutionCard({ m }: { m: Model }) {
  const [hov, setHov] = useState<number | null>(null);
  const vals = [m.preRes, m.medRes, m.arbRes];
  const ref = m.referred || 1;
  const rate = m.resolved / ref;
  const prevRate = m.prev.resolved / (m.prev.referred || 1);
  let acc = 0;
  return (
    <Card title="Resolution rate" className="res-card">
      <div className="res-top">
        <span className="res-v">{pct(rate)}</span>
        <span className={"res-d " + (rate >= prevRate ? "up" : "down")}>{(rate - prevRate >= 0 ? "+" : "−") + Math.abs((rate - prevRate) * 100).toFixed(1)} pts</span>
      </div>
      <div className="res-bar">
        {vals.map((v, i) => {
          const w = (v / ref) * 100;
          const el = <span key={i} style={{ left: acc + "%", width: w + "%", background: SEG[i].color, ...gc(SEG[i].color) }} className={mk(hov === i, hov != null)} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} />;
          acc += w;
          return el;
        })}
      </div>
      <ul className="res-stages">
        {SEG.map((sg, i) => (
          <li key={sg.label} className={hov === i ? "hl" : hov != null ? "dim" : ""} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
            <span><i style={{ background: sg.color }} />{sg.label}</span><b>{fmt(vals[i])}</b><em>{pct(vals[i] / ref)}</em>
          </li>
        ))}
      </ul>
    </Card>
  );
}
