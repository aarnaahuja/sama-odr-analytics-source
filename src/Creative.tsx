import React, { useMemo, useState } from "react";
import { area, curveBasis, stack, stackOffsetWiggle, stackOrderInsideOut } from "d3-shape";
import { scaleLinear, scaleLog, scalePoint } from "d3-scale";
import { AVG_DAYS, CLAIM_WEIGHT, Filters, LANGS, MEDIAN_DAYS, MONTHS, Model, NEUTRALS, NeutralKind, SETTLE_RATE, STAGES, STATES, TARGET_DAYS, ageBySex, durations, split, stateLabel, typeMonthly } from "./data";
import { C, Card, Segmented, Tip, TipState, fmt, pct, relPos, useMoney, useSize } from "./ui";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
/** Linked-highlight helpers: marks glow in their own colour, the rest dim. */
export const gc = (hex: string) => ({ "--gc": hex + "80" } as React.CSSProperties);
export const mk = (on: boolean, any: boolean) => "mk" + (any ? (on ? " glow" : " dim") : "");

/* ---------- 1. Waffle: outcomes of referred disputes ---------- */
const OUT = [
  { k: "preRes", label: "Pre-mediation", color: C.forest },
  { k: "medRes", label: "Mediation", color: C.sage },
  { k: "arbRes", label: "Arbitration", color: C.sage2 },
  { k: "withdrawn", label: "Withdrawn", color: C.sandD },
  { k: "inProgress", label: "In progress", color: "#D9DEE3" },
] as const;
export function OutcomeWaffle({ m }: { m: Model }) {
  const [hov, setHov] = useState<number | null>(null);
  const vals = OUT.map((o) => m[o.k] as number);
  const cells = split(100, vals);
  const ref = m.referred || 1;
  const seq: number[] = [];
  cells.forEach((c, i) => { for (let j = 0; j < c; j++) seq.push(i); });
  return (
    <Card title="Outcomes of referred disputes" className="waffle-card">
      <div className="waffle-wrap">
        <div className="waffle" role="img" aria-label="Waffle chart of outcomes, one square per 1% of referred disputes">
          {seq.map((g, i) => <i key={i} style={{ background: OUT[g].color, animationDelay: ((i % 10) + Math.floor(i / 10)) * 22 + "ms", ...gc(OUT[g].color) }} className={mk(hov === g, hov != null)} onMouseEnter={() => setHov(g)} onMouseLeave={() => setHov(null)} />)}
        </div>
        <ul className="wkey">
          <li className="wkey-h">Resolved in</li>
          {OUT.map((o, i) => (
            <React.Fragment key={o.k}>
              {i === 3 && <li className="wkey-gap" />}
              <li className={hov === i ? "hl" : hov != null ? "lo" : ""} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
                <i style={{ background: o.color }} /><span>{o.label}</span><b>{fmt(vals[i])}</b><em>{pct(vals[i] / ref)}</em>
              </li>
            </React.Fragment>
          ))}
        </ul>
      </div>
      <div className="cnote">1 square = 1% of {fmt(m.referred)} referred</div>
    </Card>
  );
}

/* ---------- 2. Bullet bars: claimed vs settled ---------- */
export function ClaimSettled({ m, only }: { m: Model; only?: number }) {
  const money = useMoney();
  const [hov, setHov] = useState<number | null>(null);
  const avg = m.claimValue / (m.registered || 1);
  const res = [m.preRes, m.medRes, m.arbRes];
  const claimed = res.map((r, i) => r * avg * CLAIM_WEIGHT[i]);
  const settled = claimed.map((c, i) => c * SETTLE_RATE[i]);
  const max = Math.max(1, ...claimed);
  const idx = only == null ? STAGES.map((_, i) => i) : [only];
  const sS = sum(idx.map((i) => settled[i])), sC = sum(idx.map((i) => claimed[i]));
  return (
    <Card title={only === 2 ? "Claimed vs awarded" : "Claimed vs settled"} className="bul-card">
      <div className="bul-top"><span className="bul-v">{money(sS)}</span><span className="bul-s">{only === 2 ? "awarded" : "settled"} of {money(sC)} claimed</span></div>
      <div className="bul-rows">
        {STAGES.map((s, i) => idx.includes(i) && (
          <div className={"bul-row" + (hov === i ? " hl" : hov != null ? " lo" : "")} key={s} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
            <span className="bul-name">{s}</span>
            <div className="bul-track"><i className={"bc " + mk(hov === i, hov != null)} style={{ width: (claimed[i] / max) * 100 + "%", ...gc(C.sage2) }} /><i className={"bs " + mk(hov === i, hov != null)} style={{ width: (settled[i] / max) * 100 + "%", animationDelay: i * 120 + "ms", ...gc(C.forest) }} />
              {hov === i && <span className="bul-tip">{money(settled[i])} of {money(claimed[i])}</span>}</div>
            <b>{pct(SETTLE_RATE[i])}</b>
          </div>
        ))}
      </div>
      <div className="bul-key"><span><i className="c" />Claimed</span><span><i className="s" />{only === 2 ? "Awarded" : "Settled"}</span><span className="bul-key-r">% recovered</span></div>
    </Card>
  );
}

