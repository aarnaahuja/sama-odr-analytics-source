import raw from "./types-2026.json";
import type { Kind } from "./kind";

/** Real dispute-type counts from Samay (cases created 1 Jan to 14 Dec 2026). Built from dispute_types_2026.csv and dispute_types_monthly_2026.csv. Likely duplicate names Aarna approved on 14 Dec are merged (e.g. Credit Card + Credit Card Account); each merged row keeps its original names in parts. */
export const OTHER = "__other__";
export type Part = { name: string; cases: number; done: number };
export type TypeRow = { key: string; name: string; cases: number; done: number; months: number[]; code: boolean; likely: string[]; count?: number; parts?: Part[] };
type Raw = { total: number; done: number; distinct: number; top: { name: string; cases: number; done: number; months: number[]; code: boolean; likely: string[]; parts?: Part[] }[]; other: { count: number; cases: number; done: number; months: number[] } };
const R = raw as unknown as Record<Kind, Raw>;

/** Top types by volume, then one "Other types" row holding everything smaller. */
export const typeRows = (kind: Kind): TypeRow[] => [
  ...R[kind].top.map((t) => ({ key: t.name, name: t.name, cases: t.cases, done: t.done, months: t.months, code: t.code, likely: t.likely, parts: t.parts })),
  { key: OTHER, name: "Other types", cases: R[kind].other.cases, done: R[kind].other.done, months: R[kind].other.months, code: false, likely: [], count: R[kind].other.count },
];
export const typeSummary = (kind: Kind) => ({ total: R[kind].total, done: R[kind].done, distinct: R[kind].distinct, shown: R[kind].top.length });
export const hasType = (kind: Kind, key: string | null) => !!key && typeRows(kind).some((r) => r.key === key);
export const ALL_TYPE_KEYS: string[] = [...new Set([...typeRows("arbitration"), ...typeRows("mediation")].map((r) => r.key))];
