import { useState } from "react";
import raw from "./neutrals-2026-12-14.json";
import { C, Card, fmt } from "./ui";
import type { Kind } from "./kind";

/* Arbitrators/mediators by experience and by state (gender split). Real neutrals from the public list at odr.sama.live (14 Dec 2026). Missing values stay visible as "Not stated". */
type N = { role: string | null; approved: string[]; gender: string | null; languages: string[]; state: string | null; exp: number | null };
const ALL = raw.neutrals as N[];
export const NEUTRAL_SOURCE = "Source: public neutrals list, odr.sama.live, 14 Dec 2026";
const Src = () => <div className="n-src">{NEUTRAL_SOURCE}</div>;
const onTab = (kind: Kind) => ALL.filter((n) => n.role === "both" || n.role === (kind === "arbitration" ? "arbitrator" : "mediator"));
const role = (kind: Kind, cap = false) => (kind === "arbitration" ? (cap ? "Arbitrators" : "arbitrators") : (cap ? "Mediators" : "mediators"));

const G = [
  { k: "female", label: "Women", color: C.roseL },
  { k: "male", label: "Men", color: C.slate },
  { k: null, label: "Gender not stated", color: "#D5DAD6" },
] as const;
const DIM = "#EEF0EE";
const gKey = (n: N) => G.findIndex((g) => g.k === n.gender);
const split3 = (xs: N[]) => G.map((_, i) => xs.filter((n) => gKey(n) === i).length);

function GKey() {
  return <span className="nbs-key">{G.map((g) => <span key={g.label}><i style={{ background: g.color }} />{g.label}</span>)}</span>;
}

/* ---------- experience bands by gender ---------- */
const BANDS: { label: string; lo: number; hi: number }[] = [
  { label: "0–4 yrs", lo: 0, hi: 4 }, { label: "5–9 yrs", lo: 5, hi: 9 }, { label: "10–14 yrs", lo: 10, hi: 14 },
  { label: "15–19 yrs", lo: 15, hi: 19 }, { label: "20–29 yrs", lo: 20, hi: 29 }, { label: "30+ yrs", lo: 30, hi: 999 },
];
function StackRows({ rows, kind, sepBefore }: { rows: { label: string; xs: N[] }[]; kind: Kind; sepBefore?: number }) {
  const [hov, setHov] = useState<number | null>(null);
  const [hg, setHg] = useState<number | null>(null);
  const max = Math.max(1, ...rows.map((r) => r.xs.length));
  const h = hov != null ? rows[hov] : null;
  return (
    <>
      <div className="nbs" onMouseLeave={() => { setHov(null); setHg(null); }}>
        {rows.map((r, k) => {
          const s = split3(r.xs);
          return (
            <div key={r.label} className={"nbs-row" + (sepBefore === k ? " sep" : "") + (hov === k ? " hl" : hov != null ? " lo" : "")} onMouseEnter={() => setHov(k)}>
              <span className="nbs-name">{r.label}</span>
              <span className="nbs-bar" style={{ width: (r.xs.length / max) * 100 + "%" }}>
                {s.map((v, g) => v > 0 && <i key={g} onMouseEnter={() => setHg(g)} onMouseLeave={() => setHg(null)} style={{ width: (v / (r.xs.length || 1)) * 100 + "%", background: (hov != null && hov !== k) || (hov === k && hg != null && hg !== g) ? DIM : G[g].color }} />)}
              </span>
              <b>{fmt(r.xs.length)}</b>
            </div>
          );
        })}
      </div>
      <div className="cnote">{h ? (() => { const s = split3(h.xs); return <span><b>{h.label}</b> · {fmt(h.xs.length)} {role(kind)} · {s.map((v, g) => fmt(v) + " " + (g === 0 ? (v === 1 ? "woman" : "women") : g === 1 ? (v === 1 ? "man" : "men") : "gender not stated")).join(", ")}</span>; })() : <span>Hover a row for the gender split.</span>}</div>
    </>
  );
}
export function ExperienceCard({ kind }: { kind: Kind }) {
  const xs = onTab(kind);
  const rows = [...BANDS.map((b) => ({ label: b.label, xs: xs.filter((n) => n.exp != null && n.exp >= b.lo && n.exp <= b.hi) })), { label: "Not stated", xs: xs.filter((n) => n.exp == null) }];
  return (
    <Card className="nbs-card nx-card" title={role(kind, true) + " by experience"} right={<GKey />}>
      <StackRows rows={rows} kind={kind} sepBefore={BANDS.length} />
      <Src />
    </Card>
  );
}

/* ---------- by state ---------- */
export function StateCard({ kind }: { kind: Kind }) {
  const xs = onTab(kind);
  const by = new Map<string, N[]>();
  xs.forEach((n) => { if (n.state) by.set(n.state, [...(by.get(n.state) ?? []), n]); });
  const ranked = [...by.entries()].sort((a, b) => b[1].length - a[1].length);
  const top = ranked.slice(0, 9).map(([s, v]) => ({ label: s, xs: v }));
  const rest = ranked.slice(9);
  const rows = [...top, ...(rest.length ? [{ label: "Other " + rest.length + " states", xs: rest.flatMap(([, v]) => v) }] : []), { label: "Not stated", xs: xs.filter((n) => !n.state) }];
  return (
    <Card className="nbs-card" title={role(kind, true) + " by state"} right={<GKey />}>
      <StackRows rows={rows} kind={kind} sepBefore={rows.length - 1} />
      <Src />
    </Card>
  );
}

