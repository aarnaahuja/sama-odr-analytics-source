import React, { useState } from "react";
import data from "./fairness.json";
import { Card, Tip, TipState, fmt, relPos, useSize } from "./ui";
import { mk } from "./Creative";

/** Fairness survey page. Real figures from Sama's admin Fairness Survey Dashboard (conciliation survey flows over WhatsApp). Nothing here is estimated: gaps are labelled as not available. */
const SURVEY = "Survey · 1 Jul to 14 Dec 2026";
const CASES12 = "Cases created 15 Dec 2025 to 14 Dec 2026";
const FOREST = "#3E5C47", SAGE = "#9AB09F", MUTED = "#CBD3CD";

const Win = ({ children }: { children: React.ReactNode }) => <span className="fz-win">{children}</span>;

/** Card body with a shared hover tip. */
function Tipped({ children, h = 320 }: { children: (show: (e: React.MouseEvent, c: React.ReactNode) => void, hide: () => void) => React.ReactNode; h?: number }) {
  const [tip, setTip] = useState<TipState>(null);
  const [ref, size] = useSize<HTMLDivElement>();
  return (
    <div className="fz-body" ref={ref} onMouseLeave={() => setTip(null)}>
      {children((e, c) => setTip({ ...relPos(e, ref.current), content: c }), () => setTip(null))}
      <Tip tip={tip} bounds={{ w: size.w, h }} />
    </div>
  );
}

type Row = { key: string; label: string; frac: number; val: React.ReactNode; tip: React.ReactNode; color?: string; muted?: boolean; mark?: number };
/** Horizontal bars on one common scale; hovering a row dims the others to flat grey. */
function Bars({ rows, h }: { rows: Row[]; h?: number }) {
  const [hov, setHov] = useState<string | null>(null);
  return (
    <Tipped h={h}>
      {(show, hide) => (
        <div className="fz-bars" onMouseLeave={() => setHov(null)}>
          {rows.map((r) => (
            <div key={r.key} className={"fz-r " + mk(hov === r.key, hov != null)} onMouseEnter={() => setHov(r.key)} onMouseMove={(e) => show(e, r.tip)} onMouseLeave={hide}>
              <span className="fz-l">{r.label}</span>
              <span className="fz-t"><i className="fz-f" style={{ width: Math.max(r.frac * 100, 0.6) + "%", background: hov != null && hov !== r.key ? undefined : r.muted ? MUTED : r.color ?? FOREST }} />{r.mark != null && <b className="fz-mk" style={{ left: r.mark * 100 + "%" }} />}</span>
              <span className="fz-v">{r.val}</span>
            </div>
          ))}
        </div>
      )}
    </Tipped>
  );
}

const F = data.funnel, Q = data.questions, NA = data.assignment, BP = data.byProcess, T = data.time;
const sent = F[0].count;
const pctTxt = (n: number) => n.toFixed(1) + "%";

function Kpis() {
  return (
    <div className="kwrap">
      <div className="kstrip three">
        <div className="kpi" title="Surveys sent over WhatsApp, 1 Jul to 14 Dec 2026"><label>Surveys sent</label><div className="kpi-v">{fmt(sent)}</div><div className="kpi-s"><span className="kpi-prev">1 Jul to 14 Dec 2026</span></div></div>
        <div className="kpi" title="Answers submitted as a share of surveys sent"><label>Responses</label><div className="kpi-v">{fmt(F[3].count)}</div><div className="kpi-s"><span className="kpi-prev">{pctTxt(F[3].pct)} of sent</span></div></div>
        <div className="kpi" title="From survey sent to answer submitted. Fastest: under 1 minute. 784 responses timed."><label>Median time to respond</label><div className="kpi-v">{T.median_time_to_respond}</div><div className="kpi-s"><span className="kpi-prev">Average {T.average_time_to_respond}</span></div></div>
      </div>
    </div>
  );
}

function Funnel() {
  const rows: Row[] = F.map((s, i) => ({
    key: s.stage, label: s.stage === "Surveys sent" ? "Sent" : s.stage, frac: s.count / sent, val: <><b>{fmt(s.count)}</b><em>{i ? pctTxt(s.pct) : ""}</em></>,
    tip: <><b>{s.stage}</b><div className="tip-big">{fmt(s.count)}</div>{i > 0 && <div className="tip-row"><span>Share of sent</span><span>{pctTxt(s.pct)}</span></div>}</>,
    color: i === 3 ? "#4E5D6C" : FOREST,
  }));
  return <Card title="Survey funnel" className="fz-funnel" right={<Win>{SURVEY}</Win>}><Bars rows={rows} h={220} /><p className="fz-note">Every bar is a share of the 29,514 surveys sent.</p></Card>;
}

function ByProcess() {
  const all = F[3].pct;
  const rows: Row[] = BP.map((p) => ({ key: p.process, label: p.process, frac: p.rate / 5, val: <b>{pctTxt(p.rate)}</b>, mark: all / 5, tip: <><b>{p.process}</b><div className="tip-big">{pctTxt(p.rate)}</div><div className="tip-row"><span>All surveys</span><span>{pctTxt(all)}</span></div></> }));
  return (
    <Card title="Response rate by process" right={<Win>{SURVEY}</Win>}>
      <Bars rows={rows} h={200} />
      <div className="fz-key"><i className="fz-mk-k" />All surveys {pctTxt(all)}</div>
      <p className="fz-note">Arbitration scored lower than conciliation on all four questions. The scores for each process aren't available yet.</p>
    </Card>
  );
}

