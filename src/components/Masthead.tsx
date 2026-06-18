"use client";

import { useState } from "react";

export default function Masthead() {
  const [open, setOpen] = useState(false);

  return (
    <div className="w-full" style={{ backgroundColor: "#f0f0f0", borderBottom: "1px solid #e0e0e0" }}>
      <div className="max-w-7xl mx-auto px-4">
        <div
          className="flex items-center gap-2 py-2 cursor-pointer select-none"
          onClick={() => setOpen((v) => !v)}
          style={{ fontSize: "12px", color: "#333" }}
        >
          {/* Singapore lion crest SVG */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 29 29"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <circle cx="14.5" cy="14.5" r="14.5" fill="#db0000" />
            <text
              x="14.5"
              y="19"
              textAnchor="middle"
              fontSize="14"
              fontWeight="bold"
              fill="white"
              fontFamily="serif"
            >
              SG
            </text>
          </svg>
          <span style={{ fontWeight: 500 }}>A Singapore Government Agency Website</span>
          <span className="ml-1 flex items-center gap-1" style={{ color: "#1361f0", fontSize: "11px" }}>
            How to identify
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="10"
              height="10"
              viewBox="0 0 10 10"
              style={{
                transform: open ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.2s",
              }}
            >
              <path d="M1 3l4 4 4-4" stroke="#1361f0" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            </svg>
          </span>
        </div>

        {open && (
          <div
            className="masthead-panel pb-4"
            style={{
              borderTop: "1px solid #d9d9d9",
              display: "flex",
              gap: "24px",
              paddingTop: "12px",
              fontSize: "13px",
              color: "#333",
            }}
          >
            <div className="flex items-start gap-3" style={{ flex: 1 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: "#db0000",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="white" />
                  <circle cx="12" cy="9" r="2.5" fill="#db0000" />
                </svg>
              </div>
              <div>
                <p style={{ fontWeight: 600, marginBottom: 4 }}>Official website links end in .gov.sg</p>
                <p style={{ color: "#555", lineHeight: 1.5 }}>
                  Government agencies communicate via <strong>.gov.sg</strong> websites
                  (e.g. go.gov.sg/open). Beware of phishing websites.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3" style={{ flex: 1 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: "#0076d6",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="11" width="18" height="11" rx="2" stroke="white" strokeWidth="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="white" strokeWidth="2" />
                </svg>
              </div>
              <div>
                <p style={{ fontWeight: 600, marginBottom: 4 }}>Secure websites use HTTPS</p>
                <p style={{ color: "#555", lineHeight: 1.5 }}>
                  Look for a <strong>lock (🔒)</strong> or <strong>https://</strong> as an added
                  precaution. Share sensitive information only on official secure websites.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
