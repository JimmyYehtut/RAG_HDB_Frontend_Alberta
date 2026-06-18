import Image from "next/image";

export default function TypingIndicator() {
  return (
    <div className="message-enter" style={{ display: "flex", gap: "8px", alignItems: "flex-end", marginBottom: "16px" }}>
      {/* HDB icon avatar */}
      <div style={{ width: "36px", height: "36px", flexShrink: 0 }}>
        <Image src="/site-logo-only-small.png" alt="Super Librarian" width={36} height={36} style={{ display: "block", borderRadius: "6px" }} />
      </div>

      <div
        style={{
          background: "white",
          border: "1px solid #dddddd",
          borderRadius: "12px 12px 12px 2px",
          padding: "12px 16px",
          display: "flex",
          gap: "6px",
          alignItems: "center",
          boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        }}
      >
        <div className="typing-dot" style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#db0000" }} />
        <div className="typing-dot" style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#db0000" }} />
        <div className="typing-dot" style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#db0000" }} />
      </div>
    </div>
  );
}