function Scores() {
  const [hov, setHov] = useState<string | null>(null);
  const rows = [...Q].sort((a, b) => b.avg - a.avg);
  const pos = (v: number) => ((v - 1) / 4) * 100;
  return (
    <Card title="How people rated the process" className="fz-scores" sub="Average score out of 5, from all responses" right={<Win>{SURVEY} · 784 responses</Win>}>
      <Tipped h={330}>
        {(show, hide) => (
          <div className="fz-sc" onMouseLeave={() => setHov(null)}>
            {rows.map((q) => (
              <div key={q.key} className={"fz-s " + mk(hov === q.key, hov != null)} onMouseEnter={() => setHov(q.key)} onMouseMove={(e) => show(e, <><b>{q.question}</b><div className="tip-big">{q.avg.toFixed(2)} <span className="fz-of">out of 5</span></div>{q.low != null && <div className="tip-row"><span>Answered 1 or 2</span><span>{q.low}%</span></div>}</>)} onMouseLeave={hide}>
                <span className="fz-l">{q.short}</span>
                <span className="fz-track"><i className="fz-ln" style={{ width: pos(q.avg) + "%", background: hov != null && hov !== q.key ? undefined : SAGE }} /><i className="fz-dot" style={{ left: pos(q.avg) + "%", background: hov != null && hov !== q.key ? undefined : FOREST }} /></span>
                <span className="fz-v"><b>{q.avg.toFixed(2)}</b></span>
                {q.low != null && (
                  <span className="fz-low"><span className="fz-lowbar"><i style={{ width: q.low + "%" }} /></span><span>{q.low}% answered 1 or 2</span></span>
                )}
              </div>
            ))}
            <div className="fz-axis"><span /><span className="fz-ticks">{data.scale.map((s) => <em key={s.score} style={{ left: pos(s.score) + "%" }}><b>{s.score}</b>{s.label}</em>)}</span><span /></div>
          </div>
        )}
      </Tipped>
      <p className="fz-note">The spread of answers (how many chose 1 to 5) isn't available yet, only the share of fair-process answers that were 1 or 2.</p>
    </Card>
  );
}

function Opportunity() {
  const q = Q.find((x) => x.key === "screen_full_chance")!;
  return (
    <Card title="Full chance to share your side" right={<Win>{SURVEY}</Win>}>
      <div className="fz-big"><b>{q.avg.toFixed(2)}</b><span>out of 5</span></div>
      <p className="fz-q">“{q.question}”</p>
      <div className="fz-scale"><i style={{ left: ((q.avg - 1) / 4) * 100 + "%" }} /><div className="fz-sline" /><span>1 no</span><span>3 partly</span><span>5 yes, fully</span></div>
      <p className="fz-note">Average of 784 responses.</p>
    </Card>
  );
}

function Participation() {
  const rows: Row[] = NA.map((p) => ({ key: p.process, label: p.process, frac: p.part / p.cases, val: <><b>{p.partPct}%</b><em>{fmt(p.part)} cases</em></>, tip: <><b>{p.process}</b><div className="tip-big">{p.partPct}%</div><div className="tip-row"><span>Respondent participated</span><span>{fmt(p.part)}</span></div><div className="tip-row"><span>All cases</span><span>{fmt(p.cases)}</span></div></> }));
  return <Card title="Respondent took part" right={<Win>{CASES12}</Win>}><Bars rows={rows} h={200} /><p className="fz-note">Share of cases where the respondent took part. Different window from the survey.</p></Card>;
}

function Caseload() {
  return (
    <Card title="Cases per arbitrator" right={<span className="fz-win soon">Data coming</span>}>
      <div className="fz-soon"><div className="fz-soon-box"><span>Data coming</span><p>Samay's workload report hasn't been pulled yet, so there are no real figures here.</p></div></div>
    </Card>
  );
}

function Assignment() {
  const rows: Row[] = NA.map((p) => ({ key: p.process, label: p.process, frac: p.neutral / p.cases, val: <><b>{p.neutralPct}%</b><em>{fmt(p.neutral)} of {fmt(p.cases)}</em></>, tip: <><b>{p.process}</b><div className="tip-big">{p.neutralPct}%</div><div className="tip-row"><span>Cases with a neutral</span><span>{fmt(p.neutral)}</span></div><div className="tip-row"><span>All cases</span><span>{fmt(p.cases)}</span></div></> }));
  return <Card title="Cases with a neutral assigned" right={<Win>{CASES12}</Win>}><Bars rows={rows} h={200} /><p className="fz-note">Context only. It says who has a neutral, not how many cases each neutral carries.</p></Card>;
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="fz-sec"><h3>{title}</h3>{children}</div>;

export function Fairness() {
  return (
    <div className="fz">
      <p className="fz-lead">Conciliation survey sent over WhatsApp, 1 Jul to 14 Dec 2026, all dispute types. The dispute type, date range and Arbitration / Mediation controls don't apply to this page.</p>
      <Kpis />
      <div className="fz-row r32"><Funnel /><ByProcess /></div>
      <Scores />
      <Section title="Standard 1 · Genuine opportunity"><div className="fz-row r11"><Opportunity /><Participation /></div></Section>
      <Section title="Standard 2 · Cases per arbitrator"><div className="fz-row r11"><Caseload /><Assignment /></div></Section>
    </div>
  );
}
