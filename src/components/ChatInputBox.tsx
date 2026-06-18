"use client";

import { useState, useRef, useEffect, useImperativeHandle, forwardRef, KeyboardEvent } from "react";

export interface ChatInputBoxHandle {
  setValue: (text: string) => void;
  focus: () => void;
}

interface Props {
  onSend: (text: string) => void;
  streaming: boolean;
}

const ChatInputBox = forwardRef<ChatInputBoxHandle, Props>(function ChatInputBox({ onSend, streaming }, ref) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(ref, () => ({
    setValue(text: string) { setInput(text); setTimeout(() => textareaRef.current?.focus(), 0); },
    focus() { textareaRef.current?.focus(); },
  }));

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  }, [input]);

  const canSend = !!input.trim() && !streaming;

  function handleSubmit() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    onSend(text);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  }

  return (
    <div style={{ padding: "0 24px 16px", background: "white", flexShrink: 0 }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <div
          style={{ display: "flex", alignItems: "center", gap: "8px", background: "#f7f7f7", border: "1px solid #e4e4e4", borderRadius: "28px", padding: "8px 14px", transition: "border-color 0.15s, box-shadow 0.15s" }}
          onFocusCapture={(e) => { const d = e.currentTarget as HTMLDivElement; d.style.background = "white"; d.style.borderColor = "#db0000"; d.style.boxShadow = "0 0 0 3px rgba(219,0,0,0.08)"; }}
          onBlurCapture={(e) => { const d = e.currentTarget as HTMLDivElement; d.style.background = "#f7f7f7"; d.style.borderColor = "#e4e4e4"; d.style.boxShadow = "none"; }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about HDB…"
            disabled={streaming}
            rows={1}
            style={{ flex: 1, border: "none", background: "transparent", resize: "none", outline: "none", fontSize: "15px", fontFamily: "inherit", lineHeight: 1.5, color: "#212529", maxHeight: "160px", overflowY: "auto", paddingTop: "6px", paddingBottom: "6px", paddingLeft: "8px" }}
          />

          <button
            onClick={handleSubmit}
            disabled={!canSend}
            title="Send"
            style={{ background: canSend ? "#db0000" : "#d4d4d4", border: "none", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: canSend ? "pointer" : "not-allowed", flexShrink: 0, transition: "background 0.15s" }}
            onMouseEnter={(e) => { if (canSend) e.currentTarget.style.background = "#a80000"; }}
            onMouseLeave={(e) => { if (canSend) e.currentTarget.style.background = "#db0000"; }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
            </svg>
          </button>
        </div>

        <p style={{ fontSize: "12px", color: "#6c757d", textAlign: "center", marginTop: "10px", lineHeight: 1.5 }}>
          Super Librarian can make mistakes. Verify important information at{" "}
          <a href="https://www.hdb.gov.sg" target="_blank" rel="noopener noreferrer" style={{ color: "#0a676d", textDecoration: "underline" }}>hdb.gov.sg</a>.
        </p>
      </div>
    </div>
  );
});

export default ChatInputBox;
