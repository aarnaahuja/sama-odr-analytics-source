import React, { createContext, useContext } from "react";
import { z } from "zod/v4";
import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { Filters, Model, Period } from "../data";
import { AreaCard } from "../Hero";
import { HeatmapCard } from "../Heatmap";
import { ResTimeCard } from "../ResTime";
import { MapCard } from "../MapCard";
import { ClaimSettled, LanguageMatrix, ResolutionSpread } from "../Creative";
import { TrendGrid } from "../Trend";
import { LifecycleSankey } from "../Lifecycle";
import { ExperienceCard, StateCard } from "../NeutralsReal";
import { Kpis12 } from "../Real12";
import { ClosureRate, PhaseCard, SettlementRate } from "../RealClosure";
import { Moved, RealKpis, RealProducts, RealResolution, RealWaffle } from "../Real";
import { realKind } from "../real";
import { ExampleCtx } from "../ui";
import type { Kind } from "../kind";

const Ex = ({ children }: { children: React.ReactNode }) => <ExampleCtx.Provider value={true}>{children}</ExampleCtx.Provider>;

/** App-shell state the registered components read: the Arbitration / Mediation tab and the motion key. */
export type Shell = { kind: Kind; motion: number; setType: (t: string | null) => void; selState: string | null; setSelState: (s: string | null) => void };
export const ShellCtx = createContext<Shell>({ kind: "arbitration", motion: 0, setType: () => {}, selState: null, setSelState: () => {} });
const useKind = () => useContext(ShellCtx).kind;
const STAGE_OF: Record<Kind, number> = { arbitration: 2, mediation: 1 };

/** What the get_disputes tool returns (see tools.ts). */
export type DisputeData = { tool: "get_disputes"; args: { state: string; type: string; period: Period }; filters: Filters; model: Model };
const isData = (d: unknown): d is DisputeData => !!d && typeof d === "object" && "model" in (d as object) && "filters" in (d as object);
const dataProp = z.any().describe("Result of Query(\"get_disputes\", {state, type, period}). Pass the query reference, e.g. d");
const MONTHS_N: Record<Period, number> = { "30d": 1, "3m": 3, "6m": 6, "12m": 12 };

function Skeleton({ title, h }: { title: string; h: number }) {
  return <section className="card skel" style={{ minHeight: h }}><div className="skel-t">{title}</div><div className="skel-bar" /><div className="skel-bar s" /><div className="skel-block" /></section>;
}
function WithData({ data, title, h, children }: { data: unknown; title: string; h: number; children: (d: DisputeData) => React.ReactNode }) {
  if (!isData(data)) return <Skeleton title={title} h={h} />;
  return <div className="oui-in">{children(data)}</div>;
}

function RealTrend({ d }: { d: DisputeData }) {
  const { motion, kind } = useContext(ShellCtx);
  const r = realKind(kind, d.filters.period);
  const m = { ...d.model, registered: r.cases + (kind === "arbitration" ? 1 : 2), series: r.months.map((x) => ({ label: x.month, filed: x.v, resolved: 0 })) };
  return <AreaCard m={m} period={d.filters.period === "30d" ? "3m" : d.filters.period} motion={motion} single fLabel="Filed" partialLast
    title={(kind === "arbitration" ? "Arbitration" : "Mediation") + " cases filed per month"} tag={<Moved />} hint={kind === "mediation" ? "Mediation = all cases minus arbitration" : undefined} />;
}