/* ---------- 3. Streamgraph: disputes over time by type ---------- */
const TPAL = [C.forest, C.sage, C.sage2, C.slateD, C.slate, C.sandD, C.roseL, "#BFCDC2"];
export function TypeStream({ f, onPick }: { f: Filters; onPick: (t: string | null) => void }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const [hov, setHov] = useState<number | null>(null);
  const [tip, setTip] = useState<TipState>(null);
  const rows = useMemo(() => typeMonthly(f), [f.province]);
  const W = size.w, H = 300, ml = 4, mr = 4, mt = 8, mb = 26;
  const data = MONTHS.map((_, mi) => Object.fromEntries(rows.map((r, i) => [String(i), r.vals[mi]])));
  const series = stack<Record<string, number>>().keys(rows.map((_, i) => String(i))).offset(stackOffsetWiggle).order(stackOrderInsideOut)(data);
  const lo = Math.min(...series.flatMap((s) => s.map((d) => d[0]))), hi = Math.max(...series.flatMap((s) => s.map((d) => d[1])));
  const x = scalePoint<number>().domain(MONTHS.map((_, i) => i)).range([ml, W - mr]);
  const y = scaleLinear().domain([lo, hi]).range([H - mb, mt]);
  const ar = area<any>().x((_, i) => x(i)!).y0((d) => y(d[0])).y1((d) => y(d[1])).curve(curveBasis);
  const sel = f.type ? rows.findIndex((r) => r.full === f.type) : -1;
  const color = (i: number) => (sel >= 0 ? (i === sel ? C.forest : "#E4E8E5") : TPAL[i]);
  const labels = series.map((s, i) => {
    let best = 1, th = 0;
    for (let k = 2; k <= 9; k++) { const t = y(s[k][0]) - y(s[k][1]); if (t > th) { th = t; best = k; } }
    return { i, k: best, th, cy: (y(s[best][0]) + y(s[best][1])) / 2 };
  }).filter((l) => l.th >= 22 && (sel < 0 || l.i === sel));
  const onMove = (e: React.MouseEvent, i: number) => {
    const p = relPos(e, ref.current);
    let k = 0, bd = 1e9; MONTHS.forEach((_, j) => { const d = Math.abs(x(j)! - p.x); if (d < bd) { bd = d; k = j; } });
    setHov(i);
    setTip({ ...p, content: <><b>{rows[i].name}</b><div className="tip-row"><span>{MONTHS[k]} 2026</span><span>{fmt(rows[i].vals[k])}</span></div><div className="tip-row"><span>Year</span><span>{fmt(sum(rows[i].vals))}</span></div><div className="tip-hint">Click to filter</div></> });
  };
  return (
    <Card title="Disputes over time, by type" className="stream-card">
      <div className="stream" ref={ref} style={{ height: H }} onMouseLeave={() => { setHov(null); setTip(null); }}>
        {W > 100 && (
          <svg width={W} height={H}>
            {series.map((s, i) => (
              <path key={i} d={ar(s as any) ?? ""} fill={color(i)} className={"stream-l " + mk(hov === i, hov != null)} style={{ animationDelay: i * 60 + "ms", ...gc(color(i)) }} onMouseMove={(e) => onMove(e, i)} onClick={() => onPick(sel === i ? null : rows[i].full)} />
            ))}
            {labels.map((l) => (
              <text key={l.i} x={x(l.k)} y={l.cy + 4} textAnchor="middle" className={"stream-t" + ([0, 3].includes(l.i) || sel === l.i ? " inv" : "") + (hov != null && hov !== l.i ? " lo" : "")} pointerEvents="none">{rows[l.i].name}</text>
            ))}
            {MONTHS.map((mo, i) => (i % 2 === 0 || i === 11) && <text key={mo} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === 11 ? "end" : "middle"} className="axis">{mo}</text>)}
          </svg>
        )}
        <Tip tip={tip} bounds={{ w: size.w, h: H }} />
      </div>
    </Card>
  );
}

