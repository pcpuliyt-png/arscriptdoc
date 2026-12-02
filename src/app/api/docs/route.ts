import { NextResponse } from "next/server";
import { listDocs } from "@/lib/github";
import { currentUser } from "@/lib/session";
export async function GET() { if (!await currentUser()) return NextResponse.json({ error: "Sign in to view documentation" }, { status: 401 }); try { return NextResponse.json({ docs: await listDocs() }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load docs" }, { status: 500 }); } }