export const KpiStripC = defineComponent({
  name: "KpiStrip",
  description: "Headline numbers from Samay (real, all India) for the selected dispute type and timeline (2026 months): arbitration = cases, award issued (notice stage 5) with its share, and a monthly filings sparkline; mediation = cases, withdrawn and settled (cases marked Neutrals Needs to be Assigned are left out). Full width; put it first.",
  props: z.object({ data: dataProp }),
  component: ({ props }) => { const kind = useKind(); return <WithData data={props.data} title="Headline numbers" h={120}>{(d) => <div className="oui-kpi"><Kpis12 period={d.filters.period} kind={kind} /></div>}</WithData>; },
});
export const TrendChartC = defineComponent({
  name: "TrendChart",
  description: "Line chart of cases filed per month in 2026 for the selected dispute type (real Samay data).",
  props: z.object({ data: dataProp }),
  component: ({ props }) => <WithData data={props.data} title="Cases filed per month" h={420}>{(d) => <RealTrend d={d} />}</WithData>,
});
export const ResolutionGaugeC = defineComponent({
  name: "ResolutionGauge",
  description: "Arbitration: closure rate = award passed (stages 5, 5A, 5B) ÷ (all arbitration cases minus notice-only cases = pre-arbitration notice and Constitution phase). Mediation: settlement rate = settled ÷ (settled + not settled), closed cases only; not settled = Close No Settlement + Closed No Consent. Real Samay data for the selected 2026 months.",
  props: z.object({ data: dataProp }),
  component: ({ props }) => { const kind = useKind(); return <WithData data={props.data} title={kind === "arbitration" ? "Closure rate" : "Settlement rate"} h={420}>{(d) => kind === "arbitration" ? <ClosureRate period={d.filters.period} /> : <SettlementRate period={d.filters.period} />}</WithData>; },
});
export const DisputeFlowC = defineComponent({
  name: "DisputeFlow",
  description: "Case lifecycle Sankey for the selected dispute type (arbitration: intake, notice, pleadings, hearing, award; mediation: intake, consent, mediator assigned, hearing, outcome), side drawer on click. EXAMPLE DATA (no phase data in Samay yet). Full width.",
  props: z.object({ data: dataProp, title: z.string().optional() }),
  component: ({ props }) => { const kind = useKind(); return <WithData data={props.data} title="Case lifecycle" h={560}>{() => <LifecycleSankey kind={kind} />}</WithData>; },
});
export const DisputeHeatmapC = defineComponent({
  name: "DisputeHeatmap",
  description: "Heatmap of the top 8 real dispute types for the selected tab x top 8 states (EXAMPLE values, Samay state data pending) or x months (REAL Samay case counts, all India, 2026). Full width.",
  props: z.object({ data: dataProp, columns: z.enum(["state", "month"]).optional() }),
  component: ({ props }) => { const s = useContext(ShellCtx); return <WithData data={props.data} title="Dispute heatmap" h={460}>{(d) => <HeatmapCard f={d.filters} kind={s.kind} initialMode={props.columns ?? "state"} sel={s.selState} onPickProvince={(c) => s.setSelState(s.selState === c ? null : c)} />}</WithData>; },
});
export const TopDisputeTypesC = defineComponent({
  name: "TopDisputeTypes",
  description: "Product groups. Samay only has these for all cases together, so for a single dispute type the card says they aren't available.",
  props: z.object({ data: dataProp, rankBy: z.enum(["count", "claim"]).optional() }),
  component: ({ props }) => { const kind = useKind(); return <WithData data={props.data} title="Top product groups" h={200}>{() => <RealProducts kind={kind} />}</WithData>; },
});
export const ResolutionTimeC = defineComponent({
  name: "ResolutionTime",
  description: "Median and average days for the selected dispute type against its SLA target. showBreaches adds the share past target. EXAMPLE DATA (no Samay data yet).",
  props: z.object({ data: dataProp.optional(), showBreaches: z.boolean().optional() }),
  component: ({ props }) => { const kind = useKind(); return <div className="oui-in"><Ex><ResTimeCard showBreaches={!!props.showBreaches} stages={[STAGE_OF[kind]]} /></Ex></div>; },
});
export const IndiaMapC = defineComponent({
  name: "IndiaMap",
  description: "India states choropleth with animated arcs; clicking a state dims everything else. EXAMPLE DATA (no state data in Samay yet).",
  props: z.object({ data: dataProp, metric: z.enum(["filed", "resolved", "rate"]).optional(), liveArcs: z.boolean().optional() }),
  component: ({ props }) => { const s = useContext(ShellCtx); return <WithData data={props.data} title="Disputes by state" h={640}>{(d) => <Ex><MapCard f={d.filters} kind={s.kind} motion={s.motion} initialMetric={props.metric ?? "filed"} initialLive={props.liveArcs ?? true} setProvince={() => {}} sel={s.selState} onSel={s.setSelState} /></Ex>}</WithData>; },
});
export const NeutralsPanelC = defineComponent({
  name: "NeutralsPanel",
  description: "Neutrals of the selected dispute type by state, split by gender, with Not stated shown. Real (public neutrals list, 14 Dec 2026).",
  props: z.object({ data: dataProp.optional(), breakdown: z.string().optional() }),
  component: () => { const kind = useKind(); return <div className="oui-in"><StateCard kind={kind} /></div>; },
});
export const ViewHeaderC = defineComponent({
  name: "ViewHeader",
  description: "Title and one-line framing for a focused answer view. Put it first in a focused view. Never put numbers in it; numbers come from the charts.",
  props: z.object({ title: z.string(), subtitle: z.string().optional() }),
  component: ({ props }) => <div className="oui-vh"><h2>{props.title}</h2>{props.subtitle && <p>{props.subtitle}</p>}</div>,
});
export const OutcomeWaffleC = defineComponent({
  name: "OutcomeWaffle",
  description: "Arbitration: ranked bars of cases by phase in process order (Pre-arbitration, Constitution, Pleadings, Evidence, Award, Closed) using Sama’s stage mapping. Mediation: waffle chart (100 squares) of 2026 case status in Samay for the selected dispute type (real): no listed status and the smaller statuses. Cases marked 'Neutrals Needs to be Assigned' are left out because that label is often out of date.",
  props: z.object({ data: dataProp }),
  component: ({ props }) => { const kind = useKind(); return <WithData data={props.data} title="Case status" h={330}>{(d) => kind === "arbitration" ? <PhaseCard period={d.filters.period} /> : <RealWaffle period={d.filters.period} kind={kind} />}</WithData>; },
});
export const ClaimSettledC = defineComponent({
  name: "ClaimSettled",
  description: "Bullet bar of claim value vs amount awarded (arbitration) or settled (mediation) for the selected dispute type. EXAMPLE DATA (no Samay data yet).",
  props: z.object({ data: dataProp }),
  component: ({ props }) => { const kind = useKind(); return <WithData data={props.data} title={kind === "arbitration" ? "Claimed vs awarded" : "Claimed vs settled"} h={330}>{(d) => <Ex><ClaimSettled m={d.model} only={STAGE_OF[kind]} /></Ex>}</WithData>; },
});
export const TypeStreamC = defineComponent({
  name: "TypeStream",
  description: "Type x month shaded grid of real Samay case counts in 2026 (to 14 Dec) for the selected Arbitration or Mediation tab: one row per top dispute type plus Other types, with peak months outlined, yearly totals and awards (arbitration) or settled (mediation) on hover. Selecting a type highlights its row. Full width.",
  props: z.object({ data: dataProp }),
  component: ({ props }) => { const s = useContext(ShellCtx); const kind = s.kind; return <WithData data={props.data} title="Disputes over time, by type" h={380}>{(d) => <TrendGrid kind={kind} months={MONTHS_N[d.filters.period]} selected={d.filters.type} onPick={s.setType} />}</WithData>; },
});
export const ResolutionSpreadC = defineComponent({
  name: "ResolutionSpread",
  description: "Beeswarm of individual resolution times for the selected dispute type (log axis) with median, average and target lines; hover shows how many disputes took that many days. EXAMPLE DATA (no Samay data yet). Full width.",
  props: z.object({ data: dataProp.optional() }),
  component: () => { const kind = useKind(); return <div className="oui-in"><Ex><ResolutionSpread key={kind} stages={kind === "mediation" ? [0, 1] : [2]} /></Ex></div>; },
});
export const NeutralPyramidC = defineComponent({
  name: "NeutralPyramid",
  description: "Neutrals of the selected dispute type by self-reported ADR experience band, split by gender, with Not stated shown. Real (public neutrals list, 14 Dec 2026).",
  props: z.object({ data: dataProp.optional(), breakdown: z.string().optional() }),
  component: () => { const kind = useKind(); return <div className="oui-in"><ExperienceCard kind={kind} /></div>; },
});
export const LanguageMatrixC = defineComponent({
  name: "LanguageMatrix",
  description: "Dot matrix of the languages the neutrals of the selected dispute type work in, for all India and the top states. EXAMPLE DATA (no Samay data yet). Full width.",
  props: z.object({ data: dataProp }),
  component: ({ props }) => { const kind = useKind(); const role = kind === "arbitration" ? "arbitrators" : "mediators"; return <WithData data={props.data} title="Languages by state" h={420}>{() => <Ex><LanguageMatrix key={role} kind={role} sel={null} setSel={() => {}} /></Ex>}</WithData>; },
});

