// BAUPLAN des Discord-Servers. Alles hier aendern, dann `npm run discord:setup` erneut ausfuehren.
// Das Setup ist wiederholbar: bestehende Rollen/Kanaele (gleicher Schluessel) werden aktualisiert, nicht doppelt angelegt.
// Seit 15.12.2026 ist der Server englischsprachig (Mike: Besucher kommen ueberwiegend aus dem Ausland, USA vorn).
// Die deutsche Community hat den Kanal #deutsch (Schluessel deChat). Umbenennen geht ueber die IDs in state.json,
// Nachrichten, Follows und Webhooks bleiben dabei erhalten.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../lib/util.mjs';
import { P, bits } from './api.mjs';

// Name und URL kommen aus der Website-Konfiguration (eine Quelle fuer alles)
const cfg = readFileSync(path.join(ROOT_DIR, 'src', 'config.ts'), 'utf8');
export const BRAND = process.env.BRAND || cfg.match(/name:\s*'([^']+)'/)?.[1] || 'Palm Bandits';
export const SITE = (process.env.SITE_URL || cfg.match(/url:\s*'([^']+)'/)?.[1] || 'https://example.com').replace(/\/$/, '');
const u = (p, src = 'discord') => `${SITE}${p}${p.includes('?') ? '&' : '?'}utm_source=${src}&utm_medium=social`;

export const GUILD = {
  name: `${BRAND} · GTA Community`,
  description: 'GTA 6 news within minutes, guides, crew finder and GTA RP. English server with a German channel.',
  locale: 'en-US',
};

// ---------- ROLLEN (oben = maechtiger) ----------
// key = stabiler Schluessel fuer das Setup. Farben im Seiten-Look.
export const ROLES = [
  { key: 'boss', name: '👑 Boss', color: 0xff2d87, hoist: true, perms: bits(P.ADMIN) },
  { key: 'mod', name: '🚔 Sheriff', color: 0x19e3c8, hoist: true, mentionable: true,
    perms: bits(P.KICK, P.BAN, P.MANAGE_MESSAGES, P.MANAGE_THREADS, P.TIMEOUT, P.MANAGE_NICKS, P.VIEW_AUDIT_LOG, P.MOVE, P.MUTE, P.MANAGE_EVENTS) },
  { key: 'bot', name: '🤖 Bots', color: 0x6f6880, hoist: false },
  // Sonder-Badges (werden automatisch oder von Hand vergeben)
  { key: 'og', name: '⭐ OG', color: 0xffd23f, hoist: true, note: 'The first 1,000 members. Automatic, never available again.' },
  { key: 'dayone', name: '🌴 Day One', color: 0xff8a1f, hoist: false, note: 'Here for the GTA VI launch. Automatic until the end of launch weekend.' },
  { key: 'creator', name: '🎬 Creator', color: 0x8b3dff, hoist: true, note: 'Streamers, YouTubers, TikTokers. On request.' },
  { key: 'helper', name: '🧭 Guide Helper', color: 0x2bd96b, hoist: false, note: 'Your tips made it onto the website. Automatic as soon as the article with your name is online.' },
  { key: 'buyer', name: '🧰 Script Customer', color: 0x33e6ff, hoist: false, note: 'Coming later: buyers of RP scripts.' },
  // Fahndungslevel (Wanted level): vergibt der stuendliche Job (discord/levels.mjs) nach Aktivitaet.
  // xp = gezaehlte Nachrichten (hoechstens 1 pro Minute zaehlt). Schwellen hier aendern, Setup erneut laufen lassen.
  { key: 'lvl6', name: '★★★★★★ Legend', color: 0xff2d87, hoist: true, xp: 1500 },
  { key: 'lvl5', name: '★★★★★ Public Enemy', color: 0xff5a5f, hoist: false, xp: 600 },
  { key: 'lvl4', name: '★★★★ Heist Pro', color: 0xff8a1f, hoist: false, xp: 250 },
  { key: 'lvl3', name: '★★★ Gangster', color: 0xffb13b, hoist: false, xp: 100 },
  { key: 'lvl2', name: '★★ Car Thief', color: 0xffd23f, hoist: false, xp: 25 },
  { key: 'lvl1', name: '★ Pickpocket', color: 0xd9cfa3, hoist: false, xp: 1 },
  // Selbst gewaehlt im Onboarding
  { key: 'g6', name: 'GTA VI', color: 0, selfRole: true },
  { key: 'gon', name: 'GTA Online', color: 0, selfRole: true },
  { key: 'grp', name: 'GTA RP', color: 0, selfRole: true },
  { key: 'gold', name: 'Classics', color: 0, selfRole: true },
  { key: 'ps', name: 'PlayStation', color: 0, selfRole: true },
  { key: 'xbox', name: 'Xbox', color: 0, selfRole: true },
  { key: 'pc', name: 'PC', color: 0, selfRole: true },
  { key: 'pingNews', name: '🔔 News Alert', color: 0, selfRole: true, mentionable: false },
  { key: 'pingWeekly', name: '🔔 Weekly Update', color: 0, selfRole: true },
  { key: 'pingEvents', name: '🔔 Events', color: 0, selfRole: true },
  { key: 'en', name: '🇬🇧 English', color: 0, selfRole: true },
  { key: 'de', name: '🇩🇪 Deutsch', color: 0, selfRole: true },
];

