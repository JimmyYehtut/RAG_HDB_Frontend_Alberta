"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import FollowUpQuestions from "./FollowUpQuestions";
import MessageActions from "./MessageActions";
import FeedbackModal from "./FeedbackModal";
import ChatErrorBoundary from "./ChatErrorBoundary";
import ChatInputBox, { type ChatInputBoxHandle } from "./ChatInputBox";
import { upsertFeedback, getFeedback } from "@/lib/feedback";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp?: Date;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  followUps: string[];
  ratings: Record<number, "up" | "down">;
  createdAt: Date;
}

interface FeedbackTarget {
  convId: string;
  msgIndex: number;
  answerSnippet: string;
}

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

function getTitle(messages: Message[]) {
  const first = messages.find((m) => m.role === "user");
  if (!first) return "New chat";
  return first.content.slice(0, 50) + (first.content.length > 50 ? "…" : "");
}

async function streamChat(
  messages: { role: string; content: string }[],
  onDelta: (delta: string) => void
): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok || !res.body) throw new Error((await res.text()) || "API error");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let accumulated = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6).trim();
      if (data === "[DONE]") break;
      try {
        const json = JSON.parse(data);
        const delta = json.choices?.[0]?.delta?.content ?? "";
        if (delta) { accumulated += delta; onDelta(accumulated); }
      } catch { /* skip */ }
    }
  }
  return accumulated;
}

