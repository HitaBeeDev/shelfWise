import { endpoint } from "@/lib/api/endpoint";

export async function matchAuthors(names: string[]) {
  const matched: { authorId: string; name: string; role: "AUTHOR" }[] = [];
  const missing: string[] = [];
  for (const name of names) {
    const { items } = await endpoint("admin.authors.search", { query: { q: name } });
    const hit = items.find((a) => a.name.toLowerCase() === name.trim().toLowerCase());
    if (hit) matched.push({ authorId: hit.id, name: hit.name, role: "AUTHOR" });
    else missing.push(name);
  }
  return { matched, missing };
}
