"use client";

interface MessageActionsProps {
  role: "user" | "assistant";
  isLastAssistant: boolean;
  rating: "up" | "down" | null;
  hasFeedback: boolean;
  copied: boolean;
  onThumbUp: () => void;
  onThumbDown: () => void;
  onFeedback: () => void;
  onRegenerate: () => void;
  onEdit: () => void;
  onCopy: () => void;
}

function Btn({
  title,
  active,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      style={{
        background: active ? "#fff0f0" : "white",
        border: `1px solid ${active ? "#db0000" : "#e0e0e0"}`,
        borderRadius: "4px",
        padding: "4px 7px",
        cursor: "pointer",
        color: active ? "#db0000" : "#777",
        display: "flex",
        alignItems: "center",
        gap: "3px",
        lineHeight: 1,
        transition: "all 0.12s",
        fontSize: "11px",
      }}
      onMouseEnter={(e) => {
        if (!active) {
          e.currentTarget.style.color = "#db0000";
          e.currentTarget.style.borderColor = "#db0000";
          e.currentTarget.style.background = "#fff5f5";
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          e.currentTarget.style.color = "#777";
          e.currentTarget.style.borderColor = "#e0e0e0";
          e.currentTarget.style.background = "white";
        }
      }}
    >
      {children}
    </button>
  );
}

/* ── SVG icons ─────────────────────────────────────────── */
const S = 14; // icon size

const ThumbUpIcon = ({ filled }: { filled?: boolean }) => (
  <svg width={S} height={S} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z" />
    <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
  </svg>
);

const ThumbDownIcon = ({ filled }: { filled?: boolean }) => (
  <svg width={S} height={S} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z" />
    <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" />
  </svg>
);

const FeedbackIcon = ({ active }: { active?: boolean }) => (
  <svg width={S} height={S} viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const RegenerateIcon = () => (
  <svg width={S} height={S} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1 4 1 10 7 10" />
    <path d="M3.51 15a9 9 0 1 0 .49-4.5" />
  </svg>
);

const EditIcon = () => (
  <svg width={S} height={S} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const CopyIcon = () => (
  <svg width={S} height={S} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const CheckIcon = () => (
  <svg width={S} height={S} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/* ─────────────────────────────────────────────────────── */
export default function MessageActions({
  role,
  isLastAssistant,
  rating,
  hasFeedback,
  copied,
  onThumbUp,
  onThumbDown,
  onFeedback,
  onRegenerate,
  onEdit,
  onCopy,
}: MessageActionsProps) {
  const isAssistant = role === "assistant";

  return (
    <div
      style={{
        display: "flex",
        gap: "4px",
        alignItems: "center",
        marginBottom: "4px",
        marginTop: "2px",
        paddingLeft: isAssistant ? "44px" : 0,
        justifyContent: isAssistant ? "flex-start" : "flex-end",
        flexWrap: "wrap",
      }}
    >
      {isAssistant ? (
        <>
          <Btn title="Helpful" active={rating === "up"} onClick={onThumbUp}>
            <ThumbUpIcon filled={rating === "up"} />
          </Btn>
          <Btn title="Not helpful" active={rating === "down"} onClick={onThumbDown}>
            <ThumbDownIcon filled={rating === "down"} />
          </Btn>
          <Btn title="Give feedback" active={hasFeedback} onClick={onFeedback}>
            <FeedbackIcon active={hasFeedback} />
            {hasFeedback && <span style={{ fontSize: "10px" }}>Feedback given</span>}
          </Btn>
          {isLastAssistant && (
            <Btn title="Regenerate response" active={false} onClick={onRegenerate}>
              <RegenerateIcon />
            </Btn>
          )}
          <Btn title={copied ? "Copied!" : "Copy response"} active={copied} onClick={onCopy}>
            {copied ? <CheckIcon /> : <CopyIcon />}
          </Btn>
        </>
      ) : (
        <>
          <Btn title="Edit message" active={false} onClick={onEdit}>
            <EditIcon />
          </Btn>
          <Btn title={copied ? "Copied!" : "Copy message"} active={copied} onClick={onCopy}>
            {copied ? <CheckIcon /> : <CopyIcon />}
          </Btn>
        </>
      )}
    </div>
  );
}
