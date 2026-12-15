// Gemeinsame Daten zum Musikvideo (VIDEO in src/config.ts) für Startseite, Video-Seite und die Karte unter Artikeln.
import { VIDEO, SITE } from '../config';
import type { Lang } from '../i18n';

export const videoId = VIDEO.youtubeId.trim();
export const videoWatchUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : '';

/** VideoObject als JSON-LD (Google-Videosuche). pageUrl = Seite, auf der das Video die Hauptsache ist. */
export function videoJsonLd(lang: Lang, pageUrl?: string): Record<string, unknown> | null {
  if (!videoId) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: `${VIDEO.artist} - ${VIDEO.song} (Official Music Video)`,
    description: VIDEO.text[lang],
    thumbnailUrl: [`${SITE.url}${VIDEO.poster}`, `${SITE.url}${VIDEO.posterSmall}`],
    uploadDate: VIDEO.uploadDate,
    duration: VIDEO.durationIso,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    contentUrl: videoWatchUrl,
    inLanguage: lang,
    ...(pageUrl ? { url: pageUrl } : {}),
  };
}
