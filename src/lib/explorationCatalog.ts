import type { Place, Coordinates } from './types';
import { LANDMARKS } from './places';
import { classifyLocation } from './placeCategories';

/** Fixed affiliate labels use OSM mapped footprints, not address geocodes. */
export const AFFILIATES: Place[] = [
  { id: 'western-huron-main', name: 'Huron University College', lat: 43.00871, lng: -81.27837, kind: 'secondary', category: 'Campus spot' },
  { id: 'western-brescia-main', name: 'Brescia (Main Building)', lat: 43.00321, lng: -81.28191, kind: 'secondary', category: 'Campus spot' },
  { id: 'western-kings-main', name: "King's University College", lat: 43.01161, lng: -81.25698, kind: 'secondary', category: 'Campus spot' },
];
export const ICONIC_EATERIES: Place[] = [
  { id: 'western-grad-club', name: 'The Grad Club', lat: 43.010308, lng: -81.274275, kind: 'secondary', category: 'Campus eatery' },
  { id: 'western-lucys', name: "Lucy's Grab & Go", lat: 43.007965, lng: -81.274369, kind: 'secondary', category: 'Campus eatery' },
  { id: 'western-spoke', name: 'The Spoke', lat: 43.00876, lng: -81.27618, kind: 'secondary', category: 'Campus eatery' },
  { id: 'western-wave', name: 'The Wave', lat: 43.00887, lng: -81.27612, kind: 'secondary', category: 'Campus eatery' },
];
/** Bundled named places remain pinnable even when the basemap or Overpass omits
 * their labels. Coordinates are map references, not navigation entrances.
 * Taylor Library sits at the northern end of Natural Sciences Centre;
 * Beryl Ivey Garden is between University College and Lawson Hall.
 */
export const RELIABLE_NAMED_PLACES: Place[] = [
  { id:'western-taylor-library', name:'Taylor Library', lat:43.01111, lng:-81.27361, kind:'secondary', category:'Library' },
  { id:'western-beryl-ivey-garden', name:'Beryl Ivey Garden', lat:43.00847, lng:-81.27359, kind:'secondary', category:'Campus spot' },
  { id:'western-mcintosh', name:'McIntosh Art Gallery', lat:43.0096205, lng:-81.2733177, kind:'secondary', category:'Campus spot' },
  { id:'western-janes-courtyard', name:"Jane’s Courtyard", lat:43.01083, lng:-81.27241, kind:'secondary', category:'Campus spot' },
];
export const ALWAYS_PIN_NAMED_IDS = new Set(RELIABLE_NAMED_PLACES.map(place => place.id));
export const CULTURAL_DESTINATIONS: Place[] = [
  {id: 'western-cronyn', name: 'Cronyn Observatory', lat: 43.005583, lng: -81.275236, kind: 'secondary', category: 'Campus spot'},
];
export const FEATURED_PIN_PLACES: Place[] = [...AFFILIATES, ...ICONIC_EATERIES, ...CULTURAL_DESTINATIONS];
export const FEATURED_PIN_IDS = new Set(FEATURED_PIN_PLACES.map(place => place.id));
export const PERMANENT_PLACES = [...LANDMARKS, ...FEATURED_PIN_PLACES, ...RELIABLE_NAMED_PLACES];

