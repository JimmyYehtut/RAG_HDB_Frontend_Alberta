import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  // Auth check
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token || !(await verifyToken(token))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { messages } = await req.json();

  const baseUrl = process.env.API_BASE_URL;
  const apiKey = process.env.API_KEY;
  const model = process.env.API_MODEL ?? "gpt-3.5-turbo";
  const maxTokens = parseInt(process.env.API_MAX_TOKENS ?? "2000", 10);
  const temperature = parseFloat(process.env.API_TEMPERATURE ?? "0.7");
  const systemPrompt = process.env.API_SYSTEM_PROMPT ?? "You are a helpful assistant.";

  if (!baseUrl) {
    return NextResponse.json({ error: "API_BASE_URL not configured" }, { status: 500 });
  }

  const payload = {
    model,
    messages: [
      { role: "system", content: systemPrompt },
      ...messages,
    ],
    max_tokens: maxTokens,
    temperature,
    stream: true,
  };

  const upstream = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text();
    return NextResponse.json({ error: text }, { status: upstream.status });
  }

  // Pipe the SSE stream directly to the client
  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
