import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isChatMessage(value: unknown): value is ChatMessage {
  return (
    isRecord(value) &&
    (value.role === "user" || value.role === "assistant") &&
    typeof value.content === "string" &&
    value.content.trim().length > 0 &&
    value.content.length <= 1200
  );
}

export async function POST(request: NextRequest) {
  const requestOrigin = request.headers.get("origin");
  if (requestOrigin && requestOrigin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 20_000) {
    return NextResponse.json(
      { error: "This conversation is too long. Please start a new message." },
      { status: 413 },
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { error: "The message could not be read. Please try again." },
      { status: 400 },
    );
  }

  if (new TextEncoder().encode(rawBody).byteLength > 20_000) {
    return NextResponse.json(
      { error: "This conversation is too long. Please start a new message." },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody) as unknown;
  } catch {
    return NextResponse.json(
      { error: "Send a valid chat message and try again." },
      { status: 400 },
    );
  }

  if (
    !isRecord(body) ||
    !Array.isArray(body.messages) ||
    body.messages.length === 0 ||
    body.messages.length > 12 ||
    !body.messages.every(isChatMessage)
  ) {
    return NextResponse.json(
      { error: "Your message could not be read. Please shorten it and try again." },
      { status: 400 },
    );
  }

  const messages = body.messages.filter(isChatMessage);
  if (messages.length !== body.messages.length) {
    return NextResponse.json(
      { error: "Your message could not be read. Please shorten it and try again." },
      { status: 400 },
    );
  }

  const latestMessage = messages[messages.length - 1];
  const totalCharacters = messages.reduce(
    (total, message) => total + message.content.length,
    0,
  );

  if (
    latestMessage.role !== "user" ||
    totalCharacters > 6000
  ) {
    return NextResponse.json(
      { error: "Please send a shorter message and try again." },
      { status: 400 },
    );
  }

  const apiBase = (process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL || "http://localhost:3000/api/v1").replace(/\/$/, "");
  const workspacePublicId = process.env.SUPPORT_WORKSPACE_PUBLIC_ID?.trim() || "cmxkejbd6000208iaj9ef2wfi";
  const conversationId = (await cookies()).get("roar_support_conversation")?.value;
  let response: Response;
  try {
    response = await fetch(`${apiBase}/support/public/${encodeURIComponent(workspacePublicId)}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: request.nextUrl.origin },
      body: JSON.stringify({ content: latestMessage.content, ...(conversationId ? { conversationId } : {}) }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "The assistant could not reach its response service. Please try again or send an enquiry to our team.",
      },
      { status: 502 },
    );
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    return NextResponse.json(
      {
        error:
          "The assistant returned an unreadable response. Please try again or send an enquiry to our team.",
      },
      { status: 502 },
    );
  }

  if (!response.ok) {
    const message = isRecord(result) && typeof result.message === "string" ? result.message : "The assistant is temporarily unavailable. Please try again or send an enquiry to our team.";
    return NextResponse.json({ error: message }, { status: response.status });
  }
  if (!isRecord(result) || typeof result.reply !== "string" || typeof result.conversationId !== "string") return NextResponse.json({ error: "The assistant returned an invalid response. Please try again." }, { status: 502 });
  const reply = NextResponse.json({ reply: result.reply });
  reply.cookies.set("roar_support_conversation", result.conversationId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/chat", maxAge: 30 * 24 * 60 * 60 });
  return reply;
}
