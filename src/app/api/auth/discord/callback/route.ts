import { NextRequest, NextResponse } from "next/server";
import { canManageDocs, roleForDiscordId, sealSession, sessionCookie, sessionTtlSeconds } from "@/lib/session";

const AUTH_COOKIE = "ar_docs_oauth";

function failed(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/?login=failed", request.url));
  response.cookies.delete(AUTH_COOKIE);
  return response;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const issuer = request.nextUrl.searchParams.get("iss");
  const saved = request.cookies.get(AUTH_COOKIE)?.value;
  if (!code || !state || !saved) return failed(request);

  let transaction: { state: string; verifier: string };
  try { transaction = JSON.parse(saved); } catch { return failed(request); }
  if (state !== transaction.state || !transaction.verifier || (issuer && issuer !== "https://discord.com")) return failed(request);

  const appUrl = process.env.APP_URL;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!appUrl || !clientId || !clientSecret) return failed(request);
  const redirectUri = new URL("/api/auth/discord/callback", appUrl).toString();
  const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      code_verifier: transaction.verifier,
    }),
    cache: "no-store",
  });
  if (!tokenResponse.ok) return failed(request);

  const token = await tokenResponse.json();
  if (typeof token.access_token !== "string") return failed(request);
  const profileResponse = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  if (!profileResponse.ok) return failed(request);
  const profile = await profileResponse.json();
  if (typeof profile.id !== "string" || typeof profile.username !== "string") return failed(request);

  const role = roleForDiscordId(profile.id);
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set(sessionCookie, sealSession({
    id: profile.id,
    username: profile.global_name || profile.username,
    avatar: profile.avatar ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png` : null,
    role,
  }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionTtlSeconds,
  });
  response.cookies.delete(AUTH_COOKIE);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

