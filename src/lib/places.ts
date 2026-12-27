import type { Place } from './types';

// Initial Western University landmark sample. Add/verify more in M2/M3.
// Source: Western University Facilities Management building info, except:
// University College (Wikipedia coordinates, because the facilities page's coordinate is inconsistent)
// and D.B. Weldon Library (OpenStreetMap data as surfaced by Mapcarta).
export const WESTERN: { name: string; center: [number, number]; bounds: [[number, number], [number, number]] } = {
  name: 'Western University',
  center: [-81.2745, 43.0084],
  bounds: [[-81.304, 42.993], [-81.253, 43.023]],
};

const landmark = (id: string, name: string, lat: number, lng: number, category: string): Place => ({
  id: `western-${id}`, name, lat, lng, kind: 'landmark', category,
});

export const LANDMARKS: Place[] = [
  landmark('uc', 'University College', 43.0087, -81.2732, 'Campus icon'),
  landmark('weldon', 'D. B. Weldon Library', 43.00773, -81.27564, 'Library'),
  landmark('ucc', 'University Community Centre', 43.008777, -81.276184, 'Student life'),
  landmark('ssc', 'Social Science Centre', 43.009677, -81.275053, 'Academic'),
  landmark('ivey', 'Richard Ivey Building', 43.004425, -81.277252, 'Academic'),
  landmark('middlesex', 'Middlesex College', 43.010308, -81.274275, 'Academic'),
  landmark('somerville', 'Somerville House', 43.007965, -81.274369, 'Student life'),
  landmark('alumni', 'Alumni Hall', 43.006153, -81.274778, 'Campus life'),
  landmark('recreation', 'Western Student Recreation Centre', 43.003353, -81.27496, 'Fitness'),
  landmark('stevenson', 'Stevenson Hall', 43.009034, -81.273963, 'Academic'),
  landmark('music', 'Music Building', 43.006852, -81.271196, 'Arts'),
  landmark('ncb', 'North Campus Building', 43.010335, -81.269699, 'Academic'),
  landmark('talbot', 'Talbot College', 43.007818, -81.270229, 'Arts'),
  landmark('thames', 'Thames Hall', 43.007252, -81.274789, 'Campus life'),
  landmark('lawson', 'Lawson Hall', 43.008682, -81.274234, 'Academic'),
  landmark('physics', 'Physics & Astronomy Building', 43.009827, -81.272628, 'Academic'),
];
