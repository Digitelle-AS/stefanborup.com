import { getCollection, getEntry } from 'astro:content';
import { existsSync, readFileSync } from 'node:fs';
import { mergeGalleries, type SyncedData } from './gallery/merge.ts';
import descriptions from '../data/image-descriptions.json';

/** Hand-written descriptions of the motif, by image key (src/data/image-descriptions.json). They win over the file name. */
const DESCRIPTIONS: Record<string, string> = descriptions;

/** Written by scripts/sync-gallery.ts before the build. Missing when the Blob store is not configured. */
export const GALLERY_DATA_FILE = 'src/generated/galleries.json';

function readSyncedData(): SyncedData | null {
  if (!existsSync(GALLERY_DATA_FILE)) return null;
  return JSON.parse(readFileSync(GALLERY_DATA_FILE, 'utf8')) as SyncedData;
}

/** Slugs that have their own top-level URL on the live site. */
export const RESERVED_GALLERY_SLUGS = ['arkitektur', 'produktbilder', 'portretter', 'boligfoto', 'eventfoto'];

/** Same rule as the original router: reserved slugs at /<slug>, others at /galleri/<slug>. */
export const galleryHref = (slug: string) =>
  RESERVED_GALLERY_SLUGS.includes(slug) ? `/${slug}` : `/galleri/${slug}`;

export async function getGalleries() {
  const all = await getCollection('galleries');
  const galleries = mergeGalleries(all.map((g) => g.data), readSyncedData());
  // A top image or full-width image picked by key gets the hand-written description as alt text.
  for (const g of galleries) {
    if (g.coverKey && DESCRIPTIONS[g.coverKey] && g.images.some((i) => i.key === g.coverKey)) g.cover = { ...g.cover, alt: DESCRIPTIONS[g.coverKey] };
    if (g.bandKey && g.band && DESCRIPTIONS[g.bandKey] && g.images.some((i) => i.key === g.bandKey)) g.band = { ...g.band, alt: DESCRIPTIONS[g.bandKey] };
  }
  return galleries;
}

export async function getSite() {
  const entry = await getEntry('site', 'main');
  if (!entry) throw new Error('src/content/site.json is missing the "main" entry');
  return entry.data;
}

/** Split CMS text into paragraphs on blank lines (same as the original). */
export const paragraphs = (text: string) =>
  text.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);

/** `title` is the alt text. It is not shown on the page (only the category and the caption are). */
export type GalleryItem = { id: string; src: string; full: string; title: string; description: string | null; category: string | null };

export function galleryItems(g: { name: string; images: { key: string; src: string; thumb?: string; alt: string; caption?: string }[] }, withCategory = false): GalleryItem[] {
  return g.images.map((i) => ({
    id: i.key,
    src: i.thumb || i.src,
    full: i.src,
    title: DESCRIPTIONS[i.key] || i.alt || i.caption || g.name,
    description: i.caption || null,
    category: withCategory ? g.name : null,
  }));
}
