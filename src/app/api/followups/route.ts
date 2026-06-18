import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token || !(await verifyToken(token))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { messages } = await req.json();

  const baseUrl = process.env.API_BASE_URL;
  const apiKey = process.env.API_KEY;
  const model = process.env.API_MODEL ?? "gpt-3.5-turbo";

  if (!baseUrl) {
    return NextResponse.json({ questions: [] }, { status: 200 });
  }

  // Find the anchor content: prefer the last assistant answer, fall back to last user question
  const lastAssistant = [...messages].reverse().find((m: { role: string }) => m.role === "assistant");
  const lastUser = [...messages].reverse().find((m: { role: string }) => m.role === "user");
  const anchor = lastAssistant ?? lastUser;
  const anchorLabel = lastAssistant ? "answer" : "question";
  const anchorContent = (anchor?.content as string ?? "").slice(0, 800);

  const systemPrompt = `You generate follow-up questions for an HDB Singapore housing assistant chatbot.
Given the ${anchorLabel} below, produce exactly 3 short, specific follow-up questions a user would naturally ask next.
The questions must be directly grounded in the content of the ${anchorLabel} — do not ask generic questions.
Return ONLY a valid JSON array of 3 strings, no explanation, no markdown.
Example: ["Question 1?","Question 2?","Question 3?"]

${anchorLabel.charAt(0).toUpperCase() + anchorLabel.slice(1)}:
${anchorContent}`;

  const payload = {
    model,
    messages: [{ role: "user", content: systemPrompt }],
    max_tokens: 200,
    temperature: 0.5,
    stream: false,
  };

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return NextResponse.json({ questions: [] });
    }

    const data = await res.json();
    const text: string = data.choices?.[0]?.message?.content ?? "[]";

    // Extract JSON array from the response (tolerant of extra text)
    const match = text.match(/\[[\s\S]*\]/);
    const questions: string[] = match ? JSON.parse(match[0]) : [];

    return NextResponse.json({ questions: questions.slice(0, 3) });
  } catch {
    return NextResponse.json({ questions: [] });
  }
}
