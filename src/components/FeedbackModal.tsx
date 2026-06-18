"use client";

import { useState, useEffect, useRef } from "react";

interface FeedbackModalProps {
  answerSnippet: string;
  existingText?: string;
  onSubmit: (text: string) => void;
  onClose: () => void;
}

export default function FeedbackModal({ answerSnippet, existingText, onSubmit, onClose }: FeedbackModalProps) {
  const [text, setText] = useState(existingText ?? "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  function handleSubmit() {
    onSubmit(text.trim());
    onClose();
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: "white",
          borderRadius: "6px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
          width: "100%",
          maxWidth: "480px",
          margin: "16px",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "#db0000",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span style={{ color: "white", fontWeight: 600, fontSize: "14px" }}>Share your feedback</span>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", color: "rgba(255,255,255,0.8)", cursor: "pointer", lineHeight: 1, padding: "2px" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "18px" }}>
          {/* Answer preview */}
          <div
            style={{
              background: "#f9f9f9",
              border: "1px solid #e8e8e8",
              borderLeft: "3px solid #db0000",
              borderRadius: "3px",
              padding: "8px 12px",
              fontSize: "12px",
              color: "#666",
              marginBottom: "14px",
              maxHeight: "60px",
              overflow: "hidden",
              lineHeight: 1.5,
            }}
          >
            {answerSnippet.slice(0, 180)}{answerSnippet.length > 180 ? "…" : ""}
          </div>

          <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#333", marginBottom: "6px" }}>
            What could be improved?
          </label>
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Describe any issues, inaccuracies, or suggestions…"
            rows={4}
            style={{
              width: "100%",
              padding: "9px 12px",
              border: "1px solid #cccccc",
              borderRadius: "3px",
              fontSize: "13px",
              fontFamily: "inherit",
              resize: "vertical",
              outline: "none",
              color: "#333",
              lineHeight: 1.5,
            }}
            onFocus={(e) => (e.target.style.borderColor = "#db0000")}
            onBlur={(e) => (e.target.style.borderColor = "#cccccc")}
          />
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "12px 18px",
            borderTop: "1px solid #f0f0f0",
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: "7px 16px",
              border: "1px solid #ccc",
              borderRadius: "3px",
              background: "white",
              color: "#555",
              fontSize: "13px",
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            style={{
              padding: "7px 16px",
              border: "none",
              borderRadius: "3px",
              background: "#db0000",
              color: "white",
              fontSize: "13px",
              fontWeight: 600,
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