// ---------- KANAELE ----------
// type: text | news (Ankuendigung, folgbar) | forum | voice
// mode: readonly (nur Team/Bots schreiben) | staff (nur Team sieht) | open (Standard)
const T = (o) => ({ type: 'text', mode: 'open', ...o });
export const CATEGORIES = [
  {
    key: 'start', name: '📌 START',
    channels: [
      T({ key: 'welcome', name: '👋・welcome', mode: 'readonly', topic: `Welcome to the ${BRAND} crew. This is where it starts.` }),
      T({ key: 'rules', name: '📜・rules', mode: 'readonly', topic: 'Five stars, five rules.' }),
      { key: 'announce', name: '📢・announcements', type: 'news', mode: 'readonly', topic: 'Important news about the server and the website.' },
      T({ key: 'roles', name: '🏅・badges-and-roles', mode: 'readonly', topic: 'How to earn stars and badges.' }),
    ],
  },
  {
    key: 'news', name: '📰 NEWSROOM',
    channels: [
      { key: 'news6', name: '🌴・gta6-news', type: 'news', mode: 'readonly', topic: `Confirmed GTA 6 news within minutes, posted automatically from ${SITE.replace(/^https?:\/\//, '')}. Follow to get it in your own server.`, webhook: true },
      { key: 'newsOnline', name: '💸・online-news', type: 'news', mode: 'readonly', topic: 'GTA Online: weekly updates, bonuses, discounts.', webhook: true },
      { key: 'newsAll', name: '🗞️・gta-news', type: 'news', mode: 'readonly', topic: 'All other GTA news: GTA 5, the classics, Rockstar, Take-Two.', webhook: true },
      T({ key: 'newsTalk', name: '💬・news-talk', topic: 'Discuss the latest stories. Always add a link to your source.', slowmode: 5 }),
      T({ key: 'leaks', name: '🕵️・leaks-and-rumors', topic: 'Rumors only with a source and marked as rumor. No illegally obtained files.', slowmode: 10 }),
    ],
  },
  {
    key: 'g6', name: '🌴 GTA VI',
    channels: [
      T({ key: 'chat6', name: '💬・gta6-chat', topic: 'Everything about GTA VI. Spoilers only in #gta6-spoilers!' }),
      { key: 'help6', name: '🆘・gta6-help', type: 'forum', topic: 'Ask a question, pick a tag, mark the solution. Good answers end up on the website (with credit).',
        tags: ['Story', 'Missions', 'Money', 'Locations', 'Glitches', 'Vehicles', 'Tech', 'Solved ✅'], requireTag: true },
      T({ key: 'spoiler6', name: '⚠️・gta6-spoilers', topic: 'Spoilers ahead. You have been warned.' }),
      { key: 'shots', name: '📸・screenshots', type: 'forum', topic: 'Your best shots. Every week the winner is featured on the website and on Pinterest (with your name).',
        tags: ['GTA VI', 'GTA Online', 'GTA 5', 'Classics', 'Photo Mode'] },
    ],
  },
  {
    key: 'online', name: '💰 GTA ONLINE',
    channels: [
      T({ key: 'chatOnline', name: '💬・online-chat', topic: 'Talk GTA Online. No mod menus, no account trading.' }),
      { key: 'crew', name: '🤝・crew-finder', type: 'forum', topic: 'Find a crew or teammates: pick your platform tag, add your play times, go.',
        tags: ['PS5', 'Xbox', 'PC', 'Heists', 'Races', 'Grinding', 'Chill', 'RP'], requireTag: true },
      T({ key: 'money', name: '💵・money-and-heists', topic: 'Money methods, bonuses of the week, heist setups.' }),
    ],
  },
  {
    key: 'classic', name: '🕹️ CLASSICS',
    channels: [
      T({ key: 'gta5', name: '💬・gta5-chat', topic: 'GTA V story mode.' }),
      T({ key: 'retro', name: '📼・iii-vc-sa-iv', topic: 'GTA III, Vice City, San Andreas, IV and the Definitive Editions.' }),
      T({ key: 'cheats', name: '💡・tips-and-tricks', topic: 'Tips, tricks and Easter eggs from every GTA game. No mod menus, no GTA Online exploits.' }),
    ],
  },
  {
    key: 'rp', name: '🎭 GTA RP',
    channels: [
      T({ key: 'rpChat', name: '💬・rp-chat', topic: 'Roleplay, characters, server experiences.' }),
      { key: 'rpServers', name: '🏙️・rp-server-showcase', type: 'forum', topic: 'Present your RP server: one post per server, info and invite link allowed here.',
        tags: ['FiveM', 'RedM', 'Whitelist', 'Open', 'German', 'English'] },
      { key: 'rpWishes', name: '🧩・script-requests', type: 'forum', topic: 'Which script is your server missing? We build the requests with the most reactions first.',
        tags: ['ESX', 'QBCore', 'Qbox', 'Standalone', 'Job', 'UI', 'Vehicles'] },
    ],
  },
  {
    key: 'community', name: '🎨 COMMUNITY',
    channels: [
      T({ key: 'general', name: '💬・general', topic: 'For everything that does not fit anywhere else.' }),
      { key: 'clips', name: '🎬・clips-and-highlights', type: 'forum', topic: 'Your best clips. Creators: feel free to link your own content.', tags: ['Stunt', 'Fail', 'Heist', 'RP', 'Funny'] },
      T({ key: 'memes', name: '😂・memes', topic: 'GTA memes. No hate, no NSFW.' }),
      T({ key: 'music', name: '🎧・bandits-fm', topic: 'Music, playlists, favorite radio stations. The sound of the community.' }),
      { key: 'ideas', name: '💡・suggestions', type: 'forum', topic: 'Ideas for the server and the website. Vote with reactions.', tags: ['Server', 'Website', 'Events', 'Bot'] },
      T({ key: 'botcmd', name: '🤖・bot-commands', topic: 'The bot announces new stars here. How to earn stars: see #badges-and-roles.' }),
    ],
  },
  {
    key: 'voice', name: '🔊 VOICE',
    channels: [
      { key: 'vLobby', name: '🔊 Lobby', type: 'voice' },
      { key: 'vHeist1', name: '🔊 Heist Crew 1', type: 'voice', userLimit: 4 },
      { key: 'vHeist2', name: '🔊 Heist Crew 2', type: 'voice', userLimit: 4 },
      { key: 'vChill', name: '🔊 Chill', type: 'voice' },
      { key: 'vEvent', name: '🎙️ Events', type: 'voice' },
    ],
  },
  {
    // Bis 14.12.2026 die englische Ecke (english-chat, english-help). Gleiche Kanaele, nur umbenannt.
    key: 'intl', name: '🌍 INTERNATIONAL',
    channels: [
      T({ key: 'deChat', name: '🇩🇪・deutsch', topic: 'Die Ecke für die deutsche Community: quatschen, Fragen stellen, Crew finden. Auf Deutsch.' }),
      T({ key: 'otherLang', name: '🌐・other-languages', topic: 'Español, Português, Français, Italiano, Polski, Türkçe and more: chat in your own language. The rules apply here too.' }),
    ],
  },
  {
    key: 'team', name: '🛡️ TEAM', mode: 'staff',
    channels: [
      T({ key: 'modChat', name: '🛡️・team-chat', mode: 'staff' }),
      T({ key: 'modLog', name: '📋・mod-log', mode: 'staff', topic: 'AutoMod alerts land here.' }),
      T({ key: 'approvals', name: '🚦・approvals', mode: 'staff', topic: 'Yellow news wait here for approval (GitHub link).', webhook: true }),
      T({ key: 'updates', name: '📮・discord-updates', mode: 'staff', topic: 'Required channel for community servers: notices from Discord.' }),
      T({ key: 'botData', name: '🗄️・bot-data', mode: 'staff', topic: 'Bot storage: activity points for the stars. Please do not delete anything.' }),
    ],
  },
];

