// Discord auf Englisch (Mike, 15.12.2026): Bauplan, Forum-Tags, News-Ankuendigung und Button. Ohne Netz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

process.env.SITE_URL = 'https://palmbandits.com';
const { CATEGORIES, ROLES, ONBOARDING, WELCOME_SCREEN, MESSAGES, AUTOMOD, AUTOMOD_BLOCK_MESSAGE, GUILD, TAG_RENAMES } = await import('../discord/blueprint.mjs');
const { mergeForumTags, describeTagChanges } = await import('../discord/tags.mjs');
const { meldung, englischeFassung } = await import('../news-bot/announce.mjs');
const { discord, READ_MORE } = await import('../news-bot/notify.mjs');
const { levelUpLine, STAR_ROLES } = await import('../discord/levels.mjs');

const channels = CATEGORIES.flatMap((c) => c.channels);
const forums = channels.filter((c) => c.type === 'forum');

test('Bauplan: englische Namen, genau ein deutscher Kanal', () => {
  assert.equal(GUILD.locale, 'en-US');
  const german = ['willkommen', 'regeln', 'ankündigungen', 'hilfe', 'allgemein', 'vorschläge', 'freigaben', 'bot-daten', 'bot-befehle', 'gerüchte', 'crew-suche', 'wünsche', 'english-chat', 'english-help'];
  for (const c of channels) for (const w of german) assert.ok(!c.name.includes(w), `${c.key}: ${c.name}`);
  const de = channels.filter((c) => /deutsch/.test(c.name));
  assert.deepEqual(de.map((c) => c.key), ['deChat']);
  assert.ok(ROLES.find((r) => r.key === 'de'), 'Rolle Deutsch fehlt');
  assert.deepEqual(STAR_ROLES.map((r) => r.name), ['★ Pickpocket', '★★ Car Thief', '★★★ Gangster', '★★★★ Heist Pro', '★★★★★ Public Enemy', '★★★★★★ Legend']);
  const lang = ONBOARDING.prompts.find((p) => p.options.some((o) => o.title === 'Deutsch'));
  assert.ok(lang.options.find((o) => o.title === 'Deutsch').channels.includes('deChat'));
  assert.ok(WELCOME_SCREEN.channels.some((c) => c.key === 'deChat'));
  assert.ok(MESSAGES.find((m) => m.key === 'deMsg' && m.channel === 'deChat'));
  assert.ok(AUTOMOD_BLOCK_MESSAGE.length <= 150);
  assert.ok(AUTOMOD.every((r) => /^[\x20-\x7e]+$/.test(r.name)), 'AutoMod-Namen englisch, ohne Umlaute');
});

test('Bauplan: keine Gedankenstriche in Texten', () => {
  const all = JSON.stringify({ CATEGORIES, ROLES, ONBOARDING, WELCOME_SCREEN, MESSAGES, AUTOMOD, AUTOMOD_BLOCK_MESSAGE, GUILD });
  assert.ok(!/[\u2013\u2014]/.test(all));
});

test('Forum-Tags: die deutschen Tags vom Server werden mit ID umbenannt, nichts geht verloren', () => {
  // So hiessen die Tags bis 14.12.2026 auf dem Server
  const live = {
    help6: ['Story', 'Missionen', 'Geld', 'Fundorte', 'Glitches', 'Fahrzeuge', 'Technik', 'Gelöst ✅'],
    shots: ['GTA VI', 'GTA Online', 'GTA 5', 'Klassiker', 'Foto-Modus'],
    crew: ['PS5', 'Xbox', 'PC', 'Heists', 'Rennen', 'Grinden', 'Chill', 'RP'],
    rpServers: ['FiveM', 'RedM', 'Whitelist', 'Offen', 'Deutsch', 'Englisch'],
    rpWishes: ['ESX', 'QBCore', 'Qbox', 'Standalone', 'Job', 'UI', 'Fahrzeuge'],
    clips: ['Stunt', 'Fail', 'Heist', 'RP', 'Lustig'],
    ideas: ['Server', 'Website', 'Events', 'Bot'],
  };
  for (const f of forums) {
    const existing = live[f.key].map((name, i) => ({ id: `${f.key}-${i}`, name, moderated: false, emoji_id: null, emoji_name: null }));
    const merged = mergeForumTags(existing, f.tags, TAG_RENAMES);
    assert.deepEqual(merged.map((t) => t.name), f.tags, f.key);
    assert.equal(merged.length, existing.length, `${f.key}: kein Tag geloescht oder doppelt`);
    assert.deepEqual(new Set(merged.map((t) => t.id)), new Set(existing.map((t) => t.id)), `${f.key}: IDs bleiben`);
    for (const t of f.tags) assert.ok(t.length <= 20, t);
  }
});

test('Forum-Tags: unbekannte Tags bleiben, fehlende kommen dazu, keine Doppelten', () => {
  const existing = [{ id: '1', name: 'Geld' }, { id: '2', name: 'Money' }, { id: '3', name: 'Eigener Tag' }];
  const merged = mergeForumTags(existing, ['Money', 'Tech'], { Geld: 'Money' });
  assert.deepEqual(merged.map((t) => t.name), ['Money', 'Tech', 'Geld', 'Eigener Tag']);
  assert.equal(merged.find((t) => t.name === 'Money').id, '2');
  assert.deepEqual(describeTagChanges(existing, merged), { renamed: [], added: ['Tech'] });
  const r = describeTagChanges([{ id: '1', name: 'Lustig' }], mergeForumTags([{ id: '1', name: 'Lustig' }], ['Funny'], TAG_RENAMES));
  assert.deepEqual(r, { renamed: ['Lustig -> Funny'], added: [] });
});

