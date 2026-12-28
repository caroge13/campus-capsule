import type { Coordinates } from './types';

export type WalkingRoute = {
  coordinates: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  instructions: string[];
};

/** Valhalla's pedestrian demo emits encoded polyline6 geometry. */
export function decodePolyline6(encoded: string): [number, number][] {
  let index = 0;
  let lat = 0;
  let lng = 0;
  const coordinates: [number, number][] = [];
  function nextDelta(): number {
    let value = 0;
    let shift = 0;
    while (index < encoded.length) {
      const byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) throw new Error('Routing service returned an invalid path.');
      value += (byte & 31) * 2 ** shift;
      if (byte < 32) return value % 2 ? -(value + 1) / 2 : value / 2;
      shift += 5;
      if (shift > 50) throw new Error('Routing service returned an invalid path.');
    }
    throw new Error('Routing service returned an incomplete path.');
  }
  while (index < encoded.length) {
    lat += nextDelta();
    lng += nextDelta();
    coordinates.push([lng / 1_000_000, lat / 1_000_000]);
  }
  return coordinates;
}

function validCoordinates(point: Coordinates): boolean {
  return Number.isFinite(point.lat) && Number.isFinite(point.lng) &&
    point.lat >= -90 && point.lat <= 90 && point.lng >= -180 && point.lng <= 180;
}

/** Keyless public Valhalla demo for LOW-VOLUME LOCAL PROTOTYPING ONLY.
 * Before public launch, switch to a contracted/self-hosted routing provider.
 * No fabricated straight-line walking routes are ever returned as a fallback.
 */
export async function getWalkingRoute(from: Coordinates, to: Coordinates, signal?: AbortSignal): Promise<WalkingRoute> {
  if (!validCoordinates(from) || !validCoordinates(to)) throw new Error('Choose a valid start and destination.');
  const json = JSON.stringify({
    locations: [{ lat: from.lat, lon: from.lng }, { lat: to.lat, lon: to.lng }],
    costing: 'pedestrian',
    units: 'kilometers',
    shape_format: 'polyline6',
    directions_options: { language: 'en-US', units: 'kilometers' },
  });
  const baseUrl = import.meta.env.VITE_VALHALLA_URL || 'https://valhalla1.openstreetmap.de';
  const url = `${baseUrl.replace(/\/$/, '')}/route?json=${encodeURIComponent(json)}`;
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = window.setTimeout(abort, 16000);
  try {
    if (signal?.aborted) controller.abort();
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(response.status === 429 ? 'The walking route service is busy. Try again shortly.' : 'Walking directions are unavailable right now. Try again later.');
    const data: unknown = await response.json();
    const result = data as {
      trip?: {
        status?: number;
        summary?: { length?: number; time?: number };
        legs?: Array<{ shape?: string; maneuvers?: Array<{ instruction?: string }> }>;
      };
    };
    const trip = result?.trip;
    const encoded = trip?.legs?.[0]?.shape;
    if (trip?.status !== 0 || typeof encoded !== 'string' || !trip.summary) {
      throw new Error('No walking route was found for these points. Try another start.');
    }
    const coordinates = decodePolyline6(encoded);
    if (coordinates.length < 2 || !coordinates.every(([lng, lat]) => validCoordinates({ lng, lat }))) {
      throw new Error('Walking directions could not be drawn.');
    }
    return {
      coordinates,
      distanceMeters: Math.round((trip.summary.length ?? 0) * 1000),
      durationSeconds: Math.round(trip.summary.time ?? 0),
      instructions: (trip.legs || []).flatMap(leg => (leg.maneuvers || [])
        .map(maneuver => maneuver.instruction?.trim() || '').filter(Boolean)),
    };
  } catch (reason) {
    if (controller.signal.aborted && !signal?.aborted) throw new Error('The routing service took too long. Please retry.');
    if (reason instanceof Error && reason.message === 'Failed to fetch') throw new Error('The routing service could not be reached. Check your connection and retry.');
    throw reason;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export function walkingTime(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min walk`;
}
export function walkingDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
}