// Forum-Tags umbenennen statt neu anlegen: Das Setup behaelt die Tag-IDs, damit Beitraege ihre Tags behalten.
// alter Name -> neuer Name (Tags, die hier nicht stehen und im Bauplan fehlen, bleiben unveraendert erhalten)
export const TAG_RENAMES = {
  'Missionen': 'Missions', 'Geld': 'Money', 'Fundorte': 'Locations', 'Fahrzeuge': 'Vehicles', 'Technik': 'Tech', 'Gelöst ✅': 'Solved ✅',
  'Klassiker': 'Classics', 'Foto-Modus': 'Photo Mode',
  'Rennen': 'Races', 'Grinden': 'Grinding',
  'Offen': 'Open', 'Deutsch': 'German', 'Englisch': 'English',
  'Lustig': 'Funny',
};

// ---------- ONBOARDING (Fragen beim Beitritt) ----------
export const ONBOARDING = {
  defaultChannels: ['welcome', 'rules', 'announce', 'news6', 'newsTalk', 'chat6', 'chatOnline', 'general', 'memes', 'cheats', 'gta5'],
  prompts: [
    { title: 'What do you play?', single: false, required: true, options: [
      { title: 'GTA VI', emoji: '🌴', roles: ['g6'], channels: ['chat6', 'help6'] },
      { title: 'GTA Online', emoji: '💸', roles: ['gon'], channels: ['chatOnline', 'crew'] },
      { title: 'GTA RP', emoji: '🎭', roles: ['grp'], channels: ['rpChat', 'rpServers'] },
      { title: 'Classics (III to V)', emoji: '📼', roles: ['gold'], channels: ['retro', 'gta5'] },
    ] },
    { title: 'Which platform?', single: false, required: false, options: [
      { title: 'PlayStation', emoji: '🎮', roles: ['ps'] },
      { title: 'Xbox', emoji: '🟩', roles: ['xbox'] },
      { title: 'PC', emoji: '🖥️', roles: ['pc'] },
    ] },
    { title: 'What should we ping you about?', single: false, required: false, options: [
      { title: 'Breaking news', description: 'Only the big stuff: release, trailers, major updates', emoji: '🚨', roles: ['pingNews'] },
      { title: 'GTA Online weekly', description: 'Every Thursday: bonuses and discounts of the week', emoji: '💸', roles: ['pingWeekly'] },
      { title: 'Events', description: 'Crew nights, screenshot contests, giveaways', emoji: '🎉', roles: ['pingEvents'] },
    ] },
    { title: 'Language / Sprache', single: true, required: false, options: [
      { title: 'English', emoji: '🇬🇧', roles: ['en'], channels: ['general'] },
      { title: 'Deutsch', description: 'Schaltet den Kanal #deutsch für die deutsche Community frei', emoji: '🇩🇪', roles: ['de'], channels: ['deChat'] },
      { title: 'Other language', description: 'Español, Português, Français and more', emoji: '🌐', channels: ['otherLang'] },
    ] },
  ],
};

