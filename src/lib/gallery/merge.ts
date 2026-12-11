// Merges the galleries synced from the Blob store (uploaded through /admin) with the gallery texts in src/content/galleries/*.json.
//
// Rules:
// - No synced data (sync not configured, e.g. local dev): the JSON galleries are used as they are.
// - Every service in src/content/galleries/*.json (portretter, produktbilder, arkitektur) always
//   exists and keeps its texts (intro, CTA, SEO, layout, display name). It takes its images (and
//   cover image, if any) from the category folder with the same slug or name ("01 Portretter").
//   Without such a folder (for example after Stefan deleted all its images in /admin) it has no
//   images; only its JSON cover stays as the top image of the page. The images in the JSON file
//   are used only without synced data.
// - A folder without a JSON file becomes a new category with neutral default texts.
// - The services keep their JSON order (same as the home page). New categories come after them,
//   in folder order ("04 Bryllup" before "05 Konfirmasjon").

import { slugify } from './plan.ts';

type Img = { src: string; thumb?: string; alt: string };
type GalleryImage = Img & { key: string; caption?: string };

export type Gallery = {
  slug: string; name: string; order: number; visible: boolean; layout: 'portrait' | 'natural';
  cover: Img; heroSubtitle: string; introHeading: string; intro: string;
  ctaHeading: string; ctaText: string; ctaLabel: string; seoTitle: string; seoDescription: string;
  images: GalleryImage[];
  h1?: string;
  extra?: { heading: string; text: string; video?: { src: string; poster: string; label: string } }[];
  offer?: { heading: string; text: string; listIntro: string; list: string[] };
  takeImages?: { from: string; keys: string[] };
  coverKey?: string;
  bandKey?: string;
  steps?: { heading: string; items: string[] };
  local?: { heading: string; text: string };
  band?: Img;
  quote?: { quote: string; author: string; role: string };
  faq?: { heading: string; items: { q: string; a: string }[] };
};

export type SyncedGallery = { slug: string; name: string; order: number; cover: Img | null; images: GalleryImage[] };
export type SyncedData = { syncedAt: string; galleries: SyncedGallery[] };

const defaults = (s: SyncedGallery): Gallery => ({
  slug: s.slug,
  name: s.name,
  order: s.order,
  visible: true,
  layout: 'natural',
  cover: s.cover ?? s.images[0],
  heroSubtitle: '',
  introHeading: '',
  intro: '',
  ctaHeading: 'Ønsker du lignende bilder?',
  ctaText: 'Ta kontakt for en uforpliktende prat om hva du trenger.',
  ctaLabel: 'Ta kontakt',
  seoTitle: `${s.name} | Stefan Borup Foto`,
  seoDescription: `${s.name} – et utvalg bilder av fotograf Stefan Borup.`,
  images: s.images,
});

export function mergeGalleries(json: Gallery[], synced: SyncedData | null): Gallery[] {
  const active = synced?.galleries.filter((g) => g.images.length > 0) ?? [];
  const matches = (j: Gallery, s: SyncedGallery) => j.slug === s.slug || slugify(j.name) === s.slug;

  const services = json.map((j) => {
    if (!synced) return j;
    const s = active.find((a) => matches(j, a));
    if (!s) return { ...j, images: [] };
    return { ...j, images: s.images, cover: s.cover ?? j.cover };
  });
  if (synced) applyTakenImages(services);
  const after = Math.max(-1, ...json.map((j) => j.order)) + 1;
  const extra = active.filter((s) => !json.some((j) => matches(j, s))).map((s, i) => ({ ...defaults(s), order: after + i }));
  return [...services.filter((g) => g.visible).sort((a, b) => a.order - b.order), ...extra];
}

/**
 * A service with `takeImages` shows the listed images from another service's folder (in the listed
 * order, before any images of its own) and the other service stops showing them. `coverKey` and
 * `bandKey` then pick its top image and full-width image. Keys that no longer exist are skipped.
 */
function applyTakenImages(services: Gallery[]) {
  for (const g of services) {
    if (!g.takeImages) continue;
    const from = services.find((s) => s.slug === g.takeImages!.from);
    if (!from || from === g) continue;
    const taken = g.takeImages.keys.map((k) => from.images.find((i) => i.key === k)).filter((i): i is GalleryImage => !!i);
    const keys = new Set(taken.map((i) => i.key));
    from.images = from.images.filter((i) => !keys.has(i.key));
    g.images = [...taken, ...g.images.filter((i) => !keys.has(i.key))];
    const pick = (key?: string) => g.images.find((i) => i.key === key);
    const cover = pick(g.coverKey);
    if (cover) g.cover = { src: cover.src, thumb: cover.thumb, alt: cover.alt };
    const band = pick(g.bandKey);
    if (band) g.band = { src: band.src, thumb: band.thumb, alt: band.alt };
  }
}
