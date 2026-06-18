"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (res.ok) {
        router.push("/chat");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error ?? "Login failed. Please check your credentials.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        background: "white",
        border: "1px solid #dddddd",
        borderTop: "3px solid #db0000",
        borderRadius: "4px",
        padding: "40px 36px",
        width: "100%",
        maxWidth: "420px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
      }}
    >
      {/* HDB Logo at top of card */}
      <div style={{ display: "flex", justifyContent: "center", marginBottom: "24px" }}>
        <Image
          src="/hdb-logo.png"
          alt="Housing & Development Board"
          width={180}
          height={44}
          style={{ objectFit: "contain" }}
          priority
        />
      </div>

      <h1
        style={{
          textAlign: "center",
          fontSize: "20px",
          fontWeight: 600,
          color: "#db0000",
          marginBottom: "6px",
        }}
      >
        Super Librarian
      </h1>
      <p
        style={{
          textAlign: "center",
          fontSize: "13px",
          color: "#6c757d",
          marginBottom: "28px",
        }}
      >
        Sign in with your HDB InfoWEB credentials
      </p>

      {error && (
        <div
          role="alert"
          style={{
            background: "#fff5f5",
            border: "1px solid #db0000",
            borderLeft: "4px solid #db0000",
            color: "#db0000",
            padding: "10px 14px",
            borderRadius: "3px",
            fontSize: "13px",
            marginBottom: "20px",
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ marginBottom: "18px" }}>
          <label
            htmlFor="username"
            style={{
              display: "block",
              fontSize: "13px",
              fontWeight: 600,
              color: "#212529",
              marginBottom: "6px",
            }}
          >
            Username
          </label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            disabled={loading}
            placeholder="Enter your username"
            style={{
              width: "100%",
              padding: "9px 12px",
              border: `1px solid ${error ? "#db0000" : "#cccccc"}`,
              borderRadius: "3px",
              fontSize: "14px",
              fontFamily: "inherit",
              outline: "none",
              transition: "border-color 0.15s",
              background: loading ? "#f9f9f9" : "white",
            }}
            onFocus={(e) => { if (!error) (e.target as HTMLInputElement).style.borderColor = "#db0000"; }}
            onBlur={(e) => { if (!error) (e.target as HTMLInputElement).style.borderColor = "#cccccc"; }}
          />
        </div>

        <div style={{ marginBottom: "24px" }}>
          <label
            htmlFor="password"
            style={{
              display: "block",
              fontSize: "13px",
              fontWeight: 600,
              color: "#212529",
              marginBottom: "6px",
            }}
          >
            Password
          </label>
          <div style={{ position: "relative" }}>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              placeholder="Enter your password"
              style={{
                width: "100%",
                padding: "9px 40px 9px 12px",
                border: `1px solid ${error ? "#db0000" : "#cccccc"}`,
                borderRadius: "3px",
                fontSize: "14px",
                fontFamily: "inherit",
                outline: "none",
                transition: "border-color 0.15s",
                background: loading ? "#f9f9f9" : "white",
              }}
              onFocus={(e) => { if (!error) (e.target as HTMLInputElement).style.borderColor = "#db0000"; }}
              onBlur={(e) => { if (!error) (e.target as HTMLInputElement).style.borderColor = "#cccccc"; }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              style={{
                position: "absolute",
                right: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#888",
                padding: "2px",
                lineHeight: 1,
              }}
            >
              {showPassword ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !username || !password}
          style={{
            width: "100%",
            padding: "11px",
            background: loading || !username || !password ? "#cccccc" : "#db0000",
            color: "white",
            border: "none",
            borderRadius: "3px",
            fontSize: "15px",
            fontWeight: 600,
            fontFamily: "inherit",
            cursor: loading || !username || !password ? "not-allowed" : "pointer",
            transition: "background 0.15s",
            letterSpacing: "0.02em",
          }}
          onMouseEnter={(e) => {
            if (!loading && username && password)
              (e.target as HTMLButtonElement).style.background = "#a80000";
          }}
          onMouseLeave={(e) => {
            if (!loading && username && password)
              (e.target as HTMLButtonElement).style.background = "#db0000";
          }}
        >
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>

      <p style={{ textAlign: "center", fontSize: "11px", color: "#6c757d", marginTop: "20px" }}>
        By signing in, you agree to the{" "}
        <a href="#" style={{ color: "#db0000" }}>Terms of Use</a>
        {" "}and{" "}
        <a href="#" style={{ color: "#db0000" }}>Privacy Policy</a>.
      </p>
    </div>
  );
}
