interface FollowUpQuestionsProps {
  questions: string[];
  onSelect: (question: string) => void;
}

export default function FollowUpQuestions({ questions, onSelect }: FollowUpQuestionsProps) {
  if (!questions.length) return null;

  return (
    <div
      className="message-enter"
      style={{
        marginLeft: "44px", // align with assistant bubble (icon 36px + gap 8px)
        marginBottom: "2px",
        display: "flex",
        flexDirection: "column",
        gap: "6px",
      }}
    >
      <p style={{ fontSize: "11px", color: "#999", margin: "0 0 4px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        Suggested follow-up questions
      </p>
      {questions.map((q, i) => (
        <button
          key={i}
          onClick={() => onSelect(q)}
          style={{
            background: "white",
            border: "1px solid #e0e0e0",
            borderRadius: "28px",
            padding: "8px 16px",
            fontSize: "13px",
            color: "#333",
            cursor: "pointer",
            textAlign: "left",
            fontFamily: "inherit",
            lineHeight: 1.4,
            transition: "background 0.12s, border-color 0.12s, box-shadow 0.12s",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
          onMouseEnter={(e) => {
            const el = e.currentTarget;
            el.style.background = "#fff5f5";
            el.style.borderColor = "#db0000";
            el.style.boxShadow = "0 2px 6px rgba(219,0,0,0.08)";
          }}
          onMouseLeave={(e) => {
            const el = e.currentTarget;
            el.style.background = "white";
            el.style.borderColor = "#e0e0e0";
            el.style.boxShadow = "none";
          }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#db0000"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0 }}
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
          {q}
        </button>
      ))}
    </div>
  );
}