const LEAF = [OutcomeWaffleC, ClaimSettledC, TypeStreamC, ResolutionSpreadC, NeutralPyramidC, LanguageMatrixC, KpiStripC, TrendChartC, ResolutionGaugeC, DisputeFlowC, DisputeHeatmapC, TopDisputeTypesC, ResolutionTimeC, IndiaMapC, NeutralsPanelC, ViewHeaderC];
const leafRefs = LEAF.map((c) => c.ref) as unknown as [z.ZodTypeAny, z.ZodTypeAny, ...z.ZodTypeAny[]];

export const StackC = defineComponent({
  name: "Stack",
  description: "Two or three components stacked vertically inside one Row column, each sized to its content.",
  props: z.object({ items: z.array(z.union(leafRefs)) }),
  component: ({ props, renderNode }) => <div className="oui-stack">{(Array.isArray(props.items) ? props.items : []).map((it, i) => <React.Fragment key={i}>{renderNode(it)}</React.Fragment>)}</div>,
});
const rowRefs = [...LEAF.map((c) => c.ref), StackC.ref] as unknown as [z.ZodTypeAny, z.ZodTypeAny, ...z.ZodTypeAny[]];

export const RowC = defineComponent({
  name: "Row",
  description: "Two or three components side by side. layout sets the column ratio.",
  props: z.object({ items: z.array(z.union(rowRefs)), layout: z.enum(["1:1", "2:1", "1:2", "6:5", "3:2", "1:1:1"]).optional() }),
  component: ({ props, renderNode }) => {
    const items = Array.isArray(props.items) ? props.items : [];
    const cols = { "1:1": "1fr 1fr", "2:1": "1.85fr 1fr", "1:2": "1fr 1.85fr", "6:5": "1.2fr 1fr", "3:2": "1.7fr 1fr", "1:1:1": "1fr 1fr 1fr" }[props.layout ?? "1:1"];
    return <div className={"oui-row r" + (props.layout ?? "1:1").replace(/:/g, "")} style={{ gridTemplateColumns: cols }}>{items.map((it, i) => <React.Fragment key={i}>{renderNode(it)}</React.Fragment>)}</div>;
  },
});
const blockRefs = [...LEAF.map((c) => c.ref), RowC.ref] as unknown as [z.ZodTypeAny, z.ZodTypeAny, ...z.ZodTypeAny[]];
export const SectionC = defineComponent({
  name: "Section",
  description: "A titled group of rows/components.",
  props: z.object({ id: z.string(), items: z.array(z.union(blockRefs)) }),
  component: ({ props, renderNode }) => <div className="oui-sec" id={props.id}>{(Array.isArray(props.items) ? props.items : []).map((it, i) => <React.Fragment key={i}>{renderNode(it)}</React.Fragment>)}</div>,
});
const topRefs = [...LEAF.map((c) => c.ref), RowC.ref, SectionC.ref] as unknown as [z.ZodTypeAny, z.ZodTypeAny, ...z.ZodTypeAny[]];
export const DashboardC = defineComponent({
  name: "Dashboard",
  description: "Root of every view: a vertical stack of sections, rows and components.",
  props: z.object({ items: z.array(z.union(topRefs)) }),
  component: ({ props, renderNode }) => <div className="oui-dash">{(Array.isArray(props.items) ? props.items : []).map((it, i) => <div className="oui-enter" key={i}>{renderNode(it)}</div>)}</div>,
});

export const library = createLibrary({
  components: [...LEAF, StackC, RowC, SectionC, DashboardC],
  root: "Dashboard",
});
