"use client";

import React from "react";

interface State { hasError: boolean; }

export default class ChatErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ChatErrorBoundary] Render error:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1, padding: "40px 24px" }}>
          <div style={{ maxWidth: "480px", width: "100%", textAlign: "center", padding: "36px 32px", border: "1px solid #f5c0c0", borderTop: "4px solid #db0000", borderRadius: "10px", background: "#fff9f9", boxShadow: "0 4px 16px rgba(219,0,0,0.06)" }}>
            <div style={{ width: "48px", height: "48px", background: "#fff0f0", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#db0000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#212529", marginBottom: "8px" }}>Oops! Something went wrong</h3>
            <p style={{ fontSize: "13px", color: "#6c757d", lineHeight: 1.65, marginBottom: "24px" }}>
              A message caused a rendering error. Your session data is safe — you can dismiss this and continue the conversation, or start a new chat.
            </p>
            <button
              onClick={() => this.setState({ hasError: false })}
              style={{ background: "#db0000", color: "white", border: "none", borderRadius: "6px", padding: "10px 24px", fontSize: "13px", fontWeight: 600, fontFamily: "inherit", cursor: "pointer", transition: "background 0.15s" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#a80000"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#db0000"; }}
            >
              Dismiss Error
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
