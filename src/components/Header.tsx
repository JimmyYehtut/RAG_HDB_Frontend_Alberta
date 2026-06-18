"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

interface HeaderProps {
  username?: string;
  showAuth?: boolean;
}

export default function Header({ username, showAuth = false }: HeaderProps) {
  const router = useRouter();

  async function handleSignOut() {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/");
    router.refresh();
  }

  return (
    <header style={{ backgroundColor: "#db0000" }}>
      <div style={{ padding: "0 16px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: "48px" }}>
          {/* HDB Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                background: "white",
                borderRadius: "4px",
                padding: "4px 8px",
                display: "flex",
                alignItems: "center",
              }}
            >
              <Image
                src="/hdb-logo.png"
                alt="Housing & Development Board"
                width={120}
                height={29}
                style={{ objectFit: "contain", display: "block" }}
                priority
              />
            </div>
            <div
              style={{
                borderLeft: "1px solid rgba(255,255,255,0.4)",
                paddingLeft: "12px",
              }}
            >
              <div style={{ color: "white", fontSize: "14px", fontWeight: 600, lineHeight: 1.2 }}>
                Super Librarian
              </div>
              <div style={{ color: "rgba(255,255,255,0.75)", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                HDB InfoWEB
              </div>
            </div>
          </div>

          {/* Right side */}
          {showAuth && username && (
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ color: "rgba(255,255,255,0.85)", fontSize: "13px" }}>
                Welcome, <strong style={{ color: "white" }}>{username}</strong>
              </span>
              <button
                onClick={handleSignOut}
                style={{
                  border: "1px solid rgba(255,255,255,0.6)",
                  background: "transparent",
                  color: "white",
                  padding: "5px 14px",
                  borderRadius: "3px",
                  fontSize: "13px",
                  cursor: "pointer",
                  fontFamily: "inherit",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) => { (e.currentTarget).style.background = "rgba(255,255,255,0.15)"; }}
                onMouseLeave={(e) => { (e.currentTarget).style.background = "transparent"; }}
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
      <div style={{ height: "3px", background: "rgba(0,0,0,0.2)" }} />
    </header>
  );
}
