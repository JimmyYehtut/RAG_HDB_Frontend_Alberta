"use client";

import { useEffect, useRef, useState, useCallback } from "react";

type RenderState =
  | { status: "loading" }
  | { status: "ok"; height: number }
  | { status: "error" };

type DownloadState = "idle" | "capturing" | "error";
type XlState = "idle" | "capturing" | "no-tables" | "error";

const ZOOM_STEPS = [50, 75, 100, 125, 150, 175, 200];
const HEIGHT_FIX = `<style>html,body{height:auto!important;min-height:0!important;}</style>`;

/* ─── srcdoc: height reporter + zoom listener ─── */
function buildSrcdoc(html: string, id: string): string {
  const script = `<script>
var CHART_ID = ${JSON.stringify(id)};

// Report initial height
setTimeout(function() {
  try {
    window.parent.postMessage({ type:'html-ok', id:CHART_ID, height:document.body.scrollHeight }, '*');
  } catch(e) {
    window.parent.postMessage({ type:'html-err', id:CHART_ID }, '*');
  }
}, 300);

// Zoom on demand
window.addEventListener('message', function(e) {
  if (!e.data || e.data.id !== CHART_ID || e.data.type !== 'set-zoom') return;
  document.documentElement.style.zoom = e.data.level;
});
<\/script>`;

  if (/<\/body>/i.test(html)) {
    let r = html;
    if (/<\/head>/i.test(r)) r = r.replace(/<\/head>/i, `${HEIGHT_FIX}</head>`);
    return r.replace(/<\/body>/i, `${script}</body>`);
  }
  if (/<html[\s>]/i.test(html)) return html + HEIGHT_FIX + script;

  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{box-sizing:border-box;}html,body{height:auto!important;min-height:0!important;margin:0;}body{padding:12px;font-family:system-ui,sans-serif;}</style>
</head><body>${html}${script}</body></html>`;
}

/* ─── clean srcdoc for capture (no scripts) ─── */
function buildCaptureSrcdoc(html: string): string {
  if (/<html[\s>]/i.test(html)) return html;
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>*{box-sizing:border-box;}html,body{margin:0;height:auto!important;}body{padding:12px;font-family:system-ui,sans-serif;}</style>
</head><body>${html}</body></html>`;
}

/* ─── Icons ─── */
const icons = {
  expand: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>
      <line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
    </svg>
  ),
  collapse: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/>
      <line x1="10" y1="14" x2="3" y2="21"/><line x1="21" y1="3" x2="14" y2="10"/>
    </svg>
  ),
  download: (spinning: boolean) => spinning ? (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
      style={{ animation: "spin 0.8s linear infinite" }}>
      <path d="M12 3a9 9 0 0 1 9 9"/>
    </svg>
  ) : (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  excel: (spinning: boolean) => spinning ? (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
      style={{ animation: "spin 0.8s linear infinite" }}>
      <path d="M12 3a9 9 0 0 1 9 9"/>
    </svg>
  ) : (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <line x1="3" y1="9" x2="21" y2="9"/>
      <line x1="3" y1="15" x2="21" y2="15"/>
      <line x1="9" y1="3" x2="9" y2="21"/>
    </svg>
  ),
};

/* ─── Small chrome button ─── */
function ChromeBtn({ onClick, title, disabled, children, danger }: {
  onClick: () => void; title: string; disabled?: boolean; children: React.ReactNode; danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        background: danger ? "rgba(219,0,0,0.08)" : "none",
        border: "none",
        cursor: disabled ? "wait" : "pointer",
        color: danger ? "#db0000" : "#888",
        padding: "3px 5px",
        borderRadius: "4px",
        display: "flex",
        alignItems: "center",
        gap: "3px",
        fontSize: "11px",
        fontFamily: "inherit",
        lineHeight: 1,
        transition: "background 0.12s, color 0.12s",
      }}
      onMouseEnter={(e) => { if (!disabled) { e.currentTarget.style.background = "#e0e0e0"; e.currentTarget.style.color = "#212529"; } }}
      onMouseLeave={(e) => { e.currentTarget.style.background = danger ? "rgba(219,0,0,0.08)" : "none"; e.currentTarget.style.color = danger ? "#db0000" : "#888"; }}
    >
      {children}
    </button>
  );
}