// ---------- WILLKOMMENS-BILDSCHIRM ----------
export const WELCOME_SCREEN = {
  description: 'GTA 6 news within minutes, crew finder, help and badges. Faster than the cops.',
  channels: [
    { key: 'news6', emoji: '🌴', description: 'GTA 6 news within minutes' },
    { key: 'crew', emoji: '🤝', description: 'Find a crew or teammates' },
    { key: 'help6', emoji: '🆘', description: 'Ask a question, get help' },
    { key: 'general', emoji: '💬', description: 'Just hang out' },
    { key: 'deChat', emoji: '🇩🇪', description: 'Deutsch? Hier ist die deutsche Ecke' },
  ],
};

// ---------- AUTOMOD (Schutz vor Spam, Scams, Hetze) ----------
// block = Text, den Discord dem Mitglied anzeigt (hoechstens 150 Zeichen)
export const AUTOMOD_BLOCK_MESSAGE = 'This message was blocked by our spam and scam filter. Questions? Message a 🚔 Sheriff.';
export const AUTOMOD = [
  { key: 'preset', name: 'Hate and sexual content', trigger: 4, meta: { presets: [2, 3] }, actions: ['block', 'alert'] },
  { key: 'spam', name: 'Spam detection', trigger: 3, meta: {}, actions: ['block', 'alert'] },
  { key: 'mentions', name: 'Mass mentions', trigger: 5, meta: { mention_total_limit: 5, mention_raid_protection_enabled: true }, actions: ['block', 'timeout', 'alert'] },
  { key: 'scam', name: 'Scam links', trigger: 1, actions: ['block', 'timeout', 'alert'], meta: {
    keyword_filter: ['*free nitro*', '*gratis nitro*', '*nitro gratis*', '*nitro for free*', '*steamcommunlty*', '*steamcomunity*', '*steamcommnunity*', '*discord-nitro*', '*discordgift*', '*shark card generator*', '*money generator*'],
  } },
  { key: 'trade', name: 'Mod menus and account trading', trigger: 1, actions: ['block', 'alert'], meta: {
    keyword_filter: ['*modded account*', '*modded acc*', '*selling modded*', '*selling account*', '*verkaufe account*', '*verkaufe acc*', '*money drop service*', '*recovery service*', '*mod menu kaufen*', '*modmenu kaufen*', '*buy mod menu*'],
  } },
  { key: 'invites', name: 'Outside invites', trigger: 1, actions: ['block'], exemptChannels: ['rpServers'], meta: {
    regex_patterns: ['(?i)(discord\\.gg|discord(app)?\\.com/invite)/[a-z0-9-]+'],
  } },
];

