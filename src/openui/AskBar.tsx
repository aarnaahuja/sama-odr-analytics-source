import React, { useEffect, useRef, useState } from "react";
import { PRESETS, Preset } from "./specs";

export type Step = { id: string; label: React.ReactNode; state: "done" | "active" | "todo" };

const Spark = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
    <path d="M10 2.8c.5 3.6 1.8 5 5.4 5.6-3.6.6-4.9 2-5.4 5.6-.5-3.6-1.8-5-5.4-5.6 3.6-.6 4.9-2 5.4-5.6z" />
    <path d="M15.6 12.8c.2 1.3.7 1.8 2 2-1.3.2-1.8.7-2 2-.2-1.3-.7-1.8-2-2 1.3-.2 1.8-.7 2-2z" />
  </svg>
);

/** Small icon button that opens a compact Ask popover. */
export function AskIcon(props: { onPreset: (p: Preset) => void; onAsk: (q: string) => void; busy: boolean; note: React.ReactNode; clearNote: () => void; activeId?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => input.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { clearTimeout(t); document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [open]);
  return (
    <div className="askw" ref={wrap}>
      <button className={"ask-ico" + (open ? " on" : "")} aria-label="Ask Sama" title="Ask Sama" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}><Spark /></button>
      {open && (
        <div className="ask-pop" role="dialog" aria-label="Ask Sama">
          <form className="ask-in" onSubmit={(e) => { e.preventDefault(); if (q.trim() && !props.busy) props.onAsk(q.trim()); }}>
            <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); if (props.note) props.clearNote(); }} placeholder="Ask about disputes…" aria-label="Ask about disputes" />
            <button type="submit" disabled={!q.trim() || props.busy} aria-label="Ask"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" /></svg></button>
          </form>
          {props.note && <div className="ask-line">{props.note}</div>}
          <ul className="ask-chips">
            {PRESETS.map((p) => (
              <li key={p.id}><button className={props.activeId === p.id ? "on" : ""} disabled={props.busy} onClick={() => { setQ(""); setOpen(false); props.onPreset(p); }}>{p.label}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** One slim line showing only the current step. */
export function StepLine({ steps }: { steps: Step[] }) {
  const cur = steps.find((s) => s.state === "active") ?? [...steps].reverse().find((s) => s.state === "done") ?? steps[0];
  if (!cur) return null;
  const done = cur.state === "done" && cur.id === steps[steps.length - 1]?.id;
  return <span className={"step-line" + (done ? " done" : "")}><i />{cur.label}</span>;
}
