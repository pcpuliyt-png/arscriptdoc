import { NextRequest, NextResponse } from "next/server";
import { readDoc, saveDoc } from "@/lib/github";
import { canManageDocs, currentUser } from "@/lib/session";
type Context = { params: Promise<{ path: string[] }> };
export async function GET(_request: NextRequest, context: Context) {
  if (!await currentUser()) return NextResponse.json({ error: "Sign in to view documentation" }, { status: 401 });
  try { const path = (await context.params).path.join("/"); return NextResponse.json({ ...(await readDoc(path)) }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Document not found" }, { status: 404 }); }
}
export async function PUT(request: NextRequest, context: Context) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!canManageDocs(user.role)) return NextResponse.json({ error: "Management access required" }, { status: 403 });
  try {
    const path = (await context.params).path.join("/");
    const body = await request.json();
    if (typeof body.content !== "string") return NextResponse.json({ error: "Document content is required" }, { status: 400 });
    const result = await saveDoc(path, body.content, typeof body.sha === "string" ? body.sha : undefined);
    return NextResponse.json({ ok: true, sha: result.content?.sha });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save document" }, { status: 400 }); }
}

