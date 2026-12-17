// Dashboard views written in openui-lang. Each one is rendered by <Renderer> from the registered library.
// Every card follows the Arbitration / Mediation tab in the filter row.

const VARS = '$state = ""\n$type = ""\n$period = "12m"\n';
const q = '\nd = Query("get_disputes", {state: $state, type: $type, period: $period}, {})\n';

export const OVERVIEW = VARS + "root = Dashboard([kpis, trend, row])" + q + 'kpis = KpiStrip(d)\ntrend = TrendChart(d)\nrow = Row([OutcomeWaffle(d), Stack([ResolutionGauge(d), ClaimSettled(d)])], "3:2")';

export const PAGES: Record<string, string> = {
  overview: OVERVIEW,
  disputes: VARS + "root = Dashboard([flow, grid, row])" + q + 'flow = DisputeFlow(d)\ngrid = TypeStream(d)\nrow = Row([IndiaMap(d, "filed", true), DisputeHeatmap(d, "state")], "1:1")',
  resolution: VARS + "root = Dashboard([swarm, row])" + q + 'swarm = ResolutionSpread(d)\nrow = Row([ResolutionGauge(d), ResolutionTime(d, true)], "1:1")',
  neutrals: VARS + "root = Dashboard([row, langs])" + q + 'row = Row([NeutralPyramid(d), NeutralsPanel(d, "language")], "1:1")\nlangs = LanguageMatrix(d)',
};

export type Preset = { id: string; label: string; spec: string };
export const PRESETS: Preset[] = [
  {
    id: "status",
    label: "Where cases stand",
    spec: VARS + 'root = Dashboard([head, kpis, row])\nhead = ViewHeader("Where cases stand")' + q + 'kpis = KpiStrip(d)\nrow = Row([OutcomeWaffle(d), ResolutionGauge(d)], "1:1")',
  },
  {
    id: "filings",
    label: "Filings by month",
    spec: VARS + 'root = Dashboard([head, trend, grid])\nhead = ViewHeader("Filings by month")' + q + 'trend = TrendChart(d)\ngrid = TypeStream(d)',
  },
  {
    id: "lifecycle",
    label: "Case lifecycle",
    spec: VARS + 'root = Dashboard([head, flow])\nhead = ViewHeader("Case lifecycle", "Example data")' + q + 'flow = DisputeFlow(d)',
  },
  {
    id: "sla",
    label: "SLA misses",
    spec: VARS + 'root = Dashboard([head, swarm, row])\nhead = ViewHeader("SLA misses", "Example data")' + q + 'swarm = ResolutionSpread(d)\nrow = Row([ResolutionTime(d, true), ClaimSettled(d)], "1:1")',
  },
  {
    id: "language",
    label: "Neutrals by language",
    spec: VARS + 'root = Dashboard([head, langs, row])\nhead = ViewHeader("Neutrals by language", "Example data")' + q + 'langs = LanguageMatrix(d)\nrow = Row([NeutralPyramid(d), IndiaMap(d, "filed", false)], "1:1")',
  },
];
