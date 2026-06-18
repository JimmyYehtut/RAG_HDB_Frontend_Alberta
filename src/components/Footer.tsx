"use client";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      style={{
        borderTop: "1px solid #dddddd",
        background: "#f4f4f4",
        padding: "16px 0",
      }}
    >
      <div
        className="max-w-7xl mx-auto px-4"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px",
          fontSize: "12px",
          color: "#555",
        }}
      >
        <span>© {year} Housing & Development Board</span>
        <div style={{ display: "flex", gap: "16px" }}>
          {["Privacy Statement", "Terms of Use", "Reach Us", "Rate This Site"].map((link) => (
            <a
              key={link}
              href="#"
              style={{
                color: "#db0000",
                textDecoration: "none",
              }}
              onMouseEnter={(e) => ((e.target as HTMLAnchorElement).style.textDecoration = "underline")}
              onMouseLeave={(e) => ((e.target as HTMLAnchorElement).style.textDecoration = "none")}
            >
              {link}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
