// Makes a narrow copy of each top image for phones in portrait.
//
//   node --experimental-strip-types scripts/make-mobile-heroes.ts
//
// The top images fill the screen with object-cover, so a phone only shows the middle strip of a
// landscape photo but downloads all of it. The copy is the same photo cropped to 4:5 around the
// centre, at the same pixel size, so the visible part is unchanged and the file is about half.
// HeroCarousel and GalleryPage pick it with <picture> (see src/lib/mobile-hero.ts).
//
// Run again when a seed image in public/images/published/seed is replaced. Output is committed.

import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const DIR = 'public/images/published/seed';
const SUFFIX = '-mobil';
/** Width / height of the copy. Must match MOBILE_HERO_ASPECT in src/lib/mobile-hero.ts. */
const ASPECT = 4 / 5;
const manifest: Record<string, string> = {};

/** The seed images used as top images: the front-page slides and the service page covers. */
const TOP_IMAGES = ['hero-1.webp', 'hero-2.webp', 'hero-3.webp', 'arkitektur.webp', 'produktbilder.webp', 'events.webp'];

for (const file of readdirSync(DIR).filter((f) => TOP_IMAGES.includes(f)).sort()) {
  const input = join(DIR, file);
  const { width, height } = await sharp(input).metadata();
  if (!width || !height || width / height <= ASPECT) continue; // already narrow enough
  // Same parity as the full width, so the crop sits exactly in the middle (no half-pixel shift).
  let cropWidth = Math.round(height * ASPECT);
  if ((width - cropWidth) % 2) cropWidth += 1;
  const out = file.replace(/\.webp$/, `${SUFFIX}.webp`);
  await sharp(input).extract({ left: (width - cropWidth) / 2, top: 0, width: cropWidth, height }).webp({ quality: 82 }).toFile(join(DIR, out));
  manifest[`/images/published/seed/${file}`] = `/images/published/seed/${out}`;
}
writeFileSync('src/data/mobile-heroes.json', JSON.stringify(manifest, null, 1) + '\n');
console.log(manifest);