export default function ChatInterface({ username }: { username: string }) {
  const router = useRouter();

  const initConv: Conversation = {
    id: generateId(), title: "New chat", messages: [], followUps: [], ratings: {}, createdAt: new Date(),
  };
  const [conversations, setConversations] = useState<Conversation[]>([initConv]);
  const [activeId, setActiveId] = useState(initConv.id);
  const [streaming, setStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [search, setSearch] = useState("");

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<FeedbackTarget | null>(null);
  const [feedbackTracker, setFeedbackTracker] = useState<Record<string, boolean>>({});
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const editRef = useRef<HTMLTextAreaElement>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputBoxRef = useRef<ChatInputBoxHandle>(null);
  const activeConv = conversations.find((c) => c.id === activeId)!;

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [activeConv?.messages, streaming]);
  useEffect(() => { if (editingIndex !== null) editRef.current?.focus(); }, [editingIndex]);

  async function handleSignOut() {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/");
    router.refresh();
  }

  function updateConv(id: string, updater: (prev: Conversation) => Conversation) {
    setConversations((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
  }

  function newChat() {
    const conv: Conversation = {
      id: generateId(), title: "New chat", messages: [], followUps: [], ratings: {}, createdAt: new Date(),
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    setSearch("");
    setEditingIndex(null);
    inputBoxRef.current?.setValue("");
  }

  async function fetchFollowUps(messages: Message[]) {
    try {
      const res = await fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: messages.map(({ role, content }) => ({ role, content })) }),
      });
      if (!res.ok) return [];
      return (await res.json()).questions as string[];
    } catch { return []; }
  }

  async function doSend(convId: string, historyMessages: Message[], newUserMsg: Message | null) {
    setStreaming(true);
    setEditingIndex(null);
    const allMsgs = newUserMsg ? [...historyMessages, newUserMsg] : historyMessages;
    const apiHistory = allMsgs.map(({ role, content }) => ({ role, content }));

    updateConv(convId, (c) => ({
      ...c,
      messages: [...allMsgs, { role: "assistant", content: "", timestamp: new Date() }],
      followUps: [],
      title: getTitle(allMsgs),
    }));

    try {
      const finalContent = await streamChat(apiHistory, (snap) => {
        updateConv(convId, (c) => {
          const msgs = [...c.messages];
          msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content: snap };
          return { ...c, messages: msgs };
        });
      });
      const finalMsgs = [...allMsgs, { role: "assistant" as const, content: finalContent, timestamp: new Date() }];
      updateConv(convId, (c) => ({ ...c, followUps: [] }));
      const questions = await fetchFollowUps(finalMsgs);
      updateConv(convId, (c) => ({ ...c, followUps: questions }));
    } catch (err) {
      updateConv(convId, (c) => {
        const msgs = [...c.messages];
        msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content: `Error: ${err instanceof Error ? err.message : "Unknown error"}` };
        return { ...c, messages: msgs };
      });
    } finally {
      setStreaming(false);
      inputBoxRef.current?.focus();
    }
  }

  async function sendMessage(text: string) {
    if (!text.trim() || streaming) return;
    await doSend(activeId, activeConv.messages, { role: "user", content: text.trim(), timestamp: new Date() });
  }

  async function handleRegenerate(convId: string) {
    if (streaming) return;
    const conv = conversations.find((c) => c.id === convId)!;
    await doSend(convId, conv.messages.slice(0, -1), null);
  }

  async function submitEdit(convId: string, newContent: string, msgIndex: number) {
    if (!newContent.trim() || streaming) return;
    const conv = conversations.find((c) => c.id === convId)!;
    await doSend(convId, conv.messages.slice(0, msgIndex), { role: "user", content: newContent.trim(), timestamp: new Date() });
  }

  function handleRating(convId: string, msgIndex: number, vote: "up" | "down") {
    const conv = conversations.find((c) => c.id === convId)!;
    const existing = conv.ratings[msgIndex];
    const newRating = existing === vote ? undefined : vote;
    updateConv(convId, (c) => {
      const ratings = { ...c.ratings };
      if (newRating) ratings[msgIndex] = newRating; else delete ratings[msgIndex];
      return { ...c, ratings };
    });
    const msgs = conv.messages;
    const question = [...msgs].slice(0, msgIndex).reverse().find((m) => m.role === "user")?.content ?? "";
    upsertFeedback({
      conversationId: convId, messageIndex: msgIndex,
      questionSnippet: question.slice(0, 200), answerSnippet: msgs[msgIndex]?.content.slice(0, 200) ?? "",
      rating: newRating ?? null, feedbackText: getFeedback(convId, msgIndex)?.feedbackText ?? "",
    });
  }

  function handleFeedbackSubmit(text: string) {
    if (!feedbackTarget) return;
    const { convId, msgIndex, answerSnippet } = feedbackTarget;
    const conv = conversations.find((c) => c.id === convId)!;
    const question = [...conv.messages].slice(0, msgIndex).reverse().find((m) => m.role === "user")?.content ?? "";
    upsertFeedback({
      conversationId: convId, messageIndex: msgIndex,
      questionSnippet: question.slice(0, 200), answerSnippet: answerSnippet.slice(0, 200),
      rating: conv.ratings[msgIndex] ?? null, feedbackText: text,
    });
    setFeedbackTracker((prev) => ({ ...prev, [`${convId}_${msgIndex}`]: !!text }));
  }

  function exportToPdf() {
    const conv = activeConv;
    if (!conv.messages.length) return;
    const dateStr = new Date().toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric" });
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${conv.title} — HDB Super Librarian</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; max-width: 780px; margin: 40px auto; color: #222; font-size: 14px; line-height: 1.6; }
    .hdb-header { display: flex; align-items: center; gap: 12px; border-bottom: 3px solid #db0000; padding-bottom: 14px; margin-bottom: 6px; }
    .hdb-header .brand { font-size: 18px; font-weight: 700; color: #db0000; }
    .hdb-header .sub { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 0.06em; }
    .meta { font-size: 12px; color: #777; margin: 8px 0 28px; }
    .meta strong { color: #333; }
    .msg { margin-bottom: 20px; }
    .msg-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 5px; color: #999; }
    .msg.user .msg-label { text-align: right; color: #db0000; }
    .bubble { display: inline-block; padding: 10px 15px; border-radius: 12px; max-width: 82%; white-space: pre-wrap; word-break: break-word; }
    .msg.user { text-align: right; }
    .msg.user .bubble { background: #db0000; color: white; text-align: left; }
    .msg.assistant .bubble { background: #f6f6f6; border: 1px solid #e4e4e4; color: #222; text-align: left; }
    .footer { margin-top: 36px; border-top: 1px solid #eee; padding-top: 12px; font-size: 11px; color: #aaa; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <div class="hdb-header">
    <div>
      <div class="brand">Super Librarian</div>
      <div class="sub">HDB InfoWEB · Housing &amp; Development Board</div>
    </div>
  </div>
  <div class="meta">
    <strong>Conversation:</strong> ${conv.title}<br>
    <strong>Exported by:</strong> ${username} &nbsp;·&nbsp; ${dateStr}
  </div>
  ${conv.messages.map((m) => `
  <div class="msg ${m.role}">
    <div class="msg-label">${m.role === "user" ? username : "Super Librarian"}</div>
    <div class="bubble">${m.content.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
  </div>`).join("")}
  <div class="footer">⚠️ Super Librarian can make mistakes. Verify important information at hdb.gov.sg</div>
</body>
</html>`;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 400);
  }

  async function handleCopy(content: string, index: number) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch { /* ignore */ }
  }

  const suggestedQuestions = [
    "What are the eligibility conditions for BTO flats?",
    "How do I apply for CPF housing grants?",
    "What is the Ethnic Integration Policy?",
    "How long is the Minimum Occupation Period?",
  ];

  /* ── Collapse/expand icon SVG ── */
  const CollapseIcon = () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <line x1="9" y1="3" x2="9" y2="21"/>
      <polyline points="13 8 17 12 13 16"/>
    </svg>
  );
  const ExpandIcon = () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <line x1="9" y1="3" x2="9" y2="21"/>
      <polyline points="14 8 10 12 14 16"/>
    </svg>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>

      {/* ════════════════════════════════════════════════
          UNIFIED HDB HEADER — spans full width
          Left: toggle + logo | Center: chat title | Right: user + sign out
          ════════════════════════════════════════════════ */}
      <header style={{ backgroundColor: "#db0000", flexShrink: 0, display: "flex", alignItems: "center", height: "52px", padding: "0 16px 0 12px", gap: "0" }}>

        {/* Sidebar toggle — always leftmost, fixed position */}
        <button
          onClick={() => setSidebarOpen((o) => !o)}
          title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          style={{ background: "rgba(255,255,255,0.12)", border: "none", borderRadius: "6px", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "white", flexShrink: 0, transition: "background 0.15s", marginRight: "10px" }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.22)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.12)")}
        >
          {sidebarOpen ? <CollapseIcon /> : <ExpandIcon />}
        </button>

        {/* HDB logo pill — always same size, never shifts */}
        <div style={{ background: "white", borderRadius: "4px", padding: "4px 10px", display: "flex", alignItems: "center", flexShrink: 0 }}>
          <Image src="/hdb-logo.png" alt="Housing & Development Board" width={110} height={26} style={{ objectFit: "contain", display: "block" }} priority />
        </div>

        {/* Vertical divider + App branding — always visible */}
        <div style={{ borderLeft: "1px solid rgba(255,255,255,0.35)", paddingLeft: "12px", marginLeft: "12px", flexShrink: 0 }}>
          <div style={{ color: "white", fontSize: "13px", fontWeight: 700, lineHeight: 1.25, whiteSpace: "nowrap" }}>Super Librarian</div>
          <div style={{ color: "rgba(255,255,255,0.7)", fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.07em", whiteSpace: "nowrap" }}>HDB InfoWEB</div>
        </div>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Right — PDF export + compact user chip */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>

          {/* Export to PDF — only active when conversation has messages */}
          <button
            onClick={exportToPdf}
            disabled={activeConv.messages.length === 0}
            title={activeConv.messages.length === 0 ? "Start a conversation to export" : "Export conversation as PDF"}
            style={{ display: "flex", alignItems: "center", gap: "6px", background: activeConv.messages.length > 0 ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.3)", color: activeConv.messages.length > 0 ? "white" : "rgba(255,255,255,0.35)", borderRadius: "6px", padding: "5px 11px", fontSize: "12px", fontWeight: 600, cursor: activeConv.messages.length > 0 ? "pointer" : "not-allowed", fontFamily: "inherit", transition: "background 0.15s", whiteSpace: "nowrap", letterSpacing: "0.01em" }}
            onMouseEnter={(e) => { if (activeConv.messages.length > 0) e.currentTarget.style.background = "rgba(255,255,255,0.22)"; }}
            onMouseLeave={(e) => { if (activeConv.messages.length > 0) e.currentTarget.style.background = "rgba(255,255,255,0.12)"; }}
          >
            {/* PDF / download icon */}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/>
              <polyline points="9 15 12 18 15 15"/>
            </svg>
            Export PDF
          </button>

        </div>
      </header>

      {/* ════════════════════════════════════════════════
          BODY — sidebar + main
          ════════════════════════════════════════════════ */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* ── LEFT PANEL ── */}
        {sidebarOpen && (
          <div style={{ width: "260px", flexShrink: 0, display: "flex", flexDirection: "column", overflow: "hidden", background: "#f4f4f4", borderRight: "1px solid #e2e2e2" }}>

            {/* New Chat */}
            <div style={{ padding: "8px 10px 4px" }}>
              <button
                onClick={newChat}
                style={{ width: "100%", display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", background: "none", border: "none", borderRadius: "8px", cursor: "pointer", fontFamily: "inherit", fontSize: "14px", color: "#212529", fontWeight: 500, transition: "background 0.12s" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#e6e6e6")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
                </svg>
                New chat
              </button>
            </div>

            {/* Search */}
            <div style={{ padding: "2px 10px 8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "white", border: "1px solid #e0e0e0", borderRadius: "8px", padding: "7px 10px" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search chats"
                  style={{ border: "none", outline: "none", background: "transparent", fontSize: "13px", color: "#212529", width: "100%", fontFamily: "inherit" }}
                />
              </div>
            </div>

            {/* Conversation list */}
            <div style={{ flex: 1, overflowY: "auto", padding: "0 6px" }}>
              {/* Section label */}
              <p style={{ fontSize: "10px", fontWeight: 600, color: "#aaa", textTransform: "uppercase", letterSpacing: "0.08em", padding: "4px 6px 6px", margin: 0 }}>Recent Chats</p>
              {filteredConversations.length === 0 && (
                <p style={{ fontSize: "12px", color: "#aaa", textAlign: "center", marginTop: "12px" }}>No chats found</p>
              )}
              {filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => { setActiveId(conv.id); setEditingIndex(null); }}
                  style={{ width: "100%", textAlign: "left", padding: "10px 10px", minHeight: "44px", borderRadius: "8px", background: conv.id === activeId ? "white" : "transparent", border: "none", color: conv.id === activeId ? "#db0000" : "#212529", fontFamily: "inherit", fontSize: "13.5px", cursor: "pointer", marginBottom: "1px", fontWeight: conv.id === activeId ? 600 : 400, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", transition: "background 0.1s", boxShadow: conv.id === activeId ? "0 1px 3px rgba(0,0,0,0.07)" : "none", display: "flex", alignItems: "center" }}
                  onMouseEnter={(e) => { if (conv.id !== activeId) e.currentTarget.style.background = "#ebebeb"; }}
                  onMouseLeave={(e) => { if (conv.id !== activeId) e.currentTarget.style.background = "transparent"; }}
                >
                  {conv.title}
                </button>
              ))}
            </div>

            {/* User footer — avatar + username + logout icon */}
            <div style={{ borderTop: "1px solid #e2e2e2", padding: "8px 10px", display: "flex", alignItems: "center", gap: "8px", flexShrink: 0, background: "#ececec" }}>
              {/* Avatar */}
              <div style={{ width: "30px", height: "30px", background: "#db0000", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: "12px", fontWeight: 700, flexShrink: 0 }}>
                {username.charAt(0).toUpperCase()}
              </div>
              {/* Username */}
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "13px", color: "#212529", fontWeight: 500 }}>
                {username}
              </span>
              {/* Logout icon button */}
              <button
                onClick={handleSignOut}
                title="Log out"
                style={{ background: "none", border: "none", borderRadius: "6px", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#888", flexShrink: 0, transition: "background 0.12s, color 0.12s" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "#db0000"; e.currentTarget.style.color = "white"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "#888"; }}
              >
                {/* Log-out arrow icon */}
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* ── MAIN ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "white" }}>

          {/* Conversation title strip — below the header, above messages */}
          {activeConv.messages.length > 0 && (
            <div style={{ flexShrink: 0, borderBottom: "1px solid #f0f0f0", padding: "0 24px", height: "38px", display: "flex", alignItems: "center", gap: "8px", background: "white" }}>
              {/* Red left accent */}
              <span style={{ width: "3px", height: "16px", background: "#db0000", borderRadius: "2px", flexShrink: 0, opacity: 0.7 }} />
              <span style={{ fontSize: "13px", color: "#495057", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {activeConv.title}
              </span>
            </div>
          )}

          {/* Messages */}
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
            {activeConv.messages.length === 0 ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "32px 24px" }}>
              <div style={{ maxWidth: "860px", width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: "24px", textAlign: "center" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                  <Image src="/site-logo-only-small.png" alt="Super Librarian" width={60} height={60} style={{ borderRadius: "12px" }} />
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#db0000", letterSpacing: "0.07em", textTransform: "uppercase" }}>Super Librarian</span>
                </div>
                <div>
                  <h2 style={{ fontSize: "22px", fontWeight: 700, color: "#212529", marginBottom: "8px" }}>How can I help you today?</h2>
                  <p style={{ fontSize: "15px", color: "#6c757d", maxWidth: "380px", lineHeight: 1.65 }}>Ask me anything about HDB flats, eligibility, grants, or housing policies.</p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", width: "100%" }}>
                  {suggestedQuestions.map((q) => (
                    <button
                      key={q}
                      onClick={() => inputBoxRef.current?.setValue(q)}
                      style={{ background: "white", border: "1px solid #e8e8e8", borderRadius: "28px", padding: "14px 18px", minHeight: "44px", fontSize: "13px", color: "#212529", cursor: "pointer", textAlign: "left", fontFamily: "inherit", lineHeight: 1.45, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", transition: "box-shadow 0.15s, border-color 0.15s" }}
                      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 2px 8px rgba(219,0,0,0.10)"; e.currentTarget.style.borderColor = "#db0000"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.borderColor = "#e8e8e8"; }}
                    >
                      <span>{q}</span>
                      <svg style={{ flexShrink: 0, color: "#db0000", opacity: 0.5 }} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                    </button>
                  ))}
                </div>
              </div>
              </div>
            ) : (
              <div style={{ padding: "0 24px" }}>
              <div style={{ maxWidth: "900px", margin: "0 auto", paddingTop: "32px" }}>
                <ChatErrorBoundary>
                {(() => {
                  return activeConv.messages.map((msg, i) => {
                  const isEmptyPlaceholder = streaming && msg.role === "assistant" && msg.content === "" && i === activeConv.messages.length - 1;
                  if (isEmptyPlaceholder) return null;

                  const isLastMsg = i === activeConv.messages.length - 1;
                  const isLastAssistant = msg.role === "assistant" && isLastMsg && !streaming;
                  const isEditing = editingIndex === i;
                  const feedbackKey = `${activeConv.id}_${i}`;
                  const hasFeedback = !!feedbackTracker[feedbackKey] || !!(getFeedback(activeConv.id, i)?.feedbackText);
                  const showAvatar = msg.role === "assistant";

                  return (
                    <div key={i}>
                      {isEditing ? (
                        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "4px" }}>
                          <div style={{ width: "70%", display: "flex", flexDirection: "column", gap: "6px" }}>
                            <textarea
                              ref={editRef}
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submitEdit(activeConv.id, editText, i); } if (e.key === "Escape") setEditingIndex(null); }}
                              rows={3}
                              style={{ width: "100%", padding: "10px 14px", border: "1px solid #db0000", borderRadius: "12px", fontSize: "14px", fontFamily: "inherit", resize: "none", outline: "none", color: "#212529", lineHeight: 1.5 }}
                            />
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                              <button onClick={() => setEditingIndex(null)} style={{ padding: "5px 12px", border: "1px solid #ddd", borderRadius: "5px", background: "white", color: "#555", fontSize: "12px", fontFamily: "inherit", cursor: "pointer" }}>Cancel</button>
                              <button onClick={() => submitEdit(activeConv.id, editText, i)} style={{ padding: "5px 12px", border: "none", borderRadius: "5px", background: "#db0000", color: "white", fontSize: "12px", fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}>Send</button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <MessageBubble message={msg} showAvatar={showAvatar} />
                      )}

                      {!isEditing && (
                        <MessageActions
                          role={msg.role}
                          isLastAssistant={isLastAssistant}
                          rating={activeConv.ratings[i] ?? null}
                          hasFeedback={hasFeedback}
                          copied={copiedIndex === i}
                          onThumbUp={() => handleRating(activeConv.id, i, "up")}
                          onThumbDown={() => handleRating(activeConv.id, i, "down")}
                          onFeedback={() => setFeedbackTarget({ convId: activeConv.id, msgIndex: i, answerSnippet: msg.content })}
                          onRegenerate={() => handleRegenerate(activeConv.id)}
                          onEdit={() => { setEditingIndex(i); setEditText(msg.content); }}
                          onCopy={() => handleCopy(msg.content, i)}
                        />
                      )}

                      {isLastAssistant && activeConv.followUps.length > 0 && (
                        <FollowUpQuestions questions={activeConv.followUps} onSelect={(q) => sendMessage(q)} />
                      )}
                    </div>
                  );
                  });
                })()}
                </ChatErrorBoundary>

                {streaming && activeConv.messages[activeConv.messages.length - 1]?.content === "" && (
                  <TypingIndicator />
                )}
                <div ref={bottomRef} style={{ height: "32px" }} />
              </div>
              </div>
            )}
          </div>

          {/* ── Isolated input box — typing never re-renders messages above ── */}
          <ChatInputBox ref={inputBoxRef} onSend={sendMessage} streaming={streaming} />
        </div>
      </div>

      {feedbackTarget && (
        <FeedbackModal
          answerSnippet={feedbackTarget.answerSnippet}
          existingText={getFeedback(feedbackTarget.convId, feedbackTarget.msgIndex)?.feedbackText}
          onSubmit={handleFeedbackSubmit}
          onClose={() => setFeedbackTarget(null)}
        />
      )}
    </div>
  );
}
