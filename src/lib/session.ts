import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type UserRole = "master" | "admin" | "management" | "user";
export type UserSession = {
  id: string;
  username: string;
  avatar: string | null;
  role: UserRole;
  exp: number;
};

const COOKIE = "ar_docs_session";
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters");
  }
  return value;
}

function parseIds(value: string | undefined) {
  return new Set((value || "").split(",").map((id) => id.trim()).filter(Boolean));
}

export function roleForDiscordId(id: string): UserRole {
  if (process.env.DISCORD_MASTER_ID?.trim() === id) return "master";
  if (parseIds(process.env.DISCORD_ADMIN_IDS).has(id) || parseIds(process.env.DISCORD_DEVELOPER_IDS).has(id)) return "admin";
  if (parseIds(process.env.DISCORD_MANAGEMENT_IDS).has(id)) return "management";
  return "user";
}

export function canManageDocs(role: UserRole) {
  return role === "master" || role === "admin" || role === "management";
}

export function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function sealSession(user: Omit<UserSession, "exp">) {
  const body = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + SESSION_TTL_SECONDS * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readSession(raw?: string): UserSession | null {
  try {
    const value = raw?.split(".");
    if (!value || value.length !== 2) return null;
    const expected = Buffer.from(sign(value[0]));
    const received = Buffer.from(value[1]);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
    const user = JSON.parse(Buffer.from(value[0], "base64url").toString()) as UserSession;
    if (!user.exp || user.exp <= Date.now() || !["master", "admin", "management", "user"].includes(user.role)) return null;
    return user;
  } catch {
    return null;
  }
}

export async function currentUser() {
  const jar = await cookies();
  const user = readSession(jar.get(COOKIE)?.value);
  return user ? { ...user, role: roleForDiscordId(user.id) } : null;
}

export const sessionCookie = COOKIE;
export const sessionTtlSeconds = SESSION_TTL_SECONDS;

