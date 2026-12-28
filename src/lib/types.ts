export type Coordinates = { lng: number; lat: number };

export type Place = Coordinates & {
  id: string;
  name: string;
  kind: 'landmark' | 'custom' | 'secondary';
  category?: string;
};

export type Memory = {
  id: string;
  placeId: string;
  text: string;
  /** Optional date with the precision actually remembered (YYYY, YYYY-MM, YYYY-MM-DD). */
  eventDate?: string;
  createdAt: string;
  updatedAt: string;
};

/** Photo bytes live in a separate table so M1 memories remain untouched. */
export type MemoryPhoto = {
  id: string;
  memoryId: string;
  data: Blob;
  name: string;
  order: number;
  createdAt: string;
};

export type MapMode = 'memories' | 'explore' | 'wishlist';
export type Tab = 'map' | 'capsule';

/** Visiting without writing a memory is a valid exploration check-in. */
export type PlaceVisit = { placeId: string; firstDate?: string; lastDate?: string; visited?: boolean; updatedAt: string };
