import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const challenge = searchParams.get("hub.challenge");
  if (challenge) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }
  return NextResponse.json({ ok: true, inboundWebhookDisabled: true });
}

export async function POST(request: NextRequest) {
  try {
    await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  // Inbound automation is intentionally disabled. The booking application is
  // independent of webhook processing; use Meta's built-in automation or send
  // explicit outbound notifications instead.
  return NextResponse.json({
    ok: true,
    inboundAutoReplyDisabled: true,
  });
}
