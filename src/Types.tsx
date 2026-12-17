import React, { useState } from "react";
import type { Filters, Model } from "./data";
import { C, Card, Segmented, fmt, useMoney } from "./ui";
import { gc, mk } from "./Creative";

/** Lollipop plot of dispute types; click a type to filter. */
export function TypesCard({ m, f, onPick, initialBy = "count" }: { m: Model; f: Filters; onPick: (t: string | null) => void; initialBy?: "count" | "claim" }) {
  const money = useMoney();
  const [by, setBy] = useState<"count" | "claim">(initialBy);
  const [hov, setHov] = useState<number | null>(null);
  const rows = [...m.typesAll].sort((a, b) => b[by] - a[by]);
  const max = Math.max(1, ...rows.map((r) => r[by]));
  return (
    <Card id="types" title="Top dispute types"
      right={<Segmented small label="Rank by" value={by} onChange={setBy} options={[{ value: "count", label: "Count" }, { value: "claim", label: "Value" }]} />}>
      <ol className="lolli" key={by}>
        {rows.map((r, i) => {
          const w = (r[by] / max) * 100;
          return (
            <li key={r.name} className={(f.type === r.name ? "sel" : "") + (f.type && f.type !== r.name ? " dim" : "") + (hov === i ? " hl" : hov != null ? " lo" : "")} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} onClick={() => onPick(f.type === r.name ? null : r.name)} title={r.name + " · " + fmt(r.count) + " disputes · " + money(r.claim)}>
              <span className="lp-name">{r.short}</span>
              <span className="lp-val">{by === "count" ? fmt(r.count) : money(r.claim)}</span>
              <span className="lp-track"><i className={"lp-line " + mk(hov === i, hov != null)} style={{ width: w + "%", animationDelay: i * 50 + "ms", ...gc(C.sage) }} /><i className={"lp-dot " + mk(hov === i, hov != null)} style={{ left: w + "%", animationDelay: i * 50 + "ms", ...gc(C.forest) }} /></span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
