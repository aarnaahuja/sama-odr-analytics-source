// Hide OpenUI's dev-only Inspect widget (a floating button loaded from a CDN) so the showcase stays clean.
// Delete this file's import in main.tsx to bring the widget back while developing.
(globalThis as Record<symbol, unknown>)[Symbol.for("openui.devtools.autoMount")] = true;
export {};