// ---------- EINLADUNGEN pro Quelle (zeigt, woher die Mitglieder kommen) ----------
export const INVITES = ['website', 'pinterest', 'youtube', 'tiktok', 'instagram', 'partner'];

// ---------- FESTE NACHRICHTEN (werden beim Setup gepostet und spaeter aktualisiert) ----------
const BTN = (label, url) => ({ type: 2, style: 5, label, url });
export const MESSAGES = [
  {
    key: 'welcomeMsg', channel: 'welcome',
    embeds: [{
      title: `Welcome to the ${BRAND} crew 🌴`,
      description: [
        `You are now part of an international GTA community. **Faster than the cops.**`,
        '',
        '**What you get here**',
        '🌴 GTA 6 news within minutes (automatic, with sources)',
        '🤝 Crew finder for GTA Online and GTA VI',
        '🆘 Help forum: good answers end up on the website with your name',
        '📸 Screenshot of the week on the website and on Pinterest',
        '🎭 GTA RP and soon our own RP scripts',
        '',
        '**Read first:** <#rules> · **Get badges:** <#roles>',
        '🇩🇪 Deutsch? Komm in <#deChat>.',
      ].join('\n'),
      color: 0xff2d87,
    }],
    components: [{ type: 1, components: [BTN('Website', u('/en/')), BTN('GTA 6 Hub', u('/en/games/gta-6/')), BTN('All guides', u('/en/guides/'))] }],
  },
  {
    key: 'rulesMsg', channel: 'rules',
    embeds: [{
      title: '📜 Five stars, five rules',
      description: [
        '**★ Respect.** No hate, no racism, no harassment. Arguing is fine, insults are not.',
        '**★★ Fair play.** No mod menus, no GTA Online cheats, no account or money trading.',
        '**★★★ Spoiler protection.** GTA VI spoilers only in <#spoiler6> or with ||spoiler tags||.',
        '**★★★★ No leaks from illegal sources.** Rumors only with a source.',
        '**★★★★★ No advertising.** Your own server only in <#rpServers>, clips in <#clips>.',
        '',
        '**Language:** English in all channels. German in <#deChat>, other languages in <#otherLang>.',
        '',
        'Discord\'s Community Guidelines apply as well. Breaking the rules: warning, timeout, ban. To report something: right click → Apps → Report message, or ping a 🚔 Sheriff.',
      ].join('\n'),
      color: 0x19e3c8,
    }],
  },
  {
    key: 'rolesMsg', channel: 'roles',
    embeds: [
      {
        title: '🏅 Wanted level: collect your stars',
        description: [
          'The more active you are, the higher your wanted level. Every message counts, but at most one per minute (spamming gets you nothing).',
          '',
          ...ROLES.filter((r) => r.xp).sort((a, b) => a.xp - b.xp).map((r) => `**${r.name}** from ${r.xp === 1 ? 'your first message' : `${r.xp} messages`}`),
          '',
          'The bot checks every hour. New stars from ★★ up are announced in <#botcmd>.',
        ].join('\n'),
        color: 0xffd23f,
      },
      {
        title: '💎 Special badges',
        description: ROLES.filter((r) => r.note && r.key !== 'buyer').map((r) => `**${r.name}**: ${r.note}`).join('\n'),
        color: 0x8b3dff,
      },
      {
        title: '🔔 Pings and interests',
        description: 'Pick your games, platform, language and pings at the top of the channel list under **Channels & Roles**. You can change them any time.',
        color: 0xff8a1f,
      },
    ],
  },
  {
    // Gleiche Nachricht wie frueher im english-chat (Schluessel enMsg), jetzt der deutsche Gruss in #deutsch
    key: 'deMsg', channel: 'deChat',
    embeds: [{
      title: '🇩🇪 Willkommen in der deutschen Ecke!',
      description: [
        'Der Server ist international und spricht Englisch. Hier in #deutsch quatschst du auf Deutsch: Fragen, Tipps, Crew-Suche, alles.',
        '',
        'Die News kommen auf Englisch in <#news6>, jeder Beitrag verlinkt die deutsche Fassung gleich mit.',
        'Die Website gibt es komplett auf Deutsch.',
      ].join('\n'),
      color: 0x33e6ff,
    }],
    components: [{ type: 1, components: [BTN('Zur deutschen Website', u('/')), BTN('Alle Guides', u('/guides/'))] }],
  },
  {
    key: 'otherLangMsg', channel: 'otherLang',
    embeds: [{
      title: '🌐 Your language is welcome here',
      description: 'Español, Português, Français, Italiano, Polski, Türkçe and more: chat in your own language in this channel. The rest of the server speaks English, the rules in <#rules> apply everywhere.',
      color: 0x2bd96b,
    }],
  },
];
