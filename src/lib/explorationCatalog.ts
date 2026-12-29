import type { Place, Coordinates } from './types';
import { LANDMARKS } from './places';

/**
 * M5.7: the editorial campus catalogue. Only locations explicitly listed here
 * or in LANDMARKS appear in Explore Campus. This list is deliberately local and
 * does not depend on public Overpass availability, tile-label discovery or a
 * browser cache. Locations outside this list still work for search, wishlist
 * saves, custom pins and memories.
 *
 * New pin positions are starting points for the creator's visual map QA.
 * Building positions were cross-checked where possible against Western's
 * Facilities Management building directory; indoor venues, courtyards and
 * entrances still require manual review.
 * Keep existing IDs unchanged: they can be referenced by stored memories.
 */
const place = (id: string, name: string, lat: number, lng: number, category: string): Place => ({
  id: `western-${id}`, name, lat, lng, category, kind: 'secondary',
});

const CURATED_ADDITIONS: Place[] = [
  // Western traditions and landmarks
  place('uc-hill', 'UC Hill', 43.00807, -81.27330, 'Campus spot'),
  place('concrete-beach', 'Concrete Beach', 43.00853, -81.27588, 'Campus spot'),
  place('alumni-stadium', 'Western Alumni Stadium', 43.00104, -81.27357, 'Campus life'),
  place('university-bridge', 'University Bridge', 43.00722, -81.26864, 'Campus spot'),

  // Student food, gathering places, theatres and experiences
  place('grad-club', 'The Grad Club', 43.010308, -81.274275, 'Campus eatery'),
  place('lucys', "Lucy's Grab & Go", 43.007965, -81.274369, 'Campus eatery'),
  place('spoke', 'The Spoke', 43.00876, -81.27618, 'Campus eatery'),
  place('wave', 'The Wave', 43.00887, -81.27612, 'Campus eatery'),
  place('mckellar-theatre', 'McKellar Theatre', 43.00868, -81.27636, 'Arts'),
  place('mustang-lounge', 'Mustang Lounge', 43.00881, -81.27636, 'Student life'),
  place('einsteins', "Einstein’s Café", 43.01088, -81.27346, 'Campus eatery'),
  place('cronyn', 'Cronyn Observatory', 43.005583, -81.275236, 'Campus spot'),
  place('mcintosh', 'McIntosh Art Gallery', 43.0096205, -81.2733177, 'Campus spot'),

  // Libraries, gardens and hidden corners
  place('taylor-library', 'Taylor Library', 43.01111, -81.27361, 'Library'),
  place('beryl-ivey-garden', 'Beryl Ivey Garden', 43.00847, -81.27359, 'Campus spot'),
  place('janes-courtyard', 'Jane’s Courtyard', 43.01083, -81.27241, 'Campus spot'),
  place('schmeichel', 'Schmeichel Building', 43.00813, -81.27733, 'Academic'),
  place('bud-johnston', 'C.B. “Bud” Johnston Library', 43.00452, -81.27755, 'Library'),
  place('law-library', 'John & Dotsa Bitove Family Law Library', 43.006465, -81.275997, 'Library'),
  place('tropical-house', 'Western Tropical Greenhouse', 43.011002, -81.271458, 'Campus spot'),

  // Distinct buildings and communities approved by the creator
  place('huron-main', 'Huron University', 43.00871, -81.27837, 'Campus spot'),
  // Historic ID retained despite the 2024 Brescia integration.
  place('brescia-main', 'Former Brescia Campus', 43.00321, -81.28191, 'Campus spot'),
  place('kings-main', 'King’s University College', 43.01161, -81.25698, 'Campus spot'),
  place('natural-sciences', 'Natural Sciences Centre', 43.010651, -81.272983, 'Academic'),
  place('spencer-engineering', 'Spencer Engineering Building', 43.005708, -81.275962, 'Academic'),
  place('biology-geology', 'Biological & Geological Sciences Building', 43.011078, -81.272489, 'Academic'),
  // Middlesex was previously hidden because Grad Club shares its building;
  // the creator explicitly chose both for the curated list.

  // All twelve Western residence communities (not all are activity destinations)
  place('ontario-hall', 'Ontario Hall', 43.001000, -81.279319, 'Residence'),
  place('saugeen-maitland', 'Saugeen-Maitland Hall', 43.011483, -81.279085, 'Residence'),
  place('delaware-hall', 'Delaware Hall', 43.00869, -81.26896, 'Residence'),
  place('medway-sydenham', 'Medway-Sydenham Hall', 43.00819, -81.26442, 'Residence'),
  place('elgin-hall', 'Elgin Hall', 43.008701, -81.263827, 'Residence'),
  place('essex-hall', 'Essex Hall', 43.001335, -81.275583, 'Residence'),
  place('perth-hall', 'Perth Hall', 43.000131, -81.276879, 'Residence'),
  place('london-hall', 'London Hall', 43.000604, -81.275847, 'Residence'),
  place('bayfield-hall', 'Bayfield Hall', 43.012957, -81.278961, 'Residence'),
  place('lambton-hall', 'Lambton Hall', 43.013670, -81.277484, 'Residence'),
  place('clare-hall', 'Clare Hall', 42.999169, -81.278042, 'Residence'),
  place('alumni-house', 'Alumni House', 43.00782, -81.26472, 'Residence'),
];