/* ---------- 4. Beeswarm: resolution time per dispute, by stage ---------- */
function swarm(xs: number[], dia: number, maxOff: number) {
  const idx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  const ys = new Array(xs.length).fill(0);
  const placed: number[] = [];
  for (const i of idx) {
    const bans: [number, number][] = [];
    for (let k = placed.length - 1; k >= 0; k--) {
      const j = placed[k]; const dx = xs[i] - xs[j];
      if (dx > dia) break;
      const h = Math.sqrt(dia * dia - dx * dx); bans.push([ys[j] - h, ys[j] + h]);
    }
    const cands = [0, ...bans.flatMap((b) => [b[0] - 0.01, b[1] + 0.01])].sort((a, b) => Math.abs(a) - Math.abs(b));
    let yv = cands.find((c) => bans.every((b) => c <= b[0] || c >= b[1])) ?? 0;
    yv = Math.max(-maxOff, Math.min(maxOff, yv));
    ys[i] = yv; placed.push(i);
  }
  return ys;
}
const TICKS: [number, string][] = [[1, "1d"], [7, "1w"], [14, "2w"], [30, "1m"], [60, "2m"], [120, "4m"], [240, "8m"]];
export function ResolutionSpread({ stages = [0, 1, 2] }: { stages?: number[] }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const [lane, setLane] = useState<number | null>(null);
  const [tip, setTip] = useState<TipState>(null);
  const W = size.w, rowH = stages.length === 1 ? 170 : 112, ml = 132, mr = 16, top = 8, H = top + rowH * stages.length + 26, r = 2.6;
  const x = scaleLog().domain([1, 240]).range([ml, W - mr]).clamp(true);
  const rows = useMemo(() => (W < 300 ? [] : stages.map((i) => { const ds = durations(i, 170); const xs = ds.map((d) => x(Math.max(1, d))); const ys = swarm(xs, r * 2 + 0.7, rowH / 2 - 8); return ds.map((d, k) => ({ d, x: xs[k], y: ys[k] })); })), [W, stages.join()]);
  const dayCount = rows.map((pts) => { const c: Record<number, number> = {}; pts.forEach((p) => { const d = Math.max(1, Math.round(p.d)); c[d] = (c[d] ?? 0) + 1; }); return c; });
  return (
    <Card title="Resolution time per dispute" className="swarm-card"
      right={<div className="sw-key"><span><i className="dot in" />Within target</span><span><i className="dot out" />Past target</span><span><i className="ln med" />Median</span><span><i className="ln avg" />Average</span></div>}>
      <div className="swarm" ref={ref} style={{ height: H }} onMouseLeave={() => setTip(null)}>
        {W > 300 && (
          <svg width={W} height={H}>
            {TICKS.map(([t, l]) => <g key={t}><line x1={x(t)} x2={x(t)} y1={top} y2={H - 22} className="gridl" /><text x={x(t)} y={H - 6} textAnchor="middle" className="axis">{l}</text></g>)}
            {rows.map((pts, li) => {
              const i = stages[li];
              const cy = top + rowH * li + rowH / 2;
              return (
                <g key={i} className={"sw-lane" + (lane === i ? " on" : lane != null ? " lo" : "")} onMouseEnter={() => stages.length > 1 && setLane(i)} onMouseLeave={() => setLane(null)}>
                  <rect x={0} y={cy - rowH / 2} width={W} height={rowH} fill="transparent" />
                  <text x={0} y={cy - 10} className="sw-name">{STAGES[i]}</text>
                  <text x={0} y={cy + 7} className="sw-sub"><tspan className="sw-b">{MEDIAN_DAYS[i]}d</tspan> median · {AVG_DAYS[i]}d avg</text>
                  <text x={0} y={cy + 23} className="sw-sub sw-n">{fmt(pts.length)} disputes</text>
                  <line x1={x(TARGET_DAYS[i])} x2={x(TARGET_DAYS[i])} y1={cy - rowH / 2 + 6} y2={cy + rowH / 2 - 6} className="sw-target" />
                  <text x={x(TARGET_DAYS[i]) + 4} y={cy - rowH / 2 + 14} className="sw-tl">{TARGET_DAYS[i]}d target</text>
                  <g className={"sw-dots " + mk(lane === i, lane != null)} style={gc(C.sage)}>
                  {pts.map((p, k) => (
                    <circle key={k} cx={p.x} cy={cy + p.y} r={r} className={"sw-dot" + (p.d > TARGET_DAYS[i] ? " out" : "")} style={{ animationDelay: (k % 40) * 12 + i * 120 + "ms" }}
                      onMouseEnter={(e) => { const d = Math.max(1, Math.round(p.d)); const n = dayCount[li][d]; setTip({ ...relPos(e, ref.current), content: <><b>{STAGES[i]}</b><div className="tip-big">{n} {n === 1 ? "dispute" : "disputes"}</div><div className="tip-row"><span>{n === 1 ? "Resolved in" : "All resolved in"}</span><span>{d} {d === 1 ? "day" : "days"}</span></div>{d > TARGET_DAYS[i] && <div className="tip-hint">Past the {TARGET_DAYS[i]}-day target</div>}</> }); }} />
                  ))}
                  </g>
                  <line x1={x(MEDIAN_DAYS[i])} x2={x(MEDIAN_DAYS[i])} y1={cy - rowH / 2 + 12} y2={cy + rowH / 2 - 12} className="sw-med" />
                  <line x1={x(AVG_DAYS[i])} x2={x(AVG_DAYS[i])} y1={cy - rowH / 2 + 12} y2={cy + rowH / 2 - 12} className="sw-avg" />
                </g>
              );
            })}
          </svg>
        )}
        <Tip tip={tip} bounds={{ w: size.w, h: H }} />
      </div>
    </Card>
  );
}

