/**
 * M5.7 – optional editorial ideas for selected curated destinations.
 * No checklist state, progress tracking or database changes. An experience can
 * already be recorded as an ordinary memory at its place.
 *
 * Easy-to-edit content: add, remove or revise individual strings below.
 * Blank/absent entries mean no suggestions; especially for residences, that's
 * intentional. Event schedules, public access and hours may change.
 */
export const SUGGESTED_ACTIVITIES: Readonly<Record<string, readonly string[]>> = {
  'western-uc': [
    'Find the stained-glass classroom on the third floor.',
  ],
  'western-uc-hill': [
    'Have a picnic on the hill when the weather is nice.',
    'Take graduation photos with University College in the background.',
  ],
  'western-concrete-beach': ['Catch a silent disco or student event when one is happening.'],
  'western-ucc': ['Browse the club fair.', 'Stop by the poster sale.'],
  'western-spoke': ['Join a trivia night.', 'Try the classic bagelwich.'],
  'western-wave': ['Find a cozy table for a study session.'],
  'western-mckellar-theatre': ['Catch a USC movie night when screenings are scheduled.'],
  'western-alumni': ['See if you can find the connection toward Thames Hall.'],
  'western-alumni-stadium': [
    'Cheer on the Mustangs at a football game.',
    'Stop by the food trucks during Homecoming, when they’re set up.',
  ],
  'western-cronyn': ['Look through a telescope at a public observing night.'],
  'western-mcintosh': ['See an exhibition or stop by a gallery opening.'],
  'western-ivey': ['Take a new headshot while you’re dressed up.'],
  'western-recreation': ['Try a group fitness class or join an intramural team.'],
  'western-grad-club': ['Catch an open mic night.'],
  'western-einsteins': ['Take a matcha break between classes.'],
  'western-weldon': ['Try studying in the mezzanine.'],
  'western-taylor-library': ['Claim a cubicle on a lower floor for a focused study session.'],
  'western-talbot': [
    'Study near the music practice spaces and catch a little live music in passing.',
    'Spend an afternoon in the Music Library on the second floor.',
    'Attend a student concert or recital at Paul Davenport Theatre.',
  ],
  'western-music': ['Check the music events calendar for a student performance.'],
  'western-thames': ['Follow the hallways and see which building you end up in.'],
  'western-schmeichel': [
    'Find a sunny study spot by the windows.',
    'Take a look at the entrepreneurship and maker spaces when they’re open.',
  ],
  'western-bud-johnston': ['Book time on a Bloomberg terminal if you’re curious about financial markets.'],
  'western-beryl-ivey-garden': ['Bring lunch and enjoy a little time outside.'],
  'western-janes-courtyard': ['Have one of those long conversations with a friend.'],
  'western-university-bridge': ['Take a photo looking toward UC Hill and University College.'],
  'western-huron-main': ['Try a study session in Huron’s library.'],
  'western-kings-main': ['Explore the Cardinal Carter Library.'],
  'western-stevenson': ['Take a wrong turn on purpose and explore the connected hallways.'],
  'western-lawson': ['Explore the connecting hallways—you may emerge somewhere unexpected.'],
  'western-brescia-main': ['Look for the paths and green space around the former Brescia campus.'],
  'western-law-library': ['Enjoy a truly quiet study session in the old-world Law Library.'],
  'western-biology-geology': ['Look for the nearby greenhouses and garden spaces.'],
  'western-tropical-house': ['Visit the Tropical House and its collection of plants during public visiting hours.'],
  'western-mustang-lounge': ['Find a seat upstairs for a change of study scenery.'],
};

export function suggestedActivitiesFor(placeId: string): readonly string[] {
  return SUGGESTED_ACTIVITIES[placeId] ?? [];
}
