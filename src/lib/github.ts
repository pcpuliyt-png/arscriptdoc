const owner = process.env.GITHUB_OWNER;
const repo = process.env.GITHUB_REPO;
const branch = process.env.GITHUB_BRANCH || "main";
const root = "content/docs";
function ready() { if (!owner || !repo) throw new Error("Set GITHUB_OWNER and GITHUB_REPO"); }
async function gh(path: string, init: RequestInit = {}) {
  ready();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/vnd.github+json"); headers.set("X-GitHub-Api-Version", "2022-11-28");
  if (process.env.GITHUB_TOKEN) headers.set("Authorization", `Bearer ${process.env.GITHUB_TOKEN}`);
  const response = await fetch(`https://api.github.com${path}`, { ...init, headers, cache: "no-store" });
  if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
  return response.json();
}
export type DocFile = { path: string; title: string; sha: string };
export async function listDocs(): Promise<DocFile[]> {
  const data = await gh(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  return (data.tree || []).filter((x: any) => x.type === "blob" && x.path.startsWith(`${root}/`) && x.path.endsWith(".md"))
    .map((x: any) => ({ path: x.path.slice(root.length + 1), title: x.path.split("/").pop().replace(/\.md$/, "").replace(/[-_]/g, " "), sha: x.sha }))
    .sort((a: DocFile, b: DocFile) => a.path.localeCompare(b.path));
}
export async function readDoc(path: string) {
  const normalized = safePath(path);
  const data = await gh(`/repos/${owner}/${repo}/contents/${root}/${normalized.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`);
  if (data.type !== "file" || !data.content) throw new Error("Document not found");
  return { sha: data.sha as string, content: Buffer.from(data.content, "base64").toString("utf8") };
}
export function safePath(path: string) {
  const normalized = path.replaceAll("\\", "/").replace(/^\/+/, "");
  if (!normalized || normalized.split("/").some(part => !part || part === "." || part === "..") || !normalized.endsWith(".md")) throw new Error("Use a valid .md document path");
  return normalized;
}
export async function saveDoc(path: string, content: string, sha?: string) {
  const normalized = safePath(path);
  const body: Record<string, string> = { message: `docs: update ${normalized}`, content: Buffer.from(content).toString("base64"), branch };
  if (sha) body.sha = sha;
  return gh(`/repos/${owner}/${repo}/contents/${root}/${normalized.split("/").map(encodeURIComponent).join("/")}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