/* ---------- 5. Back-to-back age pyramid by sex ---------- */
export function NeutralPyramid({ kind, sel }: { kind: NeutralKind; sel: string | null }) {
  const [hs, setHs] = useState<"w" | "m" | null>(null);
  const [ha, setHa] = useState<number | null>(null);
  const any = hs != null || ha != null;
  const lit = (side: "w" | "m", k: number) => (hs == null || hs === side) && (ha == null || ha === k);
  const idx = sel ? STATES.findIndex((s) => s.name === sel) : -1;
  const rows = ageBySex(kind, idx);
  const total = sum(rows.map((r) => r.w + r.m));
  const women = sum(rows.map((r) => r.w));
  const max = Math.max(1, ...rows.flatMap((r) => [r.w, r.m]));
  return (
    <Card title={kind === "mediators" ? "Mediators" : "Arbitrators"} className="py-card" right={<span className="scope">{sel ? stateLabel(sel) : "All India"}</span>}>
      <div className="py-top"><span className="py-v">{fmt(total)}</span><span className="py-s">{pct(women / (total || 1))} women</span></div>
      <div className="py">
        <div className="py-head"><span className={hs === "w" ? "hl" : hs ? "lo" : ""} onMouseEnter={() => setHs("w")} onMouseLeave={() => setHs(null)}>Women</span><span /><span className={hs === "m" ? "hl" : hs ? "lo" : ""} onMouseEnter={() => setHs("m")} onMouseLeave={() => setHs(null)}>Men</span></div>
        {[...rows].reverse().map((r, k) => (
          <div className="py-row" key={r.age}>
            <div className="py-l" onMouseEnter={() => { setHs("w"); setHa(k); }} onMouseLeave={() => { setHs(null); setHa(null); }}><em className={any && !lit("w", k) ? "lo" : ""}>{fmt(r.w)}</em><i className={mk(lit("w", k), any)} style={{ width: (r.w / max) * 100 + "%", animationDelay: k * 70 + "ms", ...gc(C.rose) }} /></div>
            <span className={"py-age" + (ha === k ? " hl" : "")} onMouseEnter={() => setHa(k)} onMouseLeave={() => setHa(null)}>{r.age}</span>
            <div className="py-r" onMouseEnter={() => { setHs("m"); setHa(k); }} onMouseLeave={() => { setHs(null); setHa(null); }}><i className={mk(lit("m", k), any)} style={{ width: (r.m / max) * 100 + "%", animationDelay: k * 70 + "ms", ...gc(C.slate) }} /><em className={any && !lit("m", k) ? "lo" : ""}>{fmt(r.m)}</em></div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ---------- 6. Language dot-matrix by state ---------- */
export function LanguageMatrix({ kind: k0, sel, setSel }: { kind: NeutralKind; sel: string | null; setSel: (s: string | null) => void }) {
  const kind = k0;
  const [hr, setHr] = useState<number | null>(null);
  const [hc, setHc] = useState<number | null>(null);
  const anyH = hr != null || hc != null;
  const litC = (ri: number, li: number) => (hr != null && hc != null ? ri === hr || li === hc : hr != null ? ri === hr : li === hc);
  const d = NEUTRALS[kind];
  const order = STATES.map((s, i) => ({ i, name: s.name, t: d.totals[i] })).sort((a, b) => b.t - a.t);
  let rows = order.slice(0, 8);
  const si = sel ? STATES.findIndex((s) => s.name === sel) : -1;
  if (si >= 0 && !rows.some((r) => r.i === si)) rows = [...rows.slice(0, 7), order.find((o) => o.i === si)!];
  const all = { i: -1, name: "All India", t: sum(d.totals) };
  const val = (li: number, s: number) => (s < 0 ? sum(d.language.rows[li]) : d.language.rows[li][s]);
  const maxR = 10;
  return (
    <Card title="Languages by state" className="lm-card"
>
      <div className="lm" style={{ "--n": LANGS.length } as React.CSSProperties}>
        <span />
        {LANGS.map((l, li) => <span key={l} className={"lm-col" + (hc === li ? " hl" : "")} onMouseEnter={() => setHc(li)} onMouseLeave={() => setHc(null)}>{l}</span>)}
        <span className="lm-col r">Total</span>
        {[all, ...rows].map((r, ri) => (
          <React.Fragment key={r.name}>
            <button className={"lm-row" + (r.i === si ? " sel" : "") + (r.i < 0 ? " all" : "") + (hr === ri ? " hl" : "")} onMouseEnter={() => setHr(ri)} onMouseLeave={() => setHr(null)} onClick={() => setSel(r.i < 0 || r.i === si ? null : r.name)}>{r.i < 0 ? r.name : stateLabel(r.name)}</button>
            {LANGS.map((l, li) => {
              const v = val(li, r.i); const s = v / (r.t || 1);
              return <span key={l} className={"lm-cell" + (r.i === si ? " sel" : "")} onMouseEnter={() => { setHr(ri); setHc(li); }} onMouseLeave={() => { setHr(null); setHc(null); }}>
                {v > 0 && <i className={mk(litC(ri, li), anyH)} style={{ width: Math.max(3, Math.sqrt(s) * maxR * 2), height: Math.max(3, Math.sqrt(s) * maxR * 2), animationDelay: (ri * 9 + li) * 10 + "ms", ...gc(C.forest) }} />}
              </span>;
            })}
            <b className="lm-t">{fmt(r.t)}</b>
          </React.Fragment>
        ))}
      </div>
      <div className="cnote">{hr != null && hc != null ? (() => { const r = [all, ...rows][hr]; const v = val(hc, r.i); return <span className="lm-read"><b>{LANGS[hc]}</b> · {fmt(v)} of {fmt(r.t)} {kind}{r.i < 0 ? "" : " in " + stateLabel(r.name)} ({pct(v / (r.t || 1))})</span>; })() : <>Dot area = share of {kind} who work in that language</>}</div>
    </Card>
  );
}
