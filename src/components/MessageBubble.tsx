"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

const MermaidChart = dynamic(() => import("./MermaidChart"), { ssr: false });
const HtmlPreview = dynamic(() => import("./HtmlPreview"), { ssr: false });

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp?: Date;
}

interface MessageBubbleProps {
  message: Message;
  showAvatar?: boolean;
}

// react-markdown v10: `code` receives className but NOT an `inline` boolean.
// Block fenced code always has className="language-xxx"; inline code has no className.
function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const language = /language-(\w+)/.exec(className ?? "")?.[1];

  // ── Mermaid diagram ──────────────────────────────
  if (language === "mermaid") {
    return <MermaidChart chart={String(children).trim()} />;
  }

  // ── HTML preview ─────────────────────────────────
  if (language === "html") {
    return <HtmlPreview html={String(children).trim()} />;
  }

  // ── Fenced code block with language label ────────
  if (language) {
    return (
      <div style={{ margin: "8px 0" }}>
        <div style={{ background: "#2d2d2d", borderRadius: "8px 8px 0 0", padding: "5px 14px" }}>
          <span style={{ fontSize: "11px", color: "#888", fontFamily: "monospace" }}>{language}</span>
        </div>
        <pre style={{ background: "#1e1e1e", borderRadius: "0 0 8px 8px", padding: "14px 16px", overflowX: "auto", margin: 0 }}>
          <code style={{ fontSize: "13px", fontFamily: "monospace", color: "#d4d4d4" }}>{children}</code>
        </pre>
      </div>
    );
  }

  // ── Fenced code block without language (``` ... ```) ──
  if (className === undefined && String(children).includes("\n")) {
    return (
      <pre style={{ background: "#1e1e1e", borderRadius: "8px", padding: "14px 16px", overflowX: "auto", margin: "8px 0" }}>
        <code style={{ fontSize: "13px", fontFamily: "monospace", color: "#d4d4d4" }}>{children}</code>
      </pre>
    );
  }

  // ── Inline code ──────────────────────────────────
  return (
    <code style={{ background: "#f1f3f5", padding: "2px 6px", borderRadius: "4px", fontSize: "13px", fontFamily: "monospace", color: "#0a676d" }}>
      {children}
    </code>
  );
}

const mdComponents = {
  p: ({ children }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p style={{ margin: "0 0 10px", lineHeight: 1.65 }}>{children}</p>
  ),
  ul: ({ children }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul style={{ margin: "4px 0 10px", paddingLeft: "22px", lineHeight: 1.65 }}>{children}</ul>
  ),
  ol: ({ children }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol style={{ margin: "4px 0 10px", paddingLeft: "22px", lineHeight: 1.65 }}>{children}</ol>
  ),
  li: ({ children }: React.HTMLAttributes<HTMLLIElement>) => (
    <li style={{ marginBottom: "5px" }}>{children}</li>
  ),
  strong: ({ children }: React.HTMLAttributes<HTMLElement>) => (
    <strong style={{ fontWeight: 700, color: "#212529" }}>{children}</strong>
  ),
  em: ({ children }: React.HTMLAttributes<HTMLElement>) => (
    <em style={{ fontStyle: "italic" }}>{children}</em>
  ),
  h1: ({ children }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1 style={{ fontSize: "20px", fontWeight: 700, margin: "4px 0 10px", color: "#212529", lineHeight: 1.3 }}>{children}</h1>
  ),
  h2: ({ children }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2 style={{ fontSize: "17px", fontWeight: 700, margin: "14px 0 6px", color: "#212529", lineHeight: 1.3 }}>{children}</h2>
  ),
  h3: ({ children }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3 style={{ fontSize: "15px", fontWeight: 600, margin: "10px 0 4px", color: "#212529", lineHeight: 1.3 }}>{children}</h3>
  ),
  code: CodeBlock,
  blockquote: ({ children }: React.HTMLAttributes<HTMLElement>) => (
    <blockquote style={{ borderLeft: "3px solid #db0000", margin: "8px 0", paddingLeft: "14px", color: "#6c757d", fontStyle: "italic" }}>
      {children}
    </blockquote>
  ),
  a: ({ href, children }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: "#0a676d", textDecoration: "underline", fontWeight: 500 }}>
      {children}
    </a>
  ),
  hr: () => <hr style={{ border: "none", borderTop: "1px solid #e8e8e8", margin: "12px 0" }} />,
  table: ({ children }: React.HTMLAttributes<HTMLTableElement>) => (
    <div style={{ overflowX: "auto", margin: "8px 0" }}>
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "14px" }}>{children}</table>
    </div>
  ),
  th: ({ children }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <th style={{ border: "1px solid #dee2e6", padding: "8px 12px", background: "#f8f9fa", fontWeight: 600, textAlign: "left", color: "#212529" }}>{children}</th>
  ),
  td: ({ children }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <td style={{ border: "1px solid #dee2e6", padding: "8px 12px", color: "#212529" }}>{children}</td>
  ),
};

export default function MessageBubble({ message, showAvatar = true }: MessageBubbleProps) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="message-enter" style={{ display: "flex", justifyContent: "flex-end", marginBottom: "24px" }}>
        <div style={{ background: "#db0000", color: "white", borderRadius: "28px", padding: "10px 16px", maxWidth: "70%", fontSize: "15px", lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="message-enter" style={{ display: "flex", gap: "12px", alignItems: "flex-start", marginBottom: "28px" }}>
      <div style={{ width: "30px", height: "30px", flexShrink: 0, marginTop: "2px", visibility: showAvatar ? "visible" : "hidden" }}>
        {showAvatar && (
          <Image src="/site-logo-only-small.png" alt="Super Librarian" width={30} height={30} style={{ display: "block", borderRadius: "4px" }} />
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0, fontSize: "15px", lineHeight: 1.65, color: "#212529" }}>
        {message.content ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={mdComponents as never}>
            {message.content}
          </ReactMarkdown>
        ) : (
          <span style={{ color: "#aaa", fontStyle: "italic" }}>…</span>
        )}
      </div>
    </div>
  );
}
