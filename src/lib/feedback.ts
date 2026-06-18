const STORAGE_KEY = "super_librarian_feedback";

export interface FeedbackRecord {
  id: string;
  conversationId: string;
  messageIndex: number;
  questionSnippet: string;
  answerSnippet: string;
  rating: "up" | "down" | null;
  feedbackText: string;
  savedAt: string;
}

function load(): FeedbackRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persist(records: FeedbackRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function upsertFeedback(
  partial: Omit<FeedbackRecord, "id" | "savedAt"> & { id?: string }
): FeedbackRecord {
  const records = load();
  const idx = records.findIndex(
    (r) => r.conversationId === partial.conversationId && r.messageIndex === partial.messageIndex
  );
  const entry: FeedbackRecord = {
    ...partial,
    id: partial.id ?? crypto.randomUUID(),
    savedAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    records[idx] = { ...records[idx], ...entry };
  } else {
    records.push(entry);
  }
  persist(records);
  return entry;
}

export function getFeedback(conversationId: string, messageIndex: number): FeedbackRecord | null {
  return (
    load().find((r) => r.conversationId === conversationId && r.messageIndex === messageIndex) ?? null
  );
}

export function getAllFeedback(): FeedbackRecord[] {
  return load();
}
