import React, { useLayoutEffect, useRef, useState } from "react";

/**
 * Port of Sama v2's TabSwitcher (src/assets/uiComponents/Navigations/TabSwitcher.js):
 * grey rounded track, white sliding pill, semibold active label, slate inactive labels.
 * framer-motion's spring is replaced by a CSS transition so the dashboard has no extra dependency.
 */
export function TabSwitcher<T extends string>({ tabs, active, onChange, label, disabled, hint }: { tabs: { id: T; label: string }[]; active: T; onChange: (id: T) => void; label: string; disabled?: boolean; hint?: string }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [ind, setInd] = useState({ w: 0, x: 0, ready: false });
  useLayoutEffect(() => {
    const el = refs.current[active];
    if (!el) return;
    const upd = () => setInd((p) => ({ w: el.offsetWidth, x: el.offsetLeft - 4, ready: p.w > 0 }));
    upd();
    const ro = new ResizeObserver(upd); ro.observe(el);
    return () => ro.disconnect();
  }, [active, tabs.length]);
  return (
    <div className={"tsw" + (disabled ? " off" : "")} role="tablist" aria-label={label} aria-disabled={disabled || undefined} title={disabled ? hint : undefined}>
      {!disabled && <div className={"tsw-pill" + (ind.ready ? " anim" : "")} style={{ width: ind.w, transform: "translateX(" + ind.x + "px)" }} />}
      {tabs.map((t) => (
        <button key={t.id} ref={(el) => { refs.current[t.id] = el; }} role="tab" aria-selected={!disabled && t.id === active} disabled={disabled} className={"tsw-b" + (!disabled && t.id === active ? " on" : "")} onClick={() => onChange(t.id)} title={t.label}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
