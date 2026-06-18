"use client";

import { useEffect, useRef, useState } from "react";

type State =
  | { status: "loading" }
  | { status: "ok"; height: number }
  | { status: "error" };

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildSrcdoc(chart: string, id: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: white; padding: 12px; overflow: auto; }
.mermaid svg { max-width: 100%; height: auto; display: block; }
</style>
<script>
var CHART_ID = ${JSON.stringify(id)};
function renderMermaid() {
  try {
    mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'loose' });
    mermaid.run().then(function() {
      setTimeout(function() {
        var h = document.documentElement.scrollHeight;
        window.parent.postMessage({ type: 'mermaid-ok', id: CHART_ID, height: h }, '*');
      }, 150);
    }).catch(function(err) {
      window.parent.postMessage({ type: 'mermaid-err', id: CHART_ID, error: String(err) }, '*');
    });
  } catch (err) {
    window.parent.postMessage({ type: 'mermaid-err', id: CHART_ID, error: String(err) }, '*');
  }
}
function onScriptError() {
  window.parent.postMessage({ type: 'mermaid-err', id: CHART_ID, error: 'CDN load failed' }, '*');
}
<\/script>
</head>
<body>
<div class="mermaid">${escapeHtml(chart)}</div>
<script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js" onload="renderMermaid()" onerror="onScriptError()"><\/script>
</body>
</html>`;
}

export default function MermaidChart({ chart }: { chart: string }) {
  const id = useRef(`mc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`).current;
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    setState({ status: "loading" });

    const handler = (e: MessageEvent) => {
      if (!e.data || e.data.id !== id) return;
      if (e.data.type === "mermaid-ok") {
        setState({ status: "ok", height: Math.min(e.data.height as number, 500) });
      } else if (e.data.type === "mermaid-err") {
        setState({ status: "error" });
      }
    };

    window.addEventListener("message", handler);

    // Fallback: if no response in 12 seconds, show code block
    const timeout = setTimeout(() => {
      setState((prev) => (prev.status === "loading" ? { status: "error" } : prev));
    }, 12000);

    return () => {
      window.removeEventListener("message", handler);
      clearTimeout(timeout);
    };
  }, [chart, id]);

  // Error or timeout → silent code block fallback, no error banner
  if (state.status === "error") {
    return (
      <pre style={{ background: "#1e1e1e", borderRadius: "8px", padding: "14px 16px", overflowX: "auto", margin: "8px 0" }}>
        <code style={{ fontSize: "13px", fontFamily: "monospace", color: "#d4d4d4", whiteSpace: "pre" }}>
          {chart}
        </code>
      </pre>
    );
  }

  return (
    <div
      style={{
        border: "1px solid #e8e8e8",
        borderRadius: "8px",
        overflow: "hidden",
        margin: "8px 0",
        background: "white",
      }}
    >
      {state.status === "loading" && (
        <div style={{ padding: "12px 16px", color: "#aaa", fontSize: "13px", fontStyle: "italic" }}>
          Rendering diagram…
        </div>
      )}
      <iframe
        key={chart}
        srcDoc={buildSrcdoc(chart, id)}
        style={{
          width: "100%",
          height: state.status === "ok" ? `${state.height + 24}px` : "1px",
          border: "none",
          display: "block",
          transition: "height 0.3s ease",
          visibility: state.status === "ok" ? "visible" : "hidden",
        }}
        sandbox="allow-scripts"
        title="Mermaid diagram"
      />
    </div>
  );
}
