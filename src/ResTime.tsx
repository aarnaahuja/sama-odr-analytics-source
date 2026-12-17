import React, { useState } from "react";
import { AVG_DAYS, MEDIAN_DAYS, SLA_BREACH, STAGES, TARGET_DAYS } from "./data";
import { Card, pct } from "./ui";

export function ResTimeCard({ showBreaches = false, stages = [0, 1, 2] }: { showBreaches?: boolean; stages?: number[] }) {
  const max = 70;
  const at = (d: number) => (d / max) * 100 + "%";
  const [hov, setHov] = useState<number | null>(null);
  const worst = stages.length > 1 ? SLA_BREACH.indexOf(Math.max(...SLA_BREACH)) : -1;
  return (
    <Card id="speed" title={showBreaches ? "SLA misses by stage" : "Resolution time"}>
      <div className="rt-legend"><span><i className="m" />Median</span><span><i className="a" />Average</span><span><i className="t" />Target</span></div>
      <div className={"rt" + (showBreaches ? " breach" : "")}>
        {STAGES.map((s, i) => { if (!stages.includes(i)) return null;
          const md = MEDIAN_DAYS[i], a = AVG_DAYS[i], t = TARGET_DAYS[i];
          return (
            <div className={"rt-row" + (hov === i ? " on" : hov != null ? " lo" : "")} key={s} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
              <div className="rt-name"><span>{s}</span><em><b>{md}d</b> median</em></div>
              <div className="rt-track">
                <span className="rt-zone" style={{ width: at(t) }} />
                <span className="rt-span" style={{ left: at(md), width: ((a - md) / max) * 100 + "%" }} />
                <span className="rt-target" style={{ left: at(t) }}><em>{t}d</em></span>
                <span className="rt-med" style={{ left: at(md) }} />
                <span className="rt-avg" style={{ left: at(a) }} />
              </div>
              {showBreaches && <div className={"rt-breach" + (i === worst ? " worst" : "")}><b>{pct(SLA_BREACH[i])}</b><span>over</span></div>}
            </div>
          );
        })}
        <div className="rt-axis">{[0, 20, 40, 60].map((t) => <span key={t} style={{ left: at(t) }}>{t === 60 ? "60d" : t}</span>)}</div>
      </div>
    </Card>
  );
}
