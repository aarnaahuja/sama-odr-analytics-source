import "./no-devtools";
import samaLogo from "../brand/sama-logo.svg";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource/newsreader/500.css";
import "./app.css";
import { Renderer } from "@openuidev/react-lang";
import { Filters, PERIODS, Period, TYPES, stateLabel } from "./data";
import { TabSwitcher } from "./TabSwitcher";
import { KINDS, Kind } from "./kind";
import { MOVED_NOTE } from "./real";
import { OTHER, hasType, typeRows } from "./dtypes";
import { Fairness } from "./Fairness";
import { CurCtx, Cur, Segmented, USD_RATE } from "./ui";
import { library, ShellCtx } from "./openui/library";
import { makeToolProvider, TOOL_SPECS, ToolEvent } from "./openui/tools";
import { OVERVIEW, PAGES, PRESETS, Preset } from "./openui/specs";
import { AskIcon, Step, StepLine } from "./openui/AskBar";

function Select(props: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string; disabled?: boolean; hint?: string }) {
  return (
    <label className={"sel" + (props.disabled ? " off" : "")} title={props.disabled ? props.hint : undefined}>
      <span className="sr">{props.label}</span>
      <select aria-label={props.label} disabled={props.disabled} value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        {props.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="#6B736E" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </label>
  );
}

// System prompt for live generation: the library's own openui-lang prompt + our tool.
export const SYSTEM_PROMPT = library.prompt({
  preamble: "You build focused analytics views for Sama's Online Dispute Resolution platform in India. Answer the user's question with an openui-lang program built only from the components below. The page has an Arbitration / Mediation tab and every card shows only the selected type. Headline, filings, status and award / settlement cards show real Samay data (for arbitration, Samay's 'settled' means award issued at notice stage 5) for all of India (14 Dec 2026); the type x month grid shows real case counts by dispute type for 1 Jan to 14 Dec 2026 (arbitration or mediation, top types plus Other types); the dispute heatmap rows are the top 8 real dispute types, its By month view shows real all-India case counts and its By state view is example data; lifecycle, resolution time, map and neutral cards are example data and are tagged as such. All data must come from the get_disputes tool via Query().",
  tools: TOOL_SPECS,
  toolExamples: [OVERVIEW, PRESETS[0].spec, PRESETS[1].spec],
  additionalRules: [
    "Always declare $state, $type and $period exactly as in the examples, and pass them to get_disputes unless the question names a specific state or dispute type.",
    "Start a focused view with ViewHeader. Never write numbers in text; the components show the numbers.",
    "Use at most 4 top-level items.",
  ],
});

type View =
  | { kind: "overview" }
  | { kind: "ask"; id: string; label: string; text: string; streaming: boolean; total: number; phase: "plan" | "stream" | "query" | "done" | "error"; call?: Record<string, unknown>; live: boolean; error?: string };

function App() {
  const [f, setF] = useState<Filters>({ period: "12m", province: null, type: null });
  const set = (p: Partial<Filters>) => setF((o) => ({ ...o, ...p }));
  const [kind, setKind] = useState<Kind>("arbitration");
  const [cur, setCur] = useState<Cur>("INR");
  const [motion] = useState(0);
  const [page, setPage] = useState("overview");
  const [view, setView] = useState<View>({ kind: "overview" });
  const [viewKey, setViewKey] = useState(0);
  const [live, setLive] = useState<{ live: boolean; provider: string | null } | null>(null);
  const [note, setNote] = useState<React.ReactNode>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => { if (import.meta.env.BASE_URL !== "/") { setLive({ live: false, provider: null }); return; } fetch("/api/ask-status").then((r) => r.json()).then(setLive).catch(() => setLive({ live: false, provider: null })); }, []);

  const [selState, setSelState] = useState<string | null>(null);
  const shell = useMemo(() => ({ kind, motion, setType: (t: string | null) => set({ type: t }), selState, setSelState }), [kind, motion, selState]);
  const initialState = useMemo(() => ({ $state: f.province ?? "", $type: f.type ?? "", $period: f.period }), [f]);
  const onTool = useCallback((e: ToolEvent) => {
    setView((v) => (v.kind !== "ask" ? v : e.phase === "start" ? { ...v, phase: "query", call: e.args } : { ...v, phase: "done", call: e.args }));
  }, []);
  const toolProvider = useMemo(() => makeToolProvider(view.kind === "ask" ? onTool : undefined, view.kind === "ask" ? 900 : 0), [viewKey, view.kind === "ask"]);

  const clearTimers = () => { timers.current.forEach((t) => clearTimeout(t)); timers.current = []; };
  const back = () => { clearTimers(); setNote(null); setView({ kind: "overview" }); setViewKey((k) => k + 1); window.scrollTo({ top: 0 }); };
  const runPreset = (p: Preset) => {
    clearTimers(); setNote(null);
    setViewKey((k) => k + 1);
    setView({ kind: "ask", id: p.id, label: p.label, text: "", streaming: true, total: p.spec.split("\n").length, phase: "plan", live: false });
    const start = 650;
    const chunks: string[] = [];
    for (let i = 0; i < p.spec.length; i += 26) chunks.push(p.spec.slice(0, i + 26));
    chunks.forEach((c, i) => timers.current.push(window.setTimeout(() => setView((v) => (v.kind === "ask" && v.id === p.id ? { ...v, text: c, phase: "stream" } : v)), start + i * 38)));
    timers.current.push(window.setTimeout(() => setView((v) => (v.kind === "ask" && v.id === p.id ? { ...v, text: p.spec, streaming: false } : v)), start + chunks.length * 38 + 120));
  };
  const runLive = async (q: string) => {
    if (!live?.live) {
      setNote("Typed questions need an AI key. Try an example below.");
      return;
    }
    clearTimers(); setNote(null); setViewKey((k) => k + 1);
    const id = "live-" + Date.now();
    setView({ kind: "ask", id, label: q, text: "", streaming: true, total: 0, phase: "plan", live: true });
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ system: SYSTEM_PROMPT, question: q }) });
      if (!res.ok || !res.body) throw new Error((await res.text()) || "Request failed");
      const reader = res.body.getReader(); const dec = new TextDecoder(); let text = "";
      for (;;) { const { done, value } = await reader.read(); if (done) break; text += dec.decode(value, { stream: true }); setView((v) => (v.kind === "ask" && v.id === id ? { ...v, text, phase: "stream" } : v)); }
      setView((v) => (v.kind === "ask" && v.id === id ? { ...v, text, streaming: false, total: text.split("\n").length } : v));
    } catch (e) { setView((v) => (v.kind === "ask" && v.id === id ? { ...v, streaming: false, phase: "error", error: String(e) } : v)); }
  };

  const nav = [
    { id: "overview", label: "Overview" },
    { id: "disputes", label: "Disputes" },
    { id: "resolution", label: "Resolution" },
    { id: "neutrals", label: "Neutrals" },
    { id: "fairness", label: "Fairness survey" },
  ];
  const fz = page === "fairness" && view.kind === "overview";
  const NA = "Not applicable to the fairness survey";
  const go = (id: string) => {
    clearTimers(); setNote(null);
    if (view.kind !== "overview" || id !== page) setViewKey((k) => k + 1);
    setView({ kind: "overview" }); setPage(id); window.scrollTo({ top: 0 });
  };
    const response = view.kind === "overview" ? (PAGES[page] ?? OVERVIEW) : view.text;
  const streaming = view.kind === "ask" ? view.streaming : false;

  const steps: Step[] = [];
  if (view.kind === "ask") {
    const order = ["plan", "stream", "query", "done"];
    const at = order.indexOf(view.phase === "error" ? "stream" : view.phase);
    const st = (i: number): Step["state"] => (at > i || view.phase === "done" ? "done" : at === i ? "active" : "todo");
    const lines = view.text.split("\n").filter((l) => l.trim()).length;
    const a = view.call as { state?: string; type?: string; period?: string } | undefined;
    const callTxt = a ? "(" + ["state: " + (a.state ? stateLabel(a.state) : "all India"), a.type ? "type: " + (TYPES.find((t) => t.name === a.type)?.short ?? a.type) : "", "period: " + a.period].filter(Boolean).join(", ") + ")" : "";
    void lines; void callTxt;
    steps.push({ id: "plan", label: view.live ? "Asking the model…" : "Choosing components…", state: st(0) });
    steps.push({ id: "stream", label: "Building view…", state: st(1) });
    steps.push({ id: "query", label: "Querying get_disputes…", state: st(2) });
    steps.push({ id: "done", label: "Source: get_disputes", state: view.phase === "done" ? "done" : "todo" });
  }

  return (
    <CurCtx.Provider value={cur}>
    <ShellCtx.Provider value={shell}>
    <div className="app">
      <div className="wrap">
        <header className="top">
          <div className="wordmark"><img src={samaLogo} alt="sama" width={74} height={23} /></div>
          <div className="cur" title={"Example rate: $1 = ₹" + USD_RATE}><Segmented small label="Currency" value={cur} onChange={setCur} options={[{ value: "INR", label: "₹" }, { value: "USD", label: "$" }]} /></div>
        </header>
        <header className="page-head" id="overview">
          <h1>Dispute Resolution Dashboard</h1>
          <div className="filters">
            <Select label="Dispute type" disabled={fz} hint={NA} value={fz ? "" : f.type ?? ""} onChange={(v) => set({ type: v || null })} options={[{ value: "", label: "All dispute types" }, ...typeRows(kind).map((r) => ({ value: r.key, label: r.key === OTHER ? "Other types (" + r.count + ")" : r.name }))]} />
            <TabSwitcher<Period> label="Date range" disabled={fz} hint={NA + ": it covers 1 Jul to 14 Dec 2026"} tabs={PERIODS.map((o) => ({ id: o.value as Period, label: o.label }))} active={f.period} onChange={(v) => set({ period: v })} />
            <TabSwitcher label="Pages" tabs={nav} active={page} onChange={go} />
            <TabSwitcher label="Arbitration or mediation" disabled={fz} hint={NA} tabs={KINDS} active={kind} onChange={(k) => { setKind(k); setViewKey((x) => x + 1); setF((o) => (o.type && !hasType(k, o.type) ? { ...o, type: null } : o)); }} />
            <span className="f-grow" />
            <AskIcon onPreset={runPreset} onAsk={runLive} busy={view.kind === "ask" && (view.streaming || view.phase === "query")} note={note} clearNote={() => setNote(null)} activeId={view.kind === "ask" ? view.id : undefined} />
          </div>
        </header>
        <main>
          {view.kind === "ask" && (
            <div className="answer-bar">
              <button className="back-link" onClick={back}><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 3 5 8l5 5" /></svg>Back</button>
              <span className="ab-sep" />
              {view.phase === "error" ? <span className="step-line err"><i />Live generation failed</span> : <StepLine steps={steps} />}
            </div>
          )}
          {fz ? <Fairness /> : <Renderer key={viewKey + kind} response={response} library={library} isStreaming={streaming} initialState={initialState} toolProvider={toolProvider} queryLoader={<></>}
            onError={(errs) => { const real = errs.filter((e: any) => e.severity !== "warning"); if (real.length && !streaming) console.warn("openui", real); }} />}
        </main>
        <footer className="page-foot"><span className="ex-dot" />{fz ? <span>Real figures from Sama's admin Fairness Survey Dashboard (conciliation survey flows over WhatsApp), 1 Jul to 14 Dec 2026. The two case-based cards use cases created 15 Dec 2025 to 14 Dec 2026 and say so.</span> : <span>Real figures from Samay, 14 Dec 2026, shown for {kind === "arbitration" ? "arbitration" : "mediation"} only. Cards tagged <em>Example data</em> use example data. The dispute-type filter highlights that type in the type grid; the other cards still show all types. {MOVED_NOTE}.</span>}</footer>
      </div>
    </div>
    </ShellCtx.Provider>
    </CurCtx.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
