import { NextResponse } from "next/server";
import { sessionCookie } from "@/lib/session";
export async function POST(request: Request) { const response = NextResponse.redirect(new URL("/", request.url), 303); response.cookies.delete(sessionCookie); return response; }

