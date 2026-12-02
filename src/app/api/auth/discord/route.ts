import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

const AUTH_COOKIE = "ar_docs_oauth";

export async function GET() {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  const appUrl = process.env.APP_URL;
  const sessionSecret = process.env.SESSION_SECRET;
  if (!clientId || !clientSecret || !appUrl || !sessionSecret || sessionSecret.length < 32) {
    return NextResponse.redirect(new URL("/?login=not-configured", appUrl || "http://localhost:3000"));
  }

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const callback = new URL("/api/auth/discord/callback", appUrl).toString();
  const url = new URL("https://discord.com/oauth2/authorize");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callback,
    response_type: "code",
    scope: "identify",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  const response = NextResponse.redirect(url);
  response.cookies.set(AUTH_COOKIE, JSON.stringify({ state, verifier }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return response;
}

