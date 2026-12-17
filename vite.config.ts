import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";

// Tiny local proxy for "Ask Sama" live generation. The AI key stays on this server; the browser never sees it.
function askProxy(env: Record<string, string>): Plugin {
  const key = (n: string) => env[n] || process.env[n] || "";
  const provider = () => (key("OPENAI_API_KEY") ? "openai" : key("ANTHROPIC_API_KEY") ? "anthropic" : key("THESYS_API_KEY") ? "thesys" : null);
  const body = (req: IncomingMessage) => new Promise<any>((ok, bad) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => { try { ok(JSON.parse(s || "{}")); } catch (e) { bad(e); } }); });
  async function pipeSSE(r: Response, res: ServerResponse, pick: (j: any) => string | undefined) {
    if (!r.ok || !r.body) { res.statusCode = 502; res.end("Upstream error " + r.status + ": " + (await r.text()).slice(0, 300)); return; }
    res.setHeader("content-type", "text/plain; charset=utf-8");
    const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = "";
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop() ?? "";
      for (const l of lines) { const t = l.trim(); if (!t.startsWith("data:")) continue; const d = t.slice(5).trim(); if (d === "[DONE]") continue; try { const piece = pick(JSON.parse(d)); if (piece) res.write(piece); } catch {} }
    }
    res.end();
  }
  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url?.startsWith("/api/ask-status")) { res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ live: !!provider(), provider: provider() })); return; }
    if (!req.url?.startsWith("/api/generate")) return next();
    const p = provider();
    if (!p) { res.statusCode = 503; res.end("No AI key configured"); return; }
    try {
      const { system, question } = await body(req);
      const messages = [{ role: "system", content: String(system) }, { role: "user", content: String(question).slice(0, 600) }];
      if (p === "anthropic") {
        const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": key("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01", "content-type": "application/json" },
          body: JSON.stringify({ model: key("ANTHROPIC_MODEL") || "claude-sonnet-4-5", max_tokens: 2000, stream: true, system: String(system), messages: [messages[1]] }) });
        return pipeSSE(r, res, (j) => (j.type === "content_block_delta" ? j.delta?.text : undefined));
      }
      const base = p === "openai" ? key("OPENAI_BASE_URL") || "https://api.openai.com/v1" : key("THESYS_BASE_URL") || "https://api.thesys.dev/v1/embed";
      const model = p === "openai" ? key("OPENAI_MODEL") || "gpt-4.1-mini" : key("THESYS_MODEL") || "c1/openai/gpt-5/v-20250930";
      const r = await fetch(base + "/chat/completions", { method: "POST", headers: { authorization: "Bearer " + key(p === "openai" ? "OPENAI_API_KEY" : "THESYS_API_KEY"), "content-type": "application/json" },
        body: JSON.stringify({ model, stream: true, messages }) });
      return pipeSSE(r, res, (j) => j.choices?.[0]?.delta?.content);
    } catch (e) { res.statusCode = 500; res.end(String(e)); }
  };
  return { name: "ask-sama-proxy", configureServer(s) { s.middlewares.use(handler); }, configurePreviewServer(s) { s.middlewares.use(handler); } };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), askProxy(loadEnv(mode, process.cwd(), ""))],
  server: { host: "0.0.0.0", port: 5185, strictPort: true },
}));
