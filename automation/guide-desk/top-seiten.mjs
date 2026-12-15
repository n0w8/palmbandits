// Top-Seiten von palmbandits.com der letzten 30 Tage nach automation/data/top-seiten.json schreiben.
//
// Warum: Die Cloud-Routine "palmbandits-cloud-newsdesk" aktualisiert sonntags die Guides mit den meisten
// Besuchern. Die Cloud kommt nicht an den Besucherzaehler (Agentic OS laeuft nur auf Mikes PC). Darum
// schreibt die lokale Aufgabe "palmbandits-newsdesk-lokal" diese Datei taeglich und committet sie.
//
// Aufruf (im Repo-Ordner): node automation/guide-desk/top-seiten.mjs
// Quelle: Agentic OS http://127.0.0.1:1337/api/analytics, Eintrag id "palmbandits" (eigener Zaehler,
// Fenster 30 Tage). Ist das OS nicht erreichbar, bleibt die alte Datei unveraendert (Exit-Code 1).
// Nur lesen, keine Abhaengigkeiten.

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const API = process.env.ANALYTICS_URL || 'http://127.0.0.1:1337/api/analytics';
const OUT = join(ROOT, 'automation', 'data', 'top-seiten.json');

function frontmatter(file) {
  const txt = readFileSync(file, 'utf8');
  const m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = {};
  if (!m) return fm;
  for (const key of ['title', 'translationOf', 'pubDate', 'updatedDate', 'category', 'game']) {
    const r = m[1].match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
    if (r) fm[key] = r[1].trim().replace(/^["']|["']$/g, '');
  }
  return fm;
}

function guides(dir) {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs).filter((f) => f.endsWith('.md')).map((f) => ({ id: f.slice(0, -3), datei: `${dir}/${f}`, ...frontmatter(join(abs, f)) }));
}

function typVon(pfad) {
  const p = pfad.replace(/^\/en(?=\/)/, '');
  if (p === '/' || p === '') return 'start';
  if (/^\/guides\/(kategorie|category)\//.test(p)) return 'guide-kategorie';
  if (/^\/guides\/[^/]+\/$/.test(p)) return 'guide';
  if (/^\/news\/[^/]+\/$/.test(p)) return 'news';
  return 'sonstiges';
}

async function main() {
  let daten;
  try {
    const res = await fetch(API, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    daten = await res.json();
  } catch (err) {
    console.error(`Agentic OS nicht erreichbar (${API}): ${err.message}. top-seiten.json bleibt unveraendert.`);
    process.exit(1);
  }
  const site = (daten.sites || []).find((s) => s && s.id === 'palmbandits');
  if (!site || !Array.isArray(site.seiten)) {
    console.error('Eintrag "palmbandits" ohne Seitenliste in der Antwort. top-seiten.json bleibt unveraendert.');
    process.exit(1);
  }

  const aufrufe = new Map(site.seiten.map((s) => [s.label, Number(s.wert) || 0]));
  const de = guides('src/content/guides');
  const en = guides('src/content/en/guides');

  // Guide-Paare (DE + EN ueber translationOf), Aufrufe beider Sprachen zusammen
  const paare = de.map((g) => {
    const e = en.find((x) => x.translationOf === g.id);
    const aDe = aufrufe.get(`/guides/${g.id}/`) || 0;
    const aEn = e ? aufrufe.get(`/en/guides/${e.id}/`) || 0 : 0;
    return {
      aufrufe: aDe + aEn,
      titelEn: e ? e.title : null,
      titelDe: g.title,
      kategorie: g.category || null,
      spiel: g.game || null,
      pubDate: g.pubDate || null,
      updatedDate: (e && e.updatedDate) || g.updatedDate || null,
      de: { pfad: `/guides/${g.id}/`, datei: g.datei, aufrufe: aDe },
      en: e ? { pfad: `/en/guides/${e.id}/`, datei: e.datei, aufrufe: aEn } : null,
    };
  });
  // Englische Guides ohne deutsches Gegenstueck nicht verlieren
  for (const e of en.filter((x) => !x.translationOf || !de.some((g) => g.id === x.translationOf))) {
    const aEn = aufrufe.get(`/en/guides/${e.id}/`) || 0;
    paare.push({ aufrufe: aEn, titelEn: e.title, titelDe: null, kategorie: e.category || null, spiel: e.game || null, pubDate: e.pubDate || null, updatedDate: e.updatedDate || null, de: null, en: { pfad: `/en/guides/${e.id}/`, datei: e.datei, aufrufe: aEn } });
  }
  paare.sort((a, b) => b.aufrufe - a.aufrufe || String(b.pubDate).localeCompare(String(a.pubDate)));
  paare.forEach((p, i) => { p.rang = i + 1; });

  const out = {
    hinweis: 'Automatisch erzeugt von automation/guide-desk/top-seiten.mjs (lokale Aufgabe palmbandits-newsdesk-lokal, taeglich). Nicht von Hand bearbeiten. Aufrufe = Seitenaufrufe der letzten 30 Tage laut eigenem Zaehler.',
    stand: new Date().toISOString(),
    zeitraumTage: 30,
    quelle: 'Agentic OS /api/analytics, Eintrag palmbandits',
    aufrufe30d: site.aufrufe ?? null,
    besucher30d: site.besucher ?? null,
    verlauf: (site.verlauf || []).slice(-30),
    laender: (site.laender || []).slice(0, 10),
    referrer: (site.referrer || []).slice(0, 10),
    guides: paare.map(({ rang, ...rest }) => ({ rang, ...rest })),
    seiten: site.seiten.map((s) => ({ pfad: s.label, aufrufe: Number(s.wert) || 0, typ: typVon(s.label), sprache: s.label.startsWith('/en/') || s.label === '/en' ? 'en' : 'de' })),
  };

  writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
  const top = paare.slice(0, 5).map((p) => `${p.rang}. ${p.titelEn || p.titelDe} (${p.aufrufe})`).join(' | ');
  console.log(`top-seiten.json geschrieben: ${out.seiten.length} Seiten, ${paare.length} Guide-Paare. Top-Guides: ${top}`);
}

main();
