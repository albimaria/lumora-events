/**
 * Site-owned photography used for art direction (hero, collages, decorative 3D).
 * Content the admin manages — gallery, blog, events, services — always comes from the API.
 */
export interface SitePhoto {
  src: string;
  alt: string;
  /** width / height */
  ratio: number;
}

const p = (name: string, alt: string, ratio: number): SitePhoto => ({ src: `/images/events/${name}.webp`, alt, ratio });

export const PHOTOS = {
  bride: p('bride-portrait', 'Bride in a red and gold silk saree with temple jewellery, glancing over her shoulder', 2 / 3),
  champagne: p('champagne-tower', 'Champagne coupe tower glowing at a black-tie gala', 2 / 3),
  stringLights: p('string-light-couple', 'Couple embracing beneath string lights in a candlelit courtyard', 2 / 3),
  mandap: p('marigold-mandap', 'Mandap draped in marigold and jasmine garlands, lit by brass lamps and candles', 2 / 3),
  banquet: p('banquet-table-detail', 'Banquet table set with ivory roses, gold cutlery and tapered candles', 2 / 3),
  beachReception: p('beach-reception-bluehour', 'Candlelit beachfront reception tables at blue hour', 16 / 9),
  fireRitual: p('wedding-fire-ritual', 'Couple seated beside the sacred fire during a wedding ritual', 2 / 3),
  floralArch: p('floral-arch-aisle', 'Illuminated floral arches lining an aisle in a dark reception hall', 3 / 2),
  seaside: p('seaside-ceremony', 'Seaside wedding ceremony set beneath a floral arch', 3 / 2),
  chandelier: p('chandelier-dinner-hall', 'Ballroom with crystal chandeliers styled for a reception dinner', 3 / 2),
  hands: p('indian-wedding-hands', 'Hands of a bride and groom joined during a wedding ritual', 3 / 2),
  launch: p('product-launch-stage', 'Illuminated arch on a product launch stage', 3 / 2),
  chrysanthemum: p('chrysanthemum-hall', 'Hall hung with glowing chrysanthemum installations', 3 / 2),
  rooftop: p('rooftop-dinner-party', 'Friends toasting at a candlelit rooftop dinner', 3 / 2),
  headTable: p('candlelit-head-table', 'Candlelit head table with florals and gold accents', 3 / 2),
  conference: p('ballroom-conference', 'Delegates facing a conference stage with an LED screen', 3 / 2),
  birthday: p('heritage-birthday', 'Birthday cake and candles in a heritage courtyard', 3 / 2),
  keynote: p('corporate-keynote', 'Speaker on stage at a corporate keynote', 16 / 9),
  shore: p('couple-ocean-shore', 'Couple in wedding attire walking along the shore', 3 / 2),
  tent: p('wedding-tent-banquet', 'Wedding banquet under a lantern-lit tent', 3 / 2),
} as const;

/**
 * Uploaded files are absolute API URLs (http://api/uploads/…). Next proxies /uploads,
 * so use the same-origin path — required for WebGL textures (no CORS) and cheaper.
 */
export function sameOrigin(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname.startsWith('/uploads/') ? u.pathname : url;
  } catch {
    return url;
  }
}