function newsDirs() {
  const dir = mkdtempSync(path.join(tmpdir(), 'pb-announce-'));
  const de = path.join(dir, 'news');
  const en = path.join(dir, 'en');
  mkdirSync(de); mkdirSync(en);
  return { dir, de, en };
}

test('Ankuendigung: englischer Titel, Text und Link, deutscher Link als zweites Feld', () => {
  const { dir, de, en } = newsDirs();
  try {
    writeFileSync(path.join(de, '2026-12-15-gta-6-patch.md'), '---\ntitle: "GTA 6 Patch 1.05 ist da"\ndescription: "Deutsche Beschreibung."\ngame: "gta-6"\nbreaking: true\n---\nText');
    writeFileSync(path.join(en, '2026-12-15-gta-6-patch-1-05.md'), '---\ntitle: "GTA 6 patch 1.05 is out"\ndescription: "English description with \\"quotes\\"."\ntranslationOf: "2026-12-15-gta-6-patch"\n---\nText');
    const m = meldung(path.join(de, '2026-12-15-gta-6-patch.md'), en);
    assert.equal(m.title, 'GTA 6 patch 1.05 is out');
    assert.equal(m.url, 'https://palmbandits.com/en/news/2026-12-15-gta-6-patch-1-05/');
    assert.equal(m.description, 'English description with "quotes".');
    assert.deepEqual(m.fields, [{ name: '🇩🇪 Deutsch', value: 'https://palmbandits.com/news/2026-12-15-gta-6-patch/' }]);
    assert.equal(m.game, 'gta-6');
    assert.equal(m.ping, true);
    assert.equal(m.color, 'red');
    assert.match(m.footer, /Join the discussion/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Ankuendigung: Geruecht englisch markiert, ohne englische Fassung die deutsche, Entwuerfe nie', () => {
  const { dir, de, en } = newsDirs();
  try {
    writeFileSync(path.join(de, 'a.md'), '---\ntitle: "Neue Map"\ndescription: "Text DE"\nrumor: true\n---\n');
    writeFileSync(path.join(en, 'a-en.md'), '---\ntitle: "New map"\ndescription: "Text EN"\ntranslationOf: a\n---\n');
    const r = meldung(path.join(de, 'a.md'), en);
    assert.equal(r.title, 'Rumor: New map');
    assert.equal(r.color, 'yellow');

    writeFileSync(path.join(de, 'b.md'), '---\ntitle: "Nur deutsch"\ndescription: "DE"\n---\n');
    writeFileSync(path.join(en, 'b-en.md'), '---\ntitle: "Draft"\ntranslationOf: "b"\ndraft: true\n---\n');
    const b = meldung(path.join(de, 'b.md'), en);
    assert.equal(b.title, 'Nur deutsch');
    assert.equal(b.url, 'https://palmbandits.com/news/b/');
    assert.deepEqual(b.fields, []);
    assert.equal(englischeFassung('b', en), undefined);

    writeFileSync(path.join(de, 'c.md'), '---\ntitle: "Entwurf"\ndraft: true\n---\n');
    assert.equal(meldung(path.join(de, 'c.md'), en), null);
    assert.equal(englischeFassung('x', path.join(dir, 'fehlt')), undefined);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Discord-Post: englischer Button, Freigaben ohne Button, ohne Webhook kein Versand', async () => {
  const orig = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, opts) => { sent.push({ url, body: JSON.parse(opts.body) }); return { ok: true, status: 204 }; };
  const keys = ['DISCORD_WEBHOOK_NEWS', 'DISCORD_WEBHOOK_URL', 'DISCORD_WEBHOOK_GTA6', 'DISCORD_WEBHOOK_ONLINE', 'DISCORD_WEBHOOK_STAFF', 'DISCORD_ROLE_ALERT'];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  try {
    for (const k of keys) delete process.env[k];
    assert.equal(await discord({ title: 'X', url: 'https://palmbandits.com/en/news/x/' }), false);
    assert.equal(sent.length, 0);

    process.env.DISCORD_WEBHOOK_NEWS = 'https://discord.test/hook-news';
    process.env.DISCORD_WEBHOOK_STAFF = 'https://discord.test/hook-staff';
    assert.equal(READ_MORE, 'Read the full article');
    assert.equal(await discord({ title: 'GTA 6 patch', url: 'https://palmbandits.com/en/news/x/', fields: [{ name: '🇩🇪 Deutsch', value: 'https://palmbandits.com/news/x/' }] }), true);
    const btn = sent[0].body.components[0].components[0];
    assert.equal(btn.label, 'Read the full article');
    assert.match(btn.url, /^https:\/\/palmbandits\.com\/en\/news\/x\/\?utm_source=discord/);
    assert.equal(sent[0].body.embeds[0].fields[0].name, '🇩🇪 Deutsch');

    await discord({ title: 'Freigabe', url: 'https://github.com/x', channel: 'staff' });
    assert.equal(sent[1].url, 'https://discord.test/hook-staff');
    assert.equal(sent[1].body.components, undefined);
  } finally {
    globalThis.fetch = orig;
    for (const k of keys) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  }
});

test('Sterne-Aufstieg wird englisch gemeldet', () => {
  assert.equal(levelUpLine('42', '★★ Car Thief'), '🚨 <@42> is now **★★ Car Thief**');
});