const excludedWords = /\b(fowler\s+kennedy|sports\s+medicine|parking|parkade|car\s+park|garage|bus\s+stop|bus\s+station|transit\s+stop|shuttle\s+stop|bus\s+terminal|road|street|avenue|drive|highway|lane)\b/i;
const excludedCampusAffiliates = /\b(kings?|king’s|huron|brescia)\b/i;
const westernResidence = /\b(ontario|essex|elgin|delaware|perth|lambton|london|medway|sydenham|saugeen[\s-]?maitland|clare|bayfield|alumni)\s+hall\b/i;
const nonWesternResidence = /\b(dorm(?:itory)?|residence|townhouses?|student\s+housing|alumni\s+court|brough\s+house|south\s+hall|hellmuth\s+hall|burnlea\s+hall|labatt\s+hall|lenardon\s+hall)\b/i;
const iconicEateries = /\b(grad(?:uate)?\s*club|lucy'?s|the\s+spoke|the\s+wave)\b/i;
export function isExploreEligible(place: Pick<Place,'name'|'category'> & { tags?: Record<string,string> }): boolean {
  const name = place.name.trim();
  if (name.length < 3 || excludedWords.test(name)) return false;
  // Middlesex College is a building containing The Grad Club, not a separate
  // student destination to surface alongside it in discovery.
  if (/^middlesex college$/i.test(name)) return false;
  if (/^(?:the )?(?:allyn (?:&|and) betty )?taylor library$/i.test(name)) return true;
  if ([...AFFILIATES, ...ICONIC_EATERIES].some(p => simplified(p.name) === simplified(name))) return true;
  // Keep only the three named affiliate destinations, not their subsidiary buildings/residences.
  if (excludedCampusAffiliates.test(name)) return false;
  if (iconicEateries.test(name)) return true;
  const category = classifyLocation(name, place.tags || { amenity: place.category || '' });
  if (category !== 'Campus spot') return false;
  const tags = place.tags || {};
  if (['parking', 'bus_stop', 'bus_station', 'restaurant', 'cafe', 'fast_food', 'pub', 'bar', 'food_court'].includes(tags.amenity)) return false;
  if (tags.highway || tags.railway) return false;
  if (['commercial','retail','residential','apartments','house','detached','garage'].includes(tags.building)) return false;
  if (tags.tourism === 'hotel' || tags.shop) return false;
  if (nonWesternResidence.test(name) && !westernResidence.test(name)) return false;
  return true;
}
export function simplified(value: string) { return value.toLowerCase().replace(/[^a-z0-9]/g, ''); }
export function distance(a: Coordinates, b: Coordinates) {
  return Math.hypot((a.lat-b.lat)*111200,(a.lng-b.lng)*111200*Math.cos(a.lat*Math.PI/180));
}
export function dedupePlaces(items: Place[]): Place[] {
  const result: Place[] = [];
  for (const item of items) {
    // Never merge two distinct user-dropped custom pins simply because they
    // were given the same default name on the same path or courtyard.
    if (!result.some(p => p.id === item.id || (p.kind !== 'custom' && item.kind !== 'custom' && simplified(p.name) === simplified(item.name) && distance(p,item) < 160))) result.push(item);
  }
  return result;
}
export function campusZone(lat: number, lng: number) {
  const main = lat >= 42.995 && lat <= 43.02 && lng >= -81.299 && lng <= -81.263;
  const kings = lat >= 43.008 && lat <= 43.017 && lng >= -81.261 && lng <= -81.251;
  return main || kings;
}
const CACHE_KEY = 'campus-capsule.osm-explore-v1';
const CACHE_AGE = 7 * 24 * 60 * 60 * 1000;
/** Public Overpass is only used for optional low-volume prototype catalogue discovery.
 * Fallback: always available local landmarks and affiliate places. Cache a week.
 * It must be replaced by a static prebuilt catalogue before public campus rollout.
 */
export async function fetchCampusCatalogue(signal?: AbortSignal): Promise<Place[]> {
  try {
    const saved = localStorage.getItem(CACHE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as { at:number; places:Place[] };
      if (Date.now()-parsed.at < CACHE_AGE && Array.isArray(parsed.places)) return parsed.places;
    }
  } catch { /* private browsing / local storage disabled */ }
  const bounds = '(42.995,-81.300,43.020,-81.250)';
  const statement = `[out:json][timeout:22];(nwr["name"]["building"]${bounds};nwr["name"]["amenity"~"^(university|college|library|community_centre|theatre|arts_centre|place_of_worship|restaurant|cafe|pub|bar|fast_food|food_court)$"]${bounds};nwr["name"]["leisure"~"^(park|garden|sports_centre|stadium|pitch|playground)$"]${bounds};nwr["name"]["tourism"~"^(museum|gallery|attraction)$"]${bounds};);out center tags;`;
  const response = await fetch(`https://overpass.kumi.systems/api/interpreter?data=${encodeURIComponent(statement)}`, { signal });
  if (!response.ok) throw new Error(`Map catalogue unavailable: ${response.status}`);
  const data: { elements?: Array<{type:string;id:number;lat?:number;lon?:number;center?:{lat:number;lon:number};tags?:Record<string,string>}> } = await response.json();
  if (!Array.isArray(data.elements)) throw new Error('Unexpected map catalogue');
  const places = data.elements.flatMap((item): Place[] => {
    const lat = item.lat ?? item.center?.lat;
    const lng = item.lon ?? item.center?.lon;
    const name = item.tags?.name?.trim();
    if (!name || lat === undefined || lng === undefined || !campusZone(lat,lng)) return [];
    if (!isExploreEligible({name, tags:item.tags})) return [];
    // King's/Huron/Brescia sub-buildings, including residence halls, aren't suggestions.
    if (lng > -81.263 && !/^king'?s university college$/i.test(name)) return [];
    return [{ id:`western-osm-${item.type}-${item.id}`, name, lat, lng, kind:'secondary', category:'Campus spot' }];
  });
  const result = dedupePlaces([...PERMANENT_PLACES, ...places]);
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), places:result })); } catch { /* optional cache */ }
  return result;
}
