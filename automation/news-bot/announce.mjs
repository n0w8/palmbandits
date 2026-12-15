// Kuendigt neu veroeffentlichte News im eigenen Discord an (Mike 22.11.2026: "taeglich 2-3 neue Beitraege ...
// und auch den Discord-Server damit pushen").
// Laeuft im Deploy-Workflow NACH dem erfolgreichen Upload, nur bei Push-Deploys und nur fuer deutsche News-Dateien,
// die mit dem Push NEU dazugekommen sind. So landen auch die Beitraege des Cloud-Newsdesks im Discord.
// Kanal je Spiel und Rollen-Ping bei Breaking News kommen aus notify.mjs.
// Seit 15.12.2026: angekuendigt wird die englische Fassung, die deutsche wird mitverlinkt (siehe meldung()).
// Aufruf: node news-bot/announce.mjs src/content/news/<datei>.md [...]
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { discord } from './notify.mjs';
import { ROOT_DIR, siteUrl, sleep, truncate } from '../lib/util.mjs';
import { EN_NEWS_DIR } from '../lib/i18n.mjs';

// Hoechstens so viele Meldungen pro Push, damit ein grosser Schwung den Kanal nicht flutet.
const MAX_PRO_LAUF = 5;

export function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return m ? m[1] : '';
}

export function field(fm, key) {
  const m = fm.match(new RegExp(`^${key}:[ \\t]*(.*)$`, 'm'));
  if (!m) return undefined;
  let v = m[1].trim();
  if (v.length >= 2 && v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  else if (v.length >= 2 && v.startsWith("'") && v.endsWith("'")) v = v.slice(1, -1).replace(/''/g, "'");
  return v;
}

// Englische Fassung ueber translationOf finden (Dateiname ist frei waehlbar).
// Gibt Titel, Beschreibung und URL der englischen Datei zurueck, Entwuerfe zaehlen nicht.
export function englischeFassung(deId, dir = EN_NEWS_DIR) {
  if (!existsSync(dir)) return undefined;
  for (const f of readdirSync(dir).sort()) {
    if (!f.endsWith('.md')) continue;
    const fm = frontmatter(readFileSync(path.join(dir, f), 'utf8'));
    if (field(fm, 'translationOf') !== deId || field(fm, 'draft') === 'true') continue;
    const title = field(fm, 'title');
    if (!title) continue;
    return { title, description: field(fm, 'description') ?? '', url: `${siteUrl()}/en/news/${f.replace(/\.md$/, '')}/` };
  }
  return undefined;
}

// Seit 15.12.2026 ist der Discord englischsprachig (Mike: die meisten Besucher kommen aus dem Ausland).
// Angekuendigt wird deshalb die ENGLISCHE Fassung (Titel, Beschreibung, Link /en/news/...),
// die deutsche Fassung steht als zweites Feld darunter. Gibt es (noch) keine englische Fassung,
// geht die deutsche raus, damit keine News verloren geht.
export function meldung(datei, enDir = EN_NEWS_DIR) {
  const text = readFileSync(datei, 'utf8');
  const fm = frontmatter(text);
  if (!fm || field(fm, 'draft') === 'true') return null;
  const id = path.basename(datei).replace(/\.md$/, '');
  const deTitle = field(fm, 'title');
  if (!deTitle) return null;
  const breaking = field(fm, 'breaking') === 'true';
  const rumor = field(fm, 'rumor') === 'true';
  const deUrl = `${siteUrl()}/news/${id}/`;
  const en = englischeFassung(id, enDir);
  const title = en?.title ?? deTitle;
  return {
    title: rumor ? `Rumor: ${title}` : title,
    url: en?.url ?? deUrl,
    description: truncate(en ? en.description : field(fm, 'description') ?? '', 300),
    game: field(fm, 'game'),
    color: breaking ? 'red' : rumor ? 'yellow' : 'green',
    ping: breaking,
    fields: en ? [{ name: '🇩🇪 Deutsch', value: deUrl }] : [],
    footer: 'palmbandits.com · Join the discussion in the server',
  };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('news-bot/announce.mjs')) {
  const dateien = process.argv.slice(2)
    .map((p) => (path.isAbsolute(p) ? p : path.join(ROOT_DIR, p)))
    .filter((p) => existsSync(p) && /[\\/]src[\\/]content[\\/]news[\\/][^\\/]+\.md$/.test(p))
    .sort();
  let gesendet = 0;
  for (const d of dateien.slice(0, MAX_PRO_LAUF)) {
    const m = meldung(d);
    if (!m) continue;
    const ok = await discord(m);
    console.log(`${ok ? 'gepostet' : 'NICHT gepostet'}: ${m.title}`);
    if (ok) gesendet++;
    await sleep(1500); // Discord-Limit fuer Webhooks
  }
  if (dateien.length > MAX_PRO_LAUF) console.log(`${dateien.length - MAX_PRO_LAUF} weitere Meldungen nicht angekuendigt (Limit ${MAX_PRO_LAUF}).`);
  console.log(`${gesendet} Meldung(en) im Discord angekuendigt.`);
}
