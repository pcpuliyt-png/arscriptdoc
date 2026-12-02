import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
export async function GET() { const user = await currentUser(); return NextResponse.json({ user: user ? { id: user.id, username: user.username, avatar: user.avatar, role: user.role } : null }, { headers: { "Cache-Control": "no-store" } }); }

