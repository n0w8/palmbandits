// Forum-Tags abgleichen, ohne Tags zu loeschen (Discord loescht jeden Tag, der beim PATCH fehlt,
// und nimmt ihn damit auch allen Beitraegen weg). Vorhandene Tags behalten ihre ID und werden
// nur umbenannt (renames: alter Name -> neuer Name). Fehlende Tags aus dem Bauplan kommen dazu.
// Reihenfolge: wie im Bauplan, unbekannte Tags hinten.
export const MAX_TAGS = 20;

export function mergeForumTags(existing = [], wanted = [], renames = {}) {
  const names = new Set(existing.map((t) => t.name));
  const out = existing.map((t) => {
    const next = renames[t.name];
    // nicht umbenennen, wenn es den neuen Namen schon gibt (sonst zwei gleiche Tags)
    return next && !names.has(next) ? { ...t, name: next } : { ...t };
  });
  for (const name of wanted) {
    if (out.length >= MAX_TAGS) break;
    if (!out.some((t) => t.name === name)) out.push({ name, moderated: false });
  }
  const pos = (n) => { const i = wanted.indexOf(n); return i < 0 ? wanted.length : i; };
  return out.map((t, i) => [t, i]).sort((a, b) => pos(a[0].name) - pos(b[0].name) || a[1] - b[1]).map(([t]) => t);
}

// Fuer den Probelauf: was wuerde sich aendern?
export function describeTagChanges(existing = [], merged = []) {
  const renamed = [];
  const added = [];
  for (const t of merged) {
    const old = t.id ? existing.find((e) => e.id === t.id) : null;
    if (old && old.name !== t.name) renamed.push(`${old.name} -> ${t.name}`);
    if (!t.id) added.push(t.name);
  }
  return { renamed, added };
}
