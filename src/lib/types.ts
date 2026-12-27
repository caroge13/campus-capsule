export type Coordinates = { lng: number; lat: number };

export type Place = Coordinates & {
  id: string;
  name: string;
  kind: 'landmark' | 'custom';
  category?: string;
};

export type Memory = {
  id: string;
  placeId: string;
  text: string;
  /** Optional memory date with remembered precision (YYYY, YYYY-MM, YYYY-MM-DD). */
  eventDate?: string;
  createdAt: string;
  updatedAt: string;
};

export type MapMode = 'memories' | 'explore';
export type Tab = 'map' | 'capsule';
