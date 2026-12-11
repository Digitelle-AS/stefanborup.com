// Structured data (JSON-LD) for Google. Built from site.json and the gallery files,
// so it always says the same as the footer and the service pages.
// Agreed with Inger 11.12.2026: name as on the Google Business Profile, no street address,
// no company (AS) name, no opening hours, area = Lillestrøm and Romerike (no Oslo).

const BUSINESS_NAME = 'Fotograf Stefan Borup';
const ALTERNATE_NAMES = ['Stefan Borup', 'Stefan Borup Foto'];
const WEBSITE_NAME = 'Stefan Borup';
const POSTAL_CODE = '1920';
const LOCALITY = 'Sørumsand';

const AREA_SERVED = [
  { '@type': 'City', name: 'Lillestrøm' },
  { '@type': 'Place', name: 'Romerike' },
];

type Footer = { email?: string; phone?: string; facebook?: string; instagram?: string; linkedin?: string; description?: string };

const ids = (site: URL) => ({
  business: new URL('/#virksomhet', site).href,
  person: new URL('/#stefan', site).href,
  website: new URL('/#nettsted', site).href,
});

/** "45 42 69 66" -> "+47 45 42 69 66" (Norwegian number without country code). */
const intlPhone = (phone: string) => (phone.trim().startsWith('+') ? phone.trim() : `+47 ${phone.trim()}`);

/** The block on every page: the business, Stefan and the website. */
export function siteGraph(site: URL, footer: Footer, personImage?: string) {
  const id = ids(site);
  const business: Record<string, unknown> = {
    '@type': 'LocalBusiness',
    '@id': id.business,
    name: BUSINESS_NAME,
    alternateName: ALTERNATE_NAMES,
    ...(footer.description && { description: footer.description }),
    url: new URL('/', site).href,
    image: new URL('/images/og/delingsbilde.jpg', site).href,
    ...(footer.phone && { telephone: intlPhone(footer.phone) }),
    ...(footer.email && { email: footer.email }),
    address: { '@type': 'PostalAddress', postalCode: POSTAL_CODE, addressLocality: LOCALITY, addressCountry: 'NO' },
    areaServed: AREA_SERVED,
    founder: { '@id': id.person },
    sameAs: [footer.facebook, footer.instagram].filter(Boolean),
  };
  const person: Record<string, unknown> = {
    '@type': 'Person',
    '@id': id.person,
    name: 'Stefan Borup',
    jobTitle: 'Fotograf',
    url: new URL('/om-stefan', site).href,
    ...(personImage && { image: new URL(personImage, site).href }),
    worksFor: { '@id': id.business },
    ...(footer.linkedin && { sameAs: [footer.linkedin] }),
  };
  const website = {
    '@type': 'WebSite',
    '@id': id.website,
    name: WEBSITE_NAME,
    url: new URL('/', site).href,
    inLanguage: 'nb',
    publisher: { '@id': id.business },
  };
  return { '@context': 'https://schema.org', '@graph': [business, person, website] };
}

/** The extra block on a service page. */
export function serviceSchema(site: URL, path: string, name: string, description?: string) {
  const url = new URL(path, site).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}#tjeneste`,
    name,
    ...(description && { description }),
    url,
    provider: { '@id': ids(site).business },
    areaServed: AREA_SERVED,
  };
}

/** JSON for a <script type="application/ld+json">; "<" escaped so text can never close the tag. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