// Retain legacy stable IDs from M5.6C.1 for ALL previously bundled locations.
// In particular, Middlesex College is now included at the user's request.
export const PERMANENT_PLACES: Place[] = [...LANDMARKS, ...CURATED_ADDITIONS];
export const CURATED_PLACE_IDS = new Set(PERMANENT_PLACES.map(item => item.id));

/** Hero places need better visibility at medium zoom; the full catalogue is
 * individually selectable once zoomed in. Detailed zoom collision handling is
 * owned by MapCanvas, not this content layer.
 */
const FEATURED_IDS = new Set([
  'western-uc', 'western-uc-hill', 'western-ucc', 'western-spoke',
  'western-cronyn', 'western-ontario-hall', 'western-alumni-stadium',
  'western-tropical-house', 'western-mcintosh', 'western-grad-club',
  'western-mustang-lounge', 'western-brescia-main', 'western-huron-main', 'western-kings-main',
]);
export const FEATURED_PIN_PLACES = PERMANENT_PLACES.filter(item => FEATURED_IDS.has(item.id));
export const FEATURED_PIN_IDS = new Set(FEATURED_PIN_PLACES.map(item => item.id));

/** Named places bundled for consistent marker visibility without live POI data. */
export const RELIABLE_NAMED_PLACES = PERMANENT_PLACES.filter(item => [
  'western-taylor-library', 'western-beryl-ivey-garden',
  'western-mcintosh', 'western-janes-courtyard', 'western-ontario-hall',
  'western-mckellar-theatre', 'western-mustang-lounge',
].includes(item.id));
export const ALWAYS_PIN_NAMED_IDS = new Set(RELIABLE_NAMED_PLACES.map(item => item.id));

/** Discovery is deliberately editorial. Basemap labels are not recommendations. */
export function isExploreEligible(item: Pick<Place, 'id'>): boolean {
  return CURATED_PLACE_IDS.has(item.id);
}

export function simplified(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}
export function distance(a: Coordinates, b: Coordinates) {
  return Math.hypot((a.lat-b.lat)*111200,(a.lng-b.lng)*111200*Math.cos(a.lat*Math.PI/180));
}
export function dedupePlaces(items: Place[]): Place[] {
  const result: Place[] = [];
  for (const item of items) {
    // Never merge distinct custom pins, even if users give them the same name.
    // Nearby buildings/venues with different names also remain separate.
    if (!result.some(p => p.id === item.id || (p.kind !== 'custom' && item.kind !== 'custom' && simplified(p.name) === simplified(item.name) && distance(p,item) < 160))) result.push(item);
  }
  return result;
}
export function campusZone(lat: number, lng: number) {
  const main = lat >= 42.995 && lat <= 43.02 && lng >= -81.299 && lng <= -81.263;
  const kings = lat >= 43.008 && lat <= 43.017 && lng >= -81.261 && lng <= -81.251;
  return main || kings;
}
