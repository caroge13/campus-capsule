import type { Place } from './types';

/** Categories describe WHAT a place is, never whether it counts for exploration.
 * Personal pins stay Campus spot. We never ask users to classify their memories.
 */
export type PlaceCategory = 'Parking lot' | 'Bus stop' | 'Campus eatery' | 'Campus spot' | 'Library' | 'Residence' | 'Academic' | 'Arts' | 'Fitness' | 'Student life' | 'Campus life' | 'Campus icon';

const BUS = /\b(bus stop|bus station|transit stop|transit terminal|bus terminal|bus shelter|shuttle stop)\b/i;
const PARKING = /\b(parking(?: lot| garage| structure| area)?|car park|parkade)\b/i;
const EATERY = /\b(cafe|café|coffee(?: shop| house)?|food court|dining(?: hall| commons)?|cafeteria|restaurant|eatery|bistro|canteen|grill|pizzeria|bakery|tim hortons|starbucks|the spoke|the wave|pita pit|pizza pizza|subway)\b/i;

/** Prefer explicit OSM-ish feature metadata, then name keywords; otherwise be conservative. */
export function classifyLocation(name: string, properties?: Record<string, unknown> | null): PlaceCategory {
  const p = properties ?? {};
  const attribute = (...keys: string[]) => keys.map(k => typeof p[k] === 'string' ? String(p[k]).toLowerCase() : '').filter(Boolean);
  const tags = attribute('amenity', 'highway', 'public_transport', 'shop', 'class', 'subclass', 'type', 'kind');
  if (tags.some(x => ['bus_stop', 'bus_station', 'platform', 'bus', 'public_transport'].includes(x)) || BUS.test(name)) return 'Bus stop';
  if (tags.some(x => ['parking', 'parking_entrance', 'parking_space', 'car_park'].includes(x)) || PARKING.test(name)) return 'Parking lot';
  if (tags.some(x => ['cafe', 'restaurant', 'fast_food', 'food_court', 'bar', 'pub', 'bakery', 'ice_cream', 'canteen', 'food', 'food_and_drink', 'coffee', 'dining'].includes(x)) || EATERY.test(name)) return 'Campus eatery';
  return 'Campus spot';
}

export function categoryForPlace(place: Place): PlaceCategory {
  if (place.kind === 'custom') return 'Campus spot';
  // Trust the editorial category for curated locations, and keep old POI
  // categories compatible without a destructive IndexedDB migration.
  if (place.category && ['Parking lot', 'Bus stop', 'Campus eatery', 'Library', 'Residence', 'Academic', 'Arts', 'Fitness', 'Student life', 'Campus life', 'Campus icon'].includes(place.category)) return place.category as PlaceCategory;
  return classifyLocation(place.name);
}
