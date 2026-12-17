import { Period, STATES, build } from "../data";
import { ALL_TYPE_KEYS } from "../dtypes";
import type { DisputeData } from "./library";
import type { ToolSpec } from "@openuidev/react-lang";

export type ToolEvent = { phase: "start" | "end"; tool: string; args: Record<string, unknown> };

/** "Your tools": the only data source the generated views can use. Real Samay totals live in src/real.ts (read directly by the real cards); the model below is example data for cards Samay cannot fill yet. */
export function makeToolProvider(onEvent?: (e: ToolEvent) => void, delayMs = 0) {
  return {
    get_disputes: async (raw: Record<string, unknown>): Promise<DisputeData> => {
      const state = typeof raw.state === "string" && STATES.some((s) => s.name === raw.state) ? raw.state : "";
      const type = typeof raw.type === "string" && ALL_TYPE_KEYS.includes(raw.type) ? raw.type : "";
      const period = (["30d", "3m", "6m", "12m"].includes(String(raw.period)) ? raw.period : "12m") as Period;
      const args = { state, type, period };
      onEvent?.({ phase: "start", tool: "get_disputes", args });
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
      const filters = { period, province: state || null, type: type || null };
      onEvent?.({ phase: "end", tool: "get_disputes", args });
      return { tool: "get_disputes", args, filters, model: build(filters) };
    },
  };
}

export const TOOL_SPECS: ToolSpec[] = [{
  name: "get_disputes",
  description: "Sama ODR dispute data for India. Real Samay figures (all India, 2026) drive KpiStrip, TrendChart, ResolutionGauge, DisputeFlow, OutcomeWaffle, TopDisputeTypes and TypeStream; state, dispute type, claim value, timing and neutral breakdowns are example data. Pass the result straight into the dashboard components.",
  inputSchema: {
    type: "object",
    properties: {
      state: { type: "string", description: "Exact state/UT name, or empty for all India", enum: ["", ...STATES.map((s) => s.name)] },
      type: { type: "string", description: "Exact dispute type, or empty for all", enum: ["", ...ALL_TYPE_KEYS] },
      period: { type: "string", enum: ["30d", "3m", "6m", "12m"] },
    },
  },
  outputSchema: { type: "object", description: "Opaque dispute model consumed by the components" },
  annotations: { readOnlyHint: true },
}];
