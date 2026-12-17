import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

// Muted Sama palette (from www.sama.live), with deliberate contrast steps
export const C = {
  forest: "#3E5C47", sage: "#63806B", sage2: "#9AB09F", sage3: "#D4E0D7", sage4: "#EFF4F0",
  slateD: "#4E5D6C", slate: "#7C8A99", slateL: "#E3E7EC",
  rose: "#A85D63", roseL: "#C78B90", sand: "#DDD6CA", sandD: "#C4B8A4",
  ink: "#17201B", text: "#3B443F", grey: "#6B736E", faint: "#9AA19C", line: "#E4E7E4",
};
export const nf = new Intl.NumberFormat("en-IN");
export const fmt = (n: number) => nf.format(Math.round(n));
export const pct = (n: number, d = 0) => (isFinite(n) ? (n * 100).toFixed(d) : "0") + "%";

export type Cur = "INR" | "USD";
export const USD_RATE = 84; // example conversion rate
export const CurCtx = createContext<Cur>("INR");
export function moneyFmt(n: number, cur: Cur) {
  if (cur === "USD") {
    const u = n / USD_RATE;
    if (u >= 1e6) return "$" + (u / 1e6).toFixed(2) + "M";
    if (u >= 1e4) return "$" + (u / 1e3).toFixed(0) + "K";
    if (u >= 1e3) return "$" + (u / 1e3).toFixed(1) + "K";
    return "$" + Math.round(u);
  }
  if (n >= 1e9) return "₹" + (n / 1e7).toFixed(0) + " Cr";
  if (n >= 1e7) return "₹" + (n / 1e7).toFixed(1) + " Cr";
  if (n >= 1e5) return "₹" + (n / 1e5).toFixed(n >= 1e6 ? 1 : 2).replace(/\.?0+$/, "") + "L";
  return "₹" + nf.format(Math.round(n));
}
export function useMoney() { const c = useContext(CurCtx); return (n: number) => moneyFmt(n, c); }
export function useCur() { return useContext(CurCtx); }

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export const FooterCtx = createContext<React.ReactNode>(null);
/** True inside cards that show example (not Samay) data; Card then shows a quiet "Example data" tag. */
export const ExampleCtx = createContext(false);
export function Card(props: { title: string; sub?: string; insight?: React.ReactNode; right?: React.ReactNode; tag?: React.ReactNode; className?: string; id?: string; children: React.ReactNode }) {
  const ex = useContext(ExampleCtx);
  return (
    <section className={"card " + (props.className ?? "")} id={props.id}>
      <header className="card-head">
        <div className="card-titles">
          <h2>{props.title}{props.tag}{ex && <span className="ex-tag" title="No Samay data for this card yet">Example data</span>}</h2>
          {props.sub && <p>{props.sub}</p>}
        </div>
        {props.right && <div className="card-right">{props.right}</div>}
      </header>
      {props.children}
    </section>
  );
}


export function Segmented<T extends string | number>(props: { value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void; label?: string; small?: boolean }) {
  return (
    <div className={"seg" + (props.small ? " sm" : "")} role="tablist" aria-label={props.label}>
      {props.options.map((o) => (
        <button key={String(o.value)} role="tab" aria-selected={o.value === props.value} disabled={o.disabled} className={o.value === props.value ? "on" : ""} onClick={() => props.onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Trend({ now, prev, suffix = "vs previous period" }: { now: number; prev: number; suffix?: string }) {
  if (!prev) return <span className="trend flat">No earlier data</span>;
  const d = (now - prev) / prev;
  const up = d >= 0;
  return (
    <span className={"trend " + (up ? "up" : "down")}>
      <svg width="8" height="8" viewBox="0 0 10 10" aria-hidden><path d={up ? "M5 1.5 9 7.5H1z" : "M5 8.5 9 2.5H1z"} fill="currentColor" /></svg>
      {Math.abs(d * 100).toFixed(1)}%{suffix && <em>{suffix}</em>}
    </span>
  );
}

export type TipState = { x: number; y: number; content: React.ReactNode } | null;
export function Tip({ tip, bounds }: { tip: TipState; bounds: { w: number; h: number } }) {
  const ref = useRef<HTMLDivElement>(null);
  const [wh, setWh] = useState({ w: 200, h: 80 });
  useEffect(() => { if (ref.current) setWh({ w: ref.current.offsetWidth, h: ref.current.offsetHeight }); }, [tip]);
  if (!tip) return null;
  let left = tip.x + 16;
  if (left + wh.w > bounds.w - 6) left = tip.x - wh.w - 16;
  left = Math.max(6, left);
  const top = Math.max(6, Math.min(bounds.h - wh.h - 6, tip.y - wh.h / 2));
  return <div ref={ref} className="tip" style={{ left, top }}>{tip.content}</div>;
}
export function relPos(e: React.MouseEvent, el: HTMLElement | null) {
  const r = (el as HTMLElement).getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
