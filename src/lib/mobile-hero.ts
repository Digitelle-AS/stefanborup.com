import manifest from '../data/mobile-heroes.json' with { type: 'json' };

/** Width / height of the phone copies made by scripts/make-mobile-heroes.ts. */
export const MOBILE_HERO_ASPECT = 4 / 5;

/** The 4:5 phone copy of a top image, or undefined when there is none (uploaded images). */
export const mobileHero = (src: string): string | undefined => (manifest as Record<string, string>)[src];

/**
 * Media query for the phone copy. The copy still covers a box that is `heightVh` of the screen
 * high as long as the screen is no wider than 4:5 of that height, so nothing visible changes.
 */
export const mobileHeroMedia = (heightVh: number) => `(max-aspect-ratio: ${Math.round(MOBILE_HERO_ASPECT * heightVh)}/100)`;