export default function HtmlPreview({ html }: { html: string }) {
  const id = useRef(`hp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`).current;
  const [renderState, setRenderState] = useState<RenderState>({ status: "loading" });
  const [manualHeight, setManualHeight] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dlState, setDlState] = useState<DownloadState>("idle");
  const [xlState, setXlState] = useState<XlState>("idle");
  const [zoom, setZoom] = useState(100);

  const inlineRef = useRef<HTMLIFrameElement>(null);
  const fullscreenRef = useRef<HTMLIFrameElement>(null);
  const dragRef = useRef<{ startY: number; startH: number } | null>(null);

  /* Send zoom to active iframe */
  const sendZoom = useCallback((level: number, target?: HTMLIFrameElement | null) => {
    const iframe = target ?? (isFullscreen ? fullscreenRef.current : inlineRef.current);
    iframe?.contentWindow?.postMessage({ type: "set-zoom", id, level: level / 100 }, "*");
  }, [id, isFullscreen]);

  /* When entering fullscreen, sync current zoom */
  useEffect(() => {
    if (isFullscreen) {
      setTimeout(() => sendZoom(zoom, fullscreenRef.current), 400);
    }
  }, [isFullscreen]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Zoom controls */
  function zoomIn() {
    const next = ZOOM_STEPS.find(s => s > zoom) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
    setZoom(next);
    sendZoom(next);
  }
  function zoomOut() {
    const prev = [...ZOOM_STEPS].reverse().find(s => s < zoom) ?? ZOOM_STEPS[0];
    setZoom(prev);
    sendZoom(prev);
  }
  function resetZoom() {
    setZoom(100);
    sendZoom(100);
  }

  /* Height reporter */
  useEffect(() => {
    setRenderState({ status: "loading" });
    const handler = (e: MessageEvent) => {
      if (!e.data || e.data.id !== id) return;
      if (e.data.type === "html-ok") setRenderState({ status: "ok", height: Math.min(e.data.height as number, 500) });
      if (e.data.type === "html-err") setRenderState({ status: "error" });
    };
    window.addEventListener("message", handler);
    const t = setTimeout(() => setRenderState(p => p.status === "loading" ? { status: "error" } : p), 10000);
    return () => { window.removeEventListener("message", handler); clearTimeout(t); };
  }, [html, id]);

  /* Escape closes fullscreen */
  useEffect(() => {
    if (!isFullscreen) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") setIsFullscreen(false); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [isFullscreen]);

  /* PNG download via parent-side html2canvas on hidden non-sandboxed iframe */
  async function downloadAsPng() {
    if (dlState === "capturing") return;
    setDlState("capturing");
    const captureIframe = document.createElement("iframe");
    captureIframe.style.cssText =
      "position:fixed;top:-9999px;left:-9999px;width:1280px;height:800px;border:none;visibility:hidden;pointer-events:none;";
    captureIframe.srcdoc = buildCaptureSrcdoc(html);
    document.body.appendChild(captureIframe);
    try {
      await new Promise<void>((res) => { captureIframe.onload = () => res(); setTimeout(res, 6000); });
      await new Promise(r => setTimeout(r, 500));
      const doc = captureIframe.contentDocument;
      if (!doc?.body) throw new Error("No document");
      const w = doc.body.scrollWidth, h = doc.body.scrollHeight;
      captureIframe.style.width = `${w}px`;
      captureIframe.style.height = `${h}px`;
      await new Promise(r => setTimeout(r, 100));
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(doc.body, {
        useCORS: true, allowTaint: true, scale: 2,
        width: w, height: h, windowWidth: w, windowHeight: h,
        backgroundColor: "#ffffff", logging: false,
      });
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `html-preview-${Date.now()}.png`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setDlState("idle");
    } catch (err) {
      console.error("PNG capture failed:", err);
      setDlState("error");
      setTimeout(() => setDlState("idle"), 3000);
    } finally {
      document.body.removeChild(captureIframe);
    }
  }

  /* Excel download — extracts all <table> elements into .xlsx sheets */
  async function downloadAsExcel() {
    if (xlState === "capturing") return;
    setXlState("capturing");
    const captureIframe = document.createElement("iframe");
    captureIframe.style.cssText =
      "position:fixed;top:-9999px;left:-9999px;width:1280px;height:800px;border:none;visibility:hidden;pointer-events:none;";
    captureIframe.srcdoc = buildCaptureSrcdoc(html);
    document.body.appendChild(captureIframe);
    try {
      await new Promise<void>((res) => { captureIframe.onload = () => res(); setTimeout(res, 5000); });
      await new Promise(r => setTimeout(r, 300));
      const doc = captureIframe.contentDocument;
      if (!doc) throw new Error("No document");
      const tables = doc.querySelectorAll("table");
      if (tables.length === 0) {
        setXlState("no-tables");
        setTimeout(() => setXlState("idle"), 3000);
        return;
      }
      const XLSX = await import("xlsx");
      const wb = XLSX.utils.book_new();
      tables.forEach((table, i) => {
        const ws = XLSX.utils.table_to_sheet(table);
        XLSX.utils.book_append_sheet(wb, ws, tables.length === 1 ? "Sheet1" : `Table ${i + 1}`);
      });
      const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
      const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `html-tables-${Date.now()}.xlsx`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setXlState("idle");
    } catch (err) {
      console.error("Excel export failed:", err);
      setXlState("error");
      setTimeout(() => setXlState("idle"), 3000);
    } finally {
      document.body.removeChild(captureIframe);
    }
  }

  /* Drag-to-resize */
  function startResize(e: React.MouseEvent) {
    e.preventDefault();
    const startH = manualHeight ?? (renderState.status === "ok" ? renderState.height : 200);
    dragRef.current = { startY: e.clientY, startH };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      setManualHeight(Math.max(80, Math.min(dragRef.current.startH + ev.clientY - dragRef.current.startY, window.innerHeight * 0.85)));
    };
    const onUp = () => { dragRef.current = null; document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }

  const displayHeight = manualHeight ?? (renderState.status === "ok" ? renderState.height : 0);
  const isReady = renderState.status === "ok";
  const hasTable = /<table[\s>]/i.test(html);
  const srcdoc = buildSrcdoc(html, id);

  /* Fallback */
  if (renderState.status === "error") {
    return (
      <div style={{ margin: "8px 0" }}>
        <div style={{ background: "#2d2d2d", borderRadius: "8px 8px 0 0", padding: "5px 14px" }}>
          <span style={{ fontSize: "11px", color: "#888", fontFamily: "monospace" }}>html</span>
        </div>
        <pre style={{ background: "#1e1e1e", borderRadius: "0 0 8px 8px", padding: "14px 16px", overflowX: "auto", margin: 0 }}>
          <code style={{ fontSize: "13px", fontFamily: "monospace", color: "#d4d4d4" }}>{html}</code>
        </pre>
      </div>
    );
  }

  /* ─── Chrome bar ─── */
  function ChromeBar({ fullscreen }: { fullscreen: boolean }) {
    return (
      <div style={{ background: "#f0f0f0", borderBottom: "1px solid #e0e0e0", padding: "5px 10px", display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
        {/* Traffic lights */}
        <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#ff5f57" }} />
        <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#febc2e" }} />
        <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#28c840" }} />
        <span style={{ fontSize: "11px", color: "#999", fontFamily: "monospace", marginLeft: "6px" }}>HTML Preview</span>

        <div style={{ flex: 1 }} />

        {/* ── Zoom controls ── */}
        {isReady && (
          <div style={{ display: "flex", alignItems: "center", gap: "1px", background: "#e4e4e4", borderRadius: "5px", padding: "1px" }}>
            <ChromeBtn onClick={zoomOut} title="Zoom out" disabled={zoom <= ZOOM_STEPS[0]}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </ChromeBtn>
            <button
              onClick={resetZoom}
              title="Reset zoom (100%)"
              style={{ background: "none", border: "none", cursor: "pointer", color: zoom === 100 ? "#aaa" : "#212529", fontSize: "11px", fontWeight: 600, fontFamily: "monospace", padding: "2px 5px", borderRadius: "3px", minWidth: "38px", textAlign: "center", transition: "background 0.12s" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#d8d8d8"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "none"; }}
            >
              {zoom}%
            </button>
            <ChromeBtn onClick={zoomIn} title="Zoom in" disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </ChromeBtn>
          </div>
        )}

        {/* Download PNG */}
        {isReady && (
          <ChromeBtn onClick={downloadAsPng} title={dlState === "error" ? "Capture failed — try again" : "Download as PNG"} disabled={dlState === "capturing"} danger={dlState === "error"}>
            {icons.download(dlState === "capturing")}
            <span>{dlState === "capturing" ? "Capturing…" : dlState === "error" ? "Failed" : "PNG"}</span>
          </ChromeBtn>
        )}

        {/* Download Excel — only shown when HTML contains a <table> */}
        {isReady && hasTable && (
          <ChromeBtn
            onClick={downloadAsExcel}
            title={xlState === "no-tables" ? "No tables found in HTML" : xlState === "error" ? "Export failed — try again" : "Download tables as Excel (.xlsx)"}
            disabled={xlState === "capturing"}
            danger={xlState === "error" || xlState === "no-tables"}
          >
            {icons.excel(xlState === "capturing")}
            <span>{xlState === "capturing" ? "Exporting…" : xlState === "error" ? "Failed" : xlState === "no-tables" ? "No tables" : "Excel"}</span>
          </ChromeBtn>
        )}

        {/* Fullscreen toggle */}
        <ChromeBtn onClick={() => setIsFullscreen(!fullscreen)} title={fullscreen ? "Exit fullscreen (Esc)" : "Expand to fullscreen"}>
          {fullscreen ? icons.collapse : icons.expand}
        </ChromeBtn>
      </div>
    );
  }

  return (
    <>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* ── Inline preview ── */}
      <div style={{ border: "1px solid #e8e8e8", borderRadius: "8px", overflow: "hidden", margin: "8px 0", display: "flex", flexDirection: "column" }}>
        <ChromeBar fullscreen={false} />

        {renderState.status === "loading" && (
          <div style={{ padding: "12px 16px", color: "#aaa", fontSize: "13px", fontStyle: "italic", background: "white" }}>
            Rendering…
          </div>
        )}

        <iframe
          ref={inlineRef}
          key={html}
          srcDoc={srcdoc}
          style={{
            width: "100%",
            height: displayHeight > 0 ? `${displayHeight}px` : "1px",
            border: "none",
            display: "block",
            transition: dragRef.current ? "none" : "height 0.3s ease",
            visibility: isReady ? "visible" : "hidden",
            overflow: "auto",
          }}
          sandbox="allow-scripts"
          title="HTML preview"
        />

        {isReady && (
          <div
            onMouseDown={startResize}
            title="Drag to resize"
            style={{ height: "8px", background: "linear-gradient(to bottom, #e8e8e8, #f4f4f4)", cursor: "ns-resize", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, userSelect: "none" }}
          >
            <div style={{ width: "32px", height: "3px", borderRadius: "2px", background: "#ccc" }} />
          </div>
        )}
      </div>

      {/* ── Fullscreen overlay ── */}
      {isFullscreen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "white", display: "flex", flexDirection: "column" }}>
          <ChromeBar fullscreen={true} />
          <iframe
            ref={fullscreenRef}
            srcDoc={srcdoc}
            style={{ flex: 1, border: "none", display: "block", overflow: "auto" }}
            sandbox="allow-scripts"
            title="HTML preview (fullscreen)"
          />
        </div>
      )}
    </>
  );
}
