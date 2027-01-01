import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import GuidedTour from './components/GuidedTour';
import AccountDialog from './components/AccountDialog';
import type { CloudSync } from './lib/cloudSync';
import CapsuleReveal from './components/CapsuleReveal';
import WelcomeScreen from './components/WelcomeScreen';
import { ALWAYS_PIN_NAMED_IDS, CURATED_PLACE_IDS, FEATURED_PIN_IDS, PERMANENT_PLACES, dedupePlaces, distance, simplified } from './lib/explorationCatalog';
import { suggestedActivitiesFor } from './lib/suggestedActivities';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft, ArrowRight, BookHeart, Check, Compass, MapPin,
  Plus, Search, Sparkles, Trash2, X, ImagePlus, Navigation2, LocateFixed, Footprints, ChevronDown, ChevronUp, RefreshCw, Archive, Star, Info, HelpCircle, MessageSquare, Copy,
} from 'lucide-react';
import MapCanvas from './components/MapCanvas';
import { BackupDialog } from './components/BackupDialog';
import type { ImportResult } from './lib/backup';
import { VisitDates } from './components/VisitDates';
import { getWalkingRoute, walkingDistance, walkingTime, type WalkingRoute } from './lib/routing';
import { WESTERN } from './lib/places';
import { MemoryPhotos, PhotoLightbox, usePhotoUrls } from './components/MemoryPhotos';
import { MAX_PHOTOS_PER_MEMORY, preparePhoto, type PreparedPhoto } from './lib/photos';
import { db, memoriesFor, shortDate } from './lib/db';
import { categoryForPlace } from './lib/placeCategories';
import type { Coordinates, MapMode, Memory, MemoryPhoto, Place, PlaceVisit, Tab } from './lib/types';
import { reconcileVisitedWishlist } from './lib/wishlist';
import { assignMagnets } from './lib/magnets';
import { supabase } from './lib/auth';
import { TOUR_STEP_COUNT } from './components/GuidedTour';

type Editor = { placeId?: string; coords?: Coordinates; memory?: Memory; returnTab?: Tab };
type MemoryDraft = { text: string; justVisited: boolean; date?: string; placeName?: string; newPhotos: PreparedPhoto[]; removedPhotoIds: string[] };
const photosFor = (memoryId: string, photos: MemoryPhoto[]) => photos.filter(photo => photo.memoryId === memoryId).sort((a, b) => a.order - b.order);

/** Selected starting points from the creator-approved M5.7 catalogue. */
const STARTER_PLACE_IDS = [
  'western-cronyn', 'western-spoke', 'western-uc', 'western-uc-hill',
  'western-ontario-hall', 'western-tropical-house', 'western-mustang-lounge',
  'western-grad-club',
] as const;

type UndoVisit = {
  placeId: string;
  previousVisit?: PlaceVisit;
  previousWish?: Place;
  createdCustomPlace: boolean;
};

/** Places discovered from basemap labels may have pre-upgrade IDs. Treat two
 * nearby records with the same name as the same place for wishlist actions. */
function sameCampusSpot(a: Place, b: Place) {
  return a.id === b.id || (a.kind !== 'custom' && b.kind !== 'custom' && simplified(a.name) === simplified(b.name) && distance(a,b) < 110);
}

function memoryCount(placeId: string, memories: Memory[]) {
  return memories.filter((memory) => memory.placeId === placeId).length;
}

/** Switching from a signed-in archive to guest requires a reload to select a
 * different IndexedDB. Skip the redundant second welcome screen just once. */
const SKIP_WELCOME_AFTER_SIGNOUT = (() => {
  try {
    const key = 'campus-capsule.enter-guest-map-after-signout.v1';
    if (sessionStorage.getItem(key) === 'yes') {
      sessionStorage.removeItem(key);
      return true;
    }
  } catch { /* no persistent storage available */ }
  return false;
})();

function todayDate() {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export default function App({ userEmail, userId, initialTourSeen, cloud, onGuest }: {
  userEmail: string | null;
  userId: string | null;
  initialTourSeen: boolean;
  cloud: CloudSync | null;
  onGuest: () => Promise<void>;
}) {
  const customPlaces = useLiveQuery(() => db.customPlaces.toArray(), [], []) ?? [];
  const memories = useLiveQuery(() => db.memories.toArray(), [], []) ?? [];
  const photos = useLiveQuery(() => db.photos.toArray(), [], []) ?? [];
  const visits = useLiveQuery(() => db.placeVisits.toArray(), [], []) ?? [];
  const wishPlaces = useLiveQuery(() => db.explorePlaces.toArray(), [], []) ?? [];
  const visitsByPlace = useMemo(() => new Map(visits.map(item => [item.placeId, item])), [visits]);
  // Keep legacy saved IDs and all user-created places. When a bundled place
  // has new editorial metadata (e.g. the former Brescia campus), display that
  // metadata without rewriting any IndexedDB record or changing its ID.
  const curatedById = useMemo(() => new Map<string, Place>(PERMANENT_PLACES.map(place => [place.id, place] as const)), []);
  // Full lookup retains historic saved places for existing memories and wishlist
  // entries. They are NOT automatically rendered as map pins.
  const places = useMemo(() => dedupePlaces([
    ...PERMANENT_PLACES,
    ...customPlaces.map(place => curatedById.get(place.id) ?? place),
    ...wishPlaces.map(place => curatedById.get(place.id) ?? place),
  ]), [customPlaces, wishPlaces, curatedById]);
  // Strict map/search whitelist: the 54 editorial locations plus pins the user
  // explicitly created (kind: custom). Legacy basemap discoveries and saved
  // non-curated POIs remain in IndexedDB but do not repopulate the map.
  const mapPlaces = useMemo(() => places.filter(place =>
    CURATED_PLACE_IDS.has(place.id) || place.kind === 'custom',
  ), [places]);
  const placeLookup = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const visitedIds = useMemo(() => new Set([...memories.map(memory => memory.placeId), ...visits.filter(visit => visit.visited).map(visit => visit.placeId)]), [memories, visits]);
  const visitedPlaces = useMemo(() => places.filter(p => visitedIds.has(p.id)), [places, visitedIds]);
  const isVisitedPlace = (place: Place) => visitedIds.has(place.id) || visitedPlaces.some(saved => sameCampusSpot(saved, place));
  const suggestedPlaces = useMemo(() => [...PERMANENT_PLACES].sort((a,b)=>a.name.localeCompare(b.name)), []);
  const visitedLandmarks = suggestedPlaces.filter(isVisitedPlace).length;
  // Hide any pre-upgrade starred places which were already visited, even while
  // the one-time IndexedDB cleanup is still running.
  const activeWishes = useMemo(() => wishPlaces.filter(place =>
    (CURATED_PLACE_IDS.has(place.id) || place.kind === 'custom') &&
    !visitedIds.has(place.id) && !visitedPlaces.some(saved => sameCampusSpot(saved, place))
  ), [wishPlaces, visitedIds, visitedPlaces]);
  const wishIds = useMemo(() => new Set(activeWishes.map(p => p.id)), [activeWishes]);
  const isWishSaved = (place: Place) => activeWishes.some(saved => sameCampusSpot(saved, place));
  const starterPlaces = useMemo(() => STARTER_PLACE_IDS
    .map(id => suggestedPlaces.find(place => place.id === id))
    .filter((place): place is Place => !!place && !isVisitedPlace(place)), [suggestedPlaces, visitedPlaces, visitedIds]);
  useEffect(() => { void reconcileVisitedWishlist().catch(() => {
    // Best effort; no data is discarded if browser storage is unavailable.
  }); }, []);
  const unvisitedLandmarks = useMemo(() => suggestedPlaces.filter(p=>!isVisitedPlace(p)), [suggestedPlaces, visitedPlaces, visitedIds]);
  const otherExplorePlaces = useMemo(() => unvisitedLandmarks.filter(place => !STARTER_PLACE_IDS.some(id => id === place.id)), [unvisitedLandmarks]);
  const [addingExploreOnMap, setAddingExploreOnMap] = useState(false);
  const [pendingExploreName, setPendingExploreName] = useState('');
  const [newExploreCoords, setNewExploreCoords] = useState<Coordinates|null>(null);
  const [exploreNameDraft, setExploreNameDraft] = useState('');
  const [capsuleVisit, setCapsuleVisit] = useState(0);


  // A fresh navigation/refresh opens on the centred welcome cover. Switching tabs
  // does not replay it; returning here from the map is always optional.
  const [welcomeOpen, setWelcomeOpen] = useState(!SKIP_WELCOME_AFTER_SIGNOUT);
  const [welcomeAccount, setWelcomeAccount] = useState(false);
  const [tab, setTab] = useState<Tab>('map');
  const [mapMode, setMapMode] = useState<MapMode>('memories');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  // Only list-driven zooms should return to the default overview on dismissal.
  // Ordinary pin taps, searches and manual camera movements retain their view.
  const selectedFromListRef = useRef(false);
  const [overviewRequest, setOverviewRequest] = useState(0);
  const [inspectedPlaceId, setInspectedPlaceId] = useState<string | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [placing, setPlacing] = useState(false);
  const [query, setQuery] = useState('');
  const [focusTarget, setFocusTarget] = useState<Coordinates | null>(null);
  const [showExploreList, setShowExploreList] = useState(true);
  const showWishlist = mapMode === 'wishlist';
  const [wishlistPanelOpen, setWishlistPanelOpen] = useState(true);
  const [undoWishlist, setUndoWishlist] = useState<Place | null>(null);
  useEffect(() => {
    if (!undoWishlist) return;
    const timer = window.setTimeout(() => setUndoWishlist(null), 6500);
    return () => window.clearTimeout(timer);
  }, [undoWishlist]);
  const [starFeedback, setStarFeedback] = useState<{id:string;added:boolean}|null>(null);
  useEffect(() => { if (!starFeedback) return; const timer = window.setTimeout(() => setStarFeedback(null), 2300); return () => window.clearTimeout(timer); }, [starFeedback]);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackPlace, setFeedbackPlace] = useState('');
  const [feedbackKind, setFeedbackKind] = useState<'feedback'|'location'>('feedback');
  const [showFeedback, setShowFeedback] = useState(false);
  // Guest completion stays browser-local. Google accounts get their own key,
  // and Supabase user_metadata carries completion to a different device.
  const tutorialKey = userId
    ? `campus-capsule.walkthrough-v1.user.${userId}`
    : 'campus-capsule.walkthrough-v1';
  const [tutorialStep, setTutorialStep] = useState<number | null>(() => {
    try {
      return initialTourSeen || localStorage.getItem(tutorialKey) === 'done' ? null : 0;
    } catch { return initialTourSeen ? null : 0; }
  });
  const closeTutorial = () => {
    setTutorialStep(null);
    try { localStorage.setItem(tutorialKey, 'done'); } catch { /* optional */ }
    if (userId && supabase) {
      void supabase.auth.updateUser({ data: { campus_capsule_walkthrough_v1: true } })
        .then(({ error: updateError }) => {
          if (updateError) console.warn('Could not save walkthrough completion across devices.', updateError);
        });
    }
  };
  const replayTutorial = () => { setTab('map'); setAboutOpen(false); setTutorialStep(0); };
  const feedbackLink = import.meta.env.VITE_FEEDBACK_URL as string | undefined;
  const copyFeedback = async () => {
    const body = `${feedbackKind === 'location' ? 'Suggested campus spot' : 'Campus Capsule feedback'}\n${feedbackPlace.trim() ? `Location: ${feedbackPlace.trim()}\n` : ''}${feedbackText.trim()}`;
    try { await navigator.clipboard.writeText(body); setToast('Copied! Paste into your feedback form or message.'); }
    catch { setToast('Copy unavailable. Please select the text manually.'); }
  };
  const [routeTargetId, setRouteTargetId] = useState<string | null>(null);
  const [routeStart, setRouteStart] = useState<Coordinates | null>(null);
  const [routeFromGps, setRouteFromGps] = useState(false);
  const [liveGps, setLiveGps] = useState<Coordinates | null>(null);
  const [choosingStart, setChoosingStart] = useState(false);
  const [routeResult, setRouteResult] = useState<WalkingRoute | null>(null);
  const [routeBusy, setRouteBusy] = useState(false);
  const [routeRequestVersion, setRouteRequestVersion] = useState(0);
  const [routeError, setRouteError] = useState('');
  const routeTarget = routeTargetId ? places.find(place => place.id === routeTargetId) : undefined;

  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [undoVisit, setUndoVisit] = useState<UndoVisit | null>(null);
  const [recentVisitId, setRecentVisitId] = useState<string | null>(null);
  useEffect(() => {
    if (!recentVisitId) return;
    const timer = window.setTimeout(() => setRecentVisitId(null), 1000);
    return () => window.clearTimeout(timer);
  }, [recentVisitId]);
  useEffect(() => {
    if (!undoVisit) return;
    const timeout = window.setTimeout(() => setUndoVisit(null), 6500);
    return () => window.clearTimeout(timeout);
  }, [undoVisit]);
  const [backupOpen, setBackupOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ photos: MemoryPhoto[]; index: number } | null>(null);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 2600); return () => window.clearTimeout(timer); }, [toast]);

  const matchedPlaces = query.trim()
    ? mapPlaces.filter(place => place.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 7)
    : [];
  const addToExplore = async (place: Place) => {
    if (isVisitedPlace(place)) {
      setToast('Already visited! This place is checked off ✓');
      return;
    }
    try {
      let removed = false;
      await db.transaction('rw', db.explorePlaces, db.customPlaces, async () => {
        const existing = activeWishes.find(saved => sameCampusSpot(saved, place));
        if (existing) {
          await db.explorePlaces.delete(existing.id);
          removed = true;
          return;
        }
        if (place.kind !== 'landmark' && !customPlaces.some(saved => saved.id === place.id)) await db.customPlaces.put(place);
        await db.explorePlaces.put(place);
      });
      setStarFeedback({id: place.id, added: !removed});
      setToast(removed ? 'Removed from Places I Want to Visit' : 'Starred! Added to Places I Want to Visit ★');
    } catch { setToast('Could not update your list.'); }
  };
  /** Removing a saved place is reversible for 6.5 seconds; it never deletes
   * memories, check-ins, or the underlying user-created location. */
  const removeWishWithUndo = async (place: Place) => {
    try {
      await db.explorePlaces.delete(place.id);
      setUndoWishlist(place);
    } catch { setToast('Could not update your list.'); }
  };
  const restoreWish = async () => {
    if (!undoWishlist) return;
    const place = undoWishlist;
    setUndoWishlist(null);
    if (visitedIds.has(place.id)) return;
    try { await db.explorePlaces.put(place); }
    catch { setToast('Could not undo the removal.'); }
  };
  const beginNewExplore = (name: string) => {
    setPendingExploreName(name.trim());
    setQuery(''); setSelectedPlaceId(null); setEditor(null);
    setAddingExploreOnMap(true); setMapMode('explore');
    setToast('Tap the map to choose a location for your personal list.');
  };
  const proposeExplorePoint = (coords: Coordinates) => {
    setAddingExploreOnMap(false); setNewExploreCoords(coords); setExploreNameDraft(pendingExploreName);
  };
  const saveExplorePoint = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newExploreCoords || !exploreNameDraft.trim()) return;
    const place: Place = { id: crypto.randomUUID(), name: exploreNameDraft.trim(), ...newExploreCoords,
      kind: 'custom', category:'Campus spot' };
    try {
      await db.transaction('rw', db.customPlaces, db.explorePlaces, async () => {
        await db.customPlaces.put(place); await db.explorePlaces.put(place);
      });
      setNewExploreCoords(null); setPendingExploreName(''); setExploreNameDraft('');
      setToast('New spot added to Places I Want to Visit ★');
      setWishlistPanelOpen(true);
      setMapMode('wishlist');
      setFocusTarget({lng:place.lng, lat:place.lat});
    } catch { setToast('Could not save this place.'); }
  };
  const sortedMemories = useMemo(() => [...memories].sort((a, b) =>
    (b.eventDate || b.createdAt).localeCompare(a.eventDate || a.createdAt)), [memories]);
  const magnetsByMemory = useMemo(() => assignMagnets(sortedMemories.map(memory => memory.id)), [sortedMemories]);

  const dismissSelectedPlace = () => {
    setSelectedPlaceId(null);
    if (selectedFromListRef.current) {
      selectedFromListRef.current = false;
      setFocusTarget(null);
      setOverviewRequest(value => value + 1);
    }
  };
  const closeInspectedPlace = () => {
    setInspectedPlaceId(null);
    if (selectedFromListRef.current) dismissSelectedPlace();
  };
  const selectPlace = (id: string) => {
    selectedFromListRef.current = false;
    setSelectedPlaceId(id);
    setPlacing(false);
  };
  const openPlace = (id: string) => {
    setInspectedPlaceId(id);
    setSelectedPlaceId(id);
    setTab('map');
    setPlacing(false);
  };
  const beginAdd = (id: string) => {
    setError(null);
    setInspectedPlaceId(null);
    setEditor({ placeId: id });
    setPlacing(false);
  };
  const beginNewPin = (coords: Coordinates) => {
    setError(null);
    setSelectedPlaceId(null);
    setPlacing(false);
    setEditor({ coords });
  };
  const explorePlace = (place: Place) => {
    const realPlace = places.find(item => sameCampusSpot(item, place)) ?? place;
    selectedFromListRef.current = true;
    setSelectedPlaceId(realPlace.id);
    setFocusTarget({ lng: realPlace.lng, lat: realPlace.lat });
    setShowExploreList(false);
  };
  const closeRoute = () => {
    setRouteTargetId(null);
    setRouteStart(null);
    setLiveGps(null);
    setRouteFromGps(false);
    setRouteResult(null);
    setRouteError('');
    setChoosingStart(false);
  };
  const beginDirections = (id: string) => {
    setTab('map');
    setInspectedPlaceId(null);
    setSelectedPlaceId(null);
    setEditor(null);
    setPlacing(false);
    setRouteTargetId(id);
    setRouteStart(null);
    setRouteFromGps(false);
    setLiveGps(null);
    setChoosingStart(false);
    setRouteResult(null);
    setRouteError('');
    const target = placeLookup.get(id);
    if (target) setFocusTarget({ lng: target.lng, lat: target.lat });
  };
  const campusPoint = (coords: Coordinates) => {
    // The map is campus-limited; avoid asking a demo service to route from Vancouver to London.
    const [[west, south], [east, north]] = WESTERN.bounds;
    return coords.lng >= west - .015 && coords.lng <= east + .015 &&
      coords.lat >= south - .015 && coords.lat <= north + .015;
  };
  const useMyLocation = () => {
    if (!navigator.geolocation) { setRouteError('Your browser does not support location access. Choose a start on the map instead.'); return; }
    setRouteBusy(true);
    setRouteError('');
    navigator.geolocation.getCurrentPosition(position => {
      const coords = { lng: position.coords.longitude, lat: position.coords.latitude };
      setRouteBusy(false);
      if (!campusPoint(coords)) {
        setRouteError('You seem to be away from Western. Choose a starting point on campus for a preview route.');
        return;
      }
      setRouteStart(coords);
      setLiveGps(coords);
      setRouteFromGps(true);
      setChoosingStart(false);
    }, () => {
      setRouteBusy(false);
      setRouteError('Location not available. Please allow access, or choose your starting point on the map.');
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 });
  };
  const chooseStart = () => {
    setRouteError('');
    setChoosingStart(true);
    setRouteFromGps(false);
    setLiveGps(null);
    setRouteResult(null);
    setRouteStart(null);
  };
  const onRouteStart = (coords: Coordinates) => {
    setChoosingStart(false);
    setRouteFromGps(false);
    setLiveGps(null);
    setRouteStart(coords);
    setRouteError('');
  };

  useEffect(() => {
    if (!routeTarget || !routeStart) return;
    const controller = new AbortController();
    setRouteBusy(true);
    setRouteResult(null);
    setRouteError('');
    void getWalkingRoute(routeStart, routeTarget, controller.signal)
      .then(result => { if (!controller.signal.aborted) setRouteResult(result); })
      .catch(reason => { if (!controller.signal.aborted) setRouteError(reason instanceof Error ? reason.message : 'Route unavailable.'); })
      .finally(() => { if (!controller.signal.aborted) setRouteBusy(false); });
    return () => controller.abort();
  }, [routeStart?.lng, routeStart?.lat, routeTarget?.id, routeRequestVersion]);

  // Only observe real GPS while the user is actively viewing directions.
  // Moving the marker does NOT repeatedly call the routing service.
  useEffect(() => {
    if (!routeTargetId || !routeFromGps || !navigator.geolocation) return;
    const watch = navigator.geolocation.watchPosition(position => {
      const coords = { lng: position.coords.longitude, lat: position.coords.latitude };
      if (campusPoint(coords)) setLiveGps(coords);
    }, () => undefined, { enableHighAccuracy: true, maximumAge: 15000 });
    return () => navigator.geolocation.clearWatch(watch);
  }, [routeTargetId, routeFromGps]);

  const finishRestore = (result: ImportResult) => {
    void reconcileVisitedWishlist().catch(() => undefined);
    setBackupOpen(false);
    setInspectedPlaceId(null);
    setSelectedPlaceId(null);
    setEditor(null);
    closeRoute();
    setTab('capsule'); setCapsuleVisit(v=>v+1);
    setToast(result.replaced
      ? `Diary restored: ${result.memoriesAdded} memories ♡`
      : `Added ${result.memoriesAdded} memories, ${result.photosAdded} photos ♡`);
  };

  const openCapsule = () => {
    setMapMode('memories');
    if (tab !== 'capsule') setCapsuleVisit(v=>v+1);
    closeRoute();
    setTab('capsule');
    setInspectedPlaceId(null);
    setSelectedPlaceId(null);
    setPlacing(false);
  };
  const openMap = () => {
    setTab('map');
    setInspectedPlaceId(null);
  };

  const saveMemory = async (value: MemoryDraft): Promise<boolean> => {
    if (!editor || (!value.justVisited && !value.text.trim())) return false;
    try {
      const memoryId = editor.memory?.id || crypto.randomUUID();
      let savedPlaceId = editor.placeId;
      const now = new Date().toISOString();
      let previousVisit: PlaceVisit | undefined;
      let previousWish: Place | undefined;
      // A visit and wishlist completion are committed together. A failed photo
      // write never checks off a place or removes its star halfway through.
      await db.transaction('rw', db.customPlaces, db.memories, db.photos, db.placeVisits, db.explorePlaces, async () => {
        if (editor.coords) {
          const newPlace: Place = {
            id: crypto.randomUUID(),
            name: value.placeName?.trim() || 'A little spot on campus',
            kind: 'custom',
            category: 'Campus spot',
            ...editor.coords,
          };
          await db.customPlaces.add(newPlace);
          savedPlaceId = newPlace.id;
        }
        if (!savedPlaceId) throw new Error('Choose a place first.');
        previousWish = await db.explorePlaces.get(savedPlaceId);
        if (value.justVisited) previousVisit = await db.placeVisits.get(savedPlaceId);
        const activeSecondary = places.find(p=>p.id===savedPlaceId && p.kind==='secondary');
        if (activeSecondary) await db.customPlaces.put(activeSecondary);
        if (value.justVisited) {
          // No placeholder memory record: exploration and the scrapbook remain separate.
          const prior = previousVisit;
          await db.placeVisits.put({
            ...prior,
            placeId: savedPlaceId,
            visited: true,
            firstDate: prior?.firstDate || value.date || undefined,
            lastDate: value.date || prior?.lastDate || undefined,
            updatedAt: now,
          });
          await db.explorePlaces.delete(savedPlaceId);
          return;
        }
        await db.memories.put({
          id: memoryId,
          placeId: savedPlaceId,
          text: value.text.trim(),
          eventDate: value.date || undefined,
          createdAt: editor.memory?.createdAt || now,
          updatedAt: now,
        });
        const existing = await db.photos.where('memoryId').equals(memoryId).toArray();
        const permittedRemovals = existing.filter(p => value.removedPhotoIds.includes(p.id)).map(p => p.id);
        if (permittedRemovals.length) await db.photos.bulkDelete(permittedRemovals);
        const remaining = existing.filter(p => !permittedRemovals.includes(p.id));
        const nextOrder = remaining.length ? Math.max(...remaining.map(p => p.order)) + 1 : 0;
        if (value.newPhotos.length) await db.photos.bulkAdd(value.newPhotos.map((photo, index) => ({
          id: photo.id,
          memoryId,
          data: photo.data,
          name: photo.name,
          order: nextOrder + index,
          createdAt: photo.createdAt,
        })));
        await db.explorePlaces.delete(savedPlaceId);
      });
      setEditor(null);
      setError(null);
      setUndoVisit(value.justVisited && savedPlaceId ? {
        placeId: savedPlaceId,
        previousVisit,
        previousWish,
        createdCustomPlace: Boolean(editor.coords),
      } : null);
      if (savedPlaceId && (value.justVisited || !editor.memory)) setRecentVisitId(savedPlaceId);
      setSelectedPlaceId(editor.returnTab === 'capsule' ? null : savedPlaceId || null);
      setTab(editor.returnTab || 'map');
      // M2 UX: keep the small marker preview; never force-open the detail drawer after saving.
      setInspectedPlaceId(null);
      setToast(value.justVisited ? 'Visited ✓' : previousWish ? 'Memory saved ✓ · Removed from Want to Visit' : editor.memory ? 'Memory updated ♡' : 'Memory tucked away ♡');
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save. Please try again.');
      return false;
    }
  };

  const undoLastVisit = async () => {
    const snapshot = undoVisit;
    if (!snapshot) return;
    setUndoVisit(null);
    try {
      await db.transaction('rw', db.placeVisits, db.explorePlaces, db.customPlaces, db.memories, async () => {
        if (snapshot.previousVisit) await db.placeVisits.put(snapshot.previousVisit);
        else await db.placeVisits.delete(snapshot.placeId);
        const hasMemory = await db.memories.where('placeId').equals(snapshot.placeId).count();
        if (snapshot.previousWish && !snapshot.previousVisit?.visited && hasMemory === 0) {
          await db.explorePlaces.put(snapshot.previousWish);
        }
        if (snapshot.createdCustomPlace && !snapshot.previousVisit && hasMemory === 0) {
          await db.customPlaces.delete(snapshot.placeId);
        }
      });
      setToast('Check-in undone');
      setRecentVisitId(null);
      setSelectedPlaceId(null);
    } catch {
      setToast('Could not undo that check-in. Please try again.');
      setUndoVisit(snapshot);
    }
  };

  const deleteMemory = async (memory: Memory) => {
    if (!window.confirm('Delete this memory and its photos? This cannot be undone.')) return;
    try {
      await db.transaction('rw', db.memories, db.photos, async () => {
        await db.photos.where('memoryId').equals(memory.id).delete();
        await db.memories.delete(memory.id);
      });
      setToast('Memory deleted');
    } catch {
      setError('Could not delete this memory.');
    }
  };

  const deleteEmptyCustomPlace = async (place: Place) => {
    if (place.kind !== 'custom' || memoryCount(place.id, memories) !== 0) return;
    if (!window.confirm('Remove this empty custom pin?')) return;
    await db.transaction('rw', db.customPlaces, db.explorePlaces, async () => {
      await db.customPlaces.delete(place.id); await db.explorePlaces.delete(place.id);
    });
    setInspectedPlaceId(null);
    setSelectedPlaceId(null);
  };

  const inspected = inspectedPlaceId ? placeLookup.get(inspectedPlaceId) : null;

  return (
    <div className="app-shell">
      <main className="viewport" inert={welcomeOpen}>
        {/* The map stays mounted while browsing the capsule so viewport and zoom are preserved. */}
        <div className={`map-screen ${tab === 'map' ? 'map-screen--visible' : ''}`} aria-hidden={tab !== 'map'} inert={tab !== 'map'}>
          <MapCanvas
            places={mapPlaces}
            memories={memories}
            photos={photos}
            mode={mapMode}
            selectedPlaceId={selectedPlaceId}
            placing={placing}
            draftCoords={editor?.coords}
            draftEditor={editor?.coords ? <MemoryEditor
              key={`draft-${editor.coords.lat}-${editor.coords.lng}`}
              editor={editor}
              savedPhotos={[]}
              onClose={() => { setEditor(null); setError(null); }}
              onSave={saveMemory}
              error={error}
            /> : undefined}
            onSelect={selectPlace}
            onDeselect={dismissSelectedPlace}
            onOpen={openPlace}
            onAdd={beginAdd}
            onProposePin={beginNewPin}
            onDirections={beginDirections}
            onExploreToggle={(id) => { const place = placeLookup.get(id); if (place) void addToExplore(place); }}
            starFeedback={starFeedback}
            visitedIds={visitedIds}
            recentlyVisitedId={recentVisitId}
            exploreIds={wishIds}
            featuredPinIds={FEATURED_PIN_IDS}
            alwaysPinIds={ALWAYS_PIN_NAMED_IDS}
            onExplorePoint={proposeExplorePoint}
            choosingExplorePoint={addingExploreOnMap}
            route={routeResult}
            routeStart={routeStart}
            routeTarget={routeTarget}
            liveGps={routeFromGps ? liveGps : null}
            choosingRouteStart={choosingStart}
            onRouteStart={onRouteStart}
            focusTarget={focusTarget}
            overviewRequest={overviewRequest}
          />
          <header className="top-overlay">
            <div className="brand-line">
              <button className="cc-brand-home" type="button" onClick={() => { setWelcomeAccount(false); setWelcomeOpen(true); }} aria-label="Open Campus Capsule welcome screen">
                <span className="cc-brand-home__eyebrow">WESTERN UNIVERSITY <span aria-hidden="true">✦</span> PERSONAL ARCHIVE</span>
                <span className="brand">campus capsule<span className="brand-spark">✳</span></span>
                <span className="brand-subtitle">Every place has a story.</span>
              </button>
            </div>
            <div className="search-wrap">
              <Search size={18} strokeWidth={2.4} aria-hidden="true" />
              <input
                aria-label="Search campus landmarks and your places"
                placeholder="Find somewhere on campus..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && <button className="search-clear" aria-label="Clear search" onClick={() => setQuery('')}><X size={16} /></button>}
              {query && (
                <div className="search-results">
                  {matchedPlaces.length ? matchedPlaces.map((place) => (
                    <button key={place.id} onClick={() => { selectPlace(place.id); setFocusTarget({ lng: place.lng, lat: place.lat }); setQuery(''); }}>
                      <MapPin size={16} />
                      <span>{place.name}<small>{place.kind === 'custom' ? 'Your place' : categoryForPlace(place)}</small></span>
                      <ArrowRight size={15} />
                    </button>
                  )) : <div className="no-results">No matching places yet.</div>}
                  <button className="explore-add-search" onClick={() => beginNewExplore(query)}>
                    <Star size={17}/> Add {query.trim().slice(0,38)} to Places I Want to Visit…
                  </button>
                </div>
              )}
            </div>
            <div className="map-tools">
              <button
                className={`explore-toggle ${mapMode === 'explore' ? 'active' : ''}`}
                aria-pressed={mapMode === 'explore'}
                onClick={() => { setMapMode((current) => current === 'explore' ? 'memories' : 'explore'); setShowExploreList(true); }}
              ><Compass size={15} /> Explore campus</button>
              <button className={`cc-wishlist-toggle${showWishlist ? ' is-active' : ''}`} aria-pressed={showWishlist} aria-expanded={showWishlist && wishlistPanelOpen}
                onClick={() => {
                  if (mapMode === 'wishlist') setMapMode('memories');
                  else { setMapMode('wishlist'); setWishlistPanelOpen(true); }
                  setShowExploreList(false);
                }}>
                <Star size={16} fill={showWishlist ? 'currentColor' : 'none'}/> Want to visit <span>({activeWishes.length})</span>
              </button>
              {mapMode === 'explore' && <span className="explore-count">{visitedLandmarks}/{suggestedPlaces.length} explored</span>}
            </div>
            {showWishlist && !wishlistPanelOpen && <div className="cc-wishlist-collapsed"><span>{activeWishes.length} saved places · Wishlist map</span><button onClick={() => setWishlistPanelOpen(true)}>Show list <ChevronDown size={13}/></button></div>}
            {showWishlist && wishlistPanelOpen && <section className="cc-wishlist-panel" aria-label="Places I Want to Visit">
              <div className="cc-wishlist-heading"><h2><Star size={16}/> Places I Want to Visit</h2><button type="button" aria-label="Collapse Places I Want to Visit list" aria-expanded="true" onClick={() => setWishlistPanelOpen(false)}><ChevronUp size={17}/></button></div>
              <p>Curated places you've starred, plus spots you've added yourself.</p>
              {undoWishlist && <div className="cc-wishlist-undo" role="status">
                <span>Removed {undoWishlist.name}</span><button onClick={() => void restoreWish()}>Undo</button>
              </div>}
              <div className="cc-wishlist-list">
                {activeWishes.length ? [...activeWishes].sort((a,b)=>a.name.localeCompare(b.name)).map(place =>
                  <div className="cc-wishlist-row" key={place.id}>
                    <button className="cc-wishlist-unstar" aria-label={`Unstar ${place.name} and remove from Places I Want to Visit`} onClick={() => void removeWishWithUndo(place)}><Star size={18} fill="currentColor"/></button>
                    <button className="cc-wishlist-open" onClick={() => { explorePlace(place); setWishlistPanelOpen(false); }}><span>{place.name}</span><ArrowRight size={14}/></button>
                  </div>) : <div className="cc-wishlist-empty">No starred places yet. Tap the star on any place to save it here.</div>}
              </div>
            </section>}
            {mapMode === 'explore' && <section className="explore-discovery" aria-label="Campus places to explore">
              <button className="explore-discovery__toggle" aria-expanded={showExploreList} onClick={() => setShowExploreList(value => !value)}>
                <span><strong>Places to go</strong> · {unvisitedLandmarks.length} left to discover</span>
                {showExploreList ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {showExploreList && <div className="explore-discovery__list">
                {unvisitedLandmarks.length ? <>
                  {starterPlaces.length > 0 && <div className="cc-explore-group">
                    <h3>Suggested starting points</h3>
                    <p>A few memorable places to explore—not a ranked popularity list.</p>
                    {starterPlaces.map(place => <ExploreRow key={place.id} place={place} isStarred={isWishSaved(place)} onOpen={explorePlace} onStar={addToExplore} />)}
                  </div>}
                  <div className="cc-explore-group cc-explore-group--all">
                    <h3>More campus places <span>({otherExplorePlaces.length})</span></h3>
                    {otherExplorePlaces.map(place => <ExploreRow key={place.id} place={place} isStarred={isWishSaved(place)} onOpen={explorePlace} onStar={addToExplore} />)}
                  </div>
                </> : <p>You've discovered them all! Add your own places above. ✳</p>}
              </div>}
            </section>}
          </header>

          {routeTarget && <section className="route-panel cc-route-panel" aria-label="Campus walking directions">
            <header className="route-panel__header"><span><Footprints size={17}/> Walking directions</span><button aria-label="Close directions" onClick={closeRoute}><X size={18}/></button></header>
            <div className="cc-route-scroll">
              <h3>{routeTarget.name}</h3>
              {!routeStart ? <p>Where are you starting?</p> : routeBusy ? <p role="status">Finding a walking route…</p> : null}
              {routeResult && <>
                <p className="route-panel__summary"><strong>{walkingTime(routeResult.durationSeconds)}</strong><span>· {walkingDistance(routeResult.distanceMeters)}</span></p>
                <p className="cc-route-explain">Follow the highlighted walking path on the map. Campus shortcuts and building entrances may differ.</p>
              </>}
              {choosingStart && <p className="route-panel__tip">Tap a starting spot on the map.</p>}
              {routeError && <p className="route-panel__error" role="alert">{routeError}</p>}
            </div>
            <footer className="cc-route-footer">
              <div className="route-panel__choices">
                {!routeStart ? <>
                  <button onClick={useMyLocation} disabled={routeBusy}><LocateFixed size={16}/>{routeBusy ? 'Locating…' : 'My location'}</button>
                  <button className={choosingStart ? 'is-active' : ''} onClick={chooseStart}><MapPin size={15}/>Pick on map</button>
                </> : <>
                  <button onClick={chooseStart}>Change start</button>
                  {routeFromGps ? <button onClick={() => { if (liveGps) { setRouteStart({...liveGps}); setRouteRequestVersion(v=>v+1); } }} disabled={!liveGps || routeBusy}><RefreshCw size={14}/>Update route</button>
                    : <button onClick={() => setRouteRequestVersion(v=>v+1)} disabled={routeBusy}><RefreshCw size={14}/>Retry</button>}
                </>}
              </div>
              <p className="route-panel__disclaimer">Estimated route from OpenStreetMap-based routing. Follow posted signs and closures. Not verified for accessibility.</p>
            </footer>
          </section>}

          {choosingStart && <div className="route-pick-banner" role="status">Tap the map to choose where your walk starts.</div>}
          {addingExploreOnMap && <div className="route-pick-banner" role="status">Tap a location for {pendingExploreName || 'your new place'}. <button onClick={()=>setAddingExploreOnMap(false)}>Cancel</button></div>}
          {newExploreCoords && <div className="cc-explore-name-layer"><form className="cc-explore-name-dialog" onSubmit={e=>void saveExplorePoint(e)}>
            <h2>Star this spot</h2><p>Add it to Places I Want to Visit. No memory required.</p>
            <input aria-label="Place name" required maxLength={85} autoFocus value={exploreNameDraft} onChange={e=>setExploreNameDraft(e.target.value)} />
            <div><button type="button" onClick={()=>setNewExploreCoords(null)}>Cancel</button><button className="button-primary" type="submit">Save place</button></div>
          </form></div>}

          {placing && (
            <div className="placing-banner" role="status">
              <span><MapPin size={18} /> Tap anywhere to drop your memory pin.</span>
              <button onClick={() => setPlacing(false)} aria-label="Cancel adding pin"><X size={17} /></button>
            </div>
          )}

          <button className="cc-floating-info" aria-label="About Campus Capsule and feedback" onClick={() => setAboutOpen(true)}><Info size={18}/></button>
          <div className={`map-bottom-controls${routeTarget || selectedPlaceId || editor || addingExploreOnMap || newExploreCoords ? ' map-bottom-controls--hidden' : ''}`}>
            {memories.length === 0 && !placing && <p className="hello-note">Every place has a story. <span>Start with yours.</span></p>}
            <button className={`primary-add ${placing ? 'primary-add--cancel' : ''}`} onClick={() => { setPlacing((value) => !value); setSelectedPlaceId(null); }}>
              {placing ? <X size={18} /> : <Plus size={18} />}
              {placing ? 'Cancel pin' : 'Drop a memory'}
            </button>
            <span className="long-press-tip">Or double-click (desktop) / hold (mobile)</span>
          </div>
        </div>

        <section className={`capsule-screen ${tab === 'capsule' ? 'capsule-screen--visible' : ''}`} aria-label="My Time Capsule" aria-hidden={tab !== 'capsule'}>
          {tab === 'capsule' && <CapsuleReveal key={capsuleVisit} identityKey={userId ? `user:${userId}` : 'guest'} memoryCount={sortedMemories.length}><div className="capsule-content">
            <div className="capsule-header">
              <span className="capsule-eyebrow"><Sparkles size={15} /> MEMORIES FROM WESTERN</span>
              <h1>My Time <em>Capsule.</em></h1>
              <p>The places, faces, and days worth keeping.</p>
              <div className="capsule-stats">
                <span><strong>{memories.length}</strong> {memories.length === 1 ? 'memory' : 'memories'} saved</span>
                <span className="stat-divider" />
                <span><strong>{visitedIds.size}</strong> {visitedIds.size === 1 ? 'place' : 'places'} visited</span>
              </div>
              <button className="capsule-backup-entry" onClick={() => setBackupOpen(true)}><Archive size={15} /> Backup & restore</button>
              <button className="capsule-backup-entry" onClick={() => setAccountOpen(true)}><BookHeart size={15} /> Account & sync</button>
            </div>
            {sortedMemories.length ? (
              <div className="memory-list">
                {sortedMemories.map((memory) => {
                  const place = placeLookup.get(memory.placeId);
                  const magnet = magnetsByMemory.get(memory.id)!;
                  const photoCount = photosFor(memory.id, photos).length;
                  return (
                    <article className={`memory-card cc-b-card cc-b-card--${photoCount ? photoCount === 1 ? 'single' : 'gallery' : 'note'}`} key={memory.id}>
                      <img className="cc-b-card__magnet" src={magnet.url} alt="" title={magnet.description} aria-hidden="true" draggable={false} loading="lazy" />
                      <div className="memory-card__top">
                        <span className="memory-card__date">{memory.eventDate ? shortDate(memory.eventDate) : `Logged ${shortDate(memory.createdAt.slice(0, 10))}`}</span>
                      </div>
                      <MemoryPhotos photos={photosFor(memory.id, photos)} mode="card" onOpen={(items, index) => setLightbox({ photos: items, index })} />
                      <p className="memory-card__text">{memory.text}</p>
                      <div className="memory-card__footer">
                        <button onClick={() => { openPlace(memory.placeId); }} title="Find this memory on the map"><MapPin size={15} /> {place?.name || 'A place on campus'} <ArrowRight size={14} /></button>
                        <button className="icon-action" title="Edit memory" aria-label="Edit memory" onClick={() => setEditor({ placeId: memory.placeId, memory, returnTab: 'capsule' })}>Edit</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="capsule-empty">
                <div className="empty-illustration" aria-hidden="true"><BookHeart size={36} /></div>
                <h2>A blank page, for now.</h2>
                <p>Your time capsule will fill with familiar places and unforgettable little moments.</p>
                <button className="button-primary" onClick={openMap}>Make your first memory <ArrowRight size={17} /></button>
              </div>
            )}
            <p className="capsule-footer">Every place has a story. <button onClick={() => setAboutOpen(true)}>Built by Caroline Ge · Share feedback / suggest a spot</button></p>
          </div></CapsuleReveal>}
        </section>
      </main>

      <nav className="cc-floating-nav" aria-label="Main navigation" inert={welcomeOpen}>
        <button className={tab === 'map' ? 'is-active' : ''} aria-current={tab === 'map' ? 'page' : undefined} onClick={openMap}><MapPin size={20} fill={tab === 'map' ? 'currentColor' : 'none'} /><span>My Map</span></button>
        <button className={tab === 'capsule' ? 'is-active' : ''} aria-current={tab === 'capsule' ? 'page' : undefined} onClick={openCapsule}><BookHeart size={20} /><span>Time Capsule</span></button>
      </nav>

      {inspected && (
        <div className="sheet-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) closeInspectedPlace(); }}>
          <section className="place-sheet" role="dialog" aria-modal="true" aria-label={`Memories at ${inspected.name}`}>
            <div className="sheet-handle" />
            <header className="place-sheet__header">
              <button className="sheet-close" aria-label="Close place details" onClick={closeInspectedPlace}><X size={19} /></button>
              <div className="sheet-kicker"><MapPin size={15} /> {inspected.kind === 'custom' ? 'Your special spot' : categoryForPlace(inspected)}</div>
              <div className="cc-sheet-title-row"><h2>{inspected.name}</h2>{visitedIds.has(inspected.id) ? <span className="cc-title-visited" aria-label="Visited"><Check size={20}/></span> : <button className="cc-star-title" aria-label={wishIds.has(inspected.id) ? 'Remove from Places I Want to Visit' : 'Add to Places I Want to Visit'} aria-pressed={wishIds.has(inspected.id)} onClick={()=>void addToExplore(inspected)}><Star size={20} fill={wishIds.has(inspected.id) ? 'currentColor':'none'}/></button>}</div>
              {starFeedback?.id === inspected.id && <p className="cc-star-feedback" role="status">{starFeedback.added ? 'Added to Places I Want to Visit' : 'Removed from Places I Want to Visit'}</p>}
              {wishIds.has(inspected.id) && starFeedback?.id !== inspected.id && <div className="cc-saved-label"><Star size={13} fill="currentColor"/> On your Places I Want to Visit list</div>}
              {visitsByPlace.get(inspected.id)?.visited && <p className="cc-visit-checked"><Check size={15}/> Visited and checked off</p>}
              <p className="sheet-summary">{memoryCount(inspected.id, memories)} {memoryCount(inspected.id, memories) === 1 ? 'memory' : 'memories'} here</p>
            </header>
            <div className="sheet-entry-list" tabIndex={0} aria-label={`Memories at ${inspected.name}, scroll to read`}>
              {suggestedActivitiesFor(inspected.id).length > 0 && (
                <section className="cc-visit-ideas" aria-label={`Things to try at ${inspected.name}`}>
                  <div className="cc-visit-ideas__heading"><Sparkles size={16} aria-hidden="true" /><h3>While you’re here</h3></div>
                  <ul>{suggestedActivitiesFor(inspected.id).map(activity => <li key={activity}>{activity}</li>)}</ul>
                  <p>Some activities depend on schedules or building access—check before you go.</p>
                </section>
              )}
              {visitedIds.has(inspected.id) && <VisitDates key={inspected.id} visit={visitsByPlace.get(inspected.id)} onSave={async (first, last) => {
                const previous = await db.placeVisits.get(inspected.id);
                if (!first && !last && !previous?.visited) await db.placeVisits.delete(inspected.id);
                else await db.placeVisits.put({ placeId: inspected.id, visited: previous?.visited, firstDate: first || undefined, lastDate: last || undefined, updatedAt: new Date().toISOString() });
                setToast('Visit dates saved ♡');
              }} />}
              {memoriesFor(inspected.id, memories).length ? memoriesFor(inspected.id, memories).map((memory) => (
                <article className="sheet-entry" key={memory.id}>
                  <div className="sheet-entry__date">{memory.eventDate ? shortDate(memory.eventDate) : 'A memory worth keeping'}</div>
                  <MemoryPhotos photos={photosFor(memory.id, photos)} mode="sheet" onOpen={(items, index) => setLightbox({ photos: items, index })} />
                  <p>{memory.text}</p>
                  <div className="entry-actions">
                    <button onClick={() => { setEditor({ placeId: inspected.id, memory }); setInspectedPlaceId(null); }}>Edit</button>
                    <button className="danger-link" onClick={() => void deleteMemory(memory)}><Trash2 size={13} /> Delete</button>
                  </div>
                </article>
              )) : <div className="sheet-empty">{visitsByPlace.get(inspected.id)?.visited ? 'You checked this place off without writing a memory.' : 'Nothing written here yet. Want to be the first?'}</div>}
            </div>
            <footer className="place-sheet__footer">
              <button className="button-primary sheet-add" onClick={() => beginAdd(inspected.id)}><Plus size={17} /> Add a memory</button>
              <button className="sheet-directions" onClick={() => beginDirections(inspected.id)}><Navigation2 size={16} /> Walking directions</button>
              {inspected.kind === 'custom' && memoryCount(inspected.id, memories) === 0 && (
                <button className="text-link" onClick={() => void deleteEmptyCustomPlace(inspected)}>Remove empty custom pin</button>
              )}
            </footer>
          </section>
        </div>
      )}
      {editor && !editor.coords && <MemoryEditor
        key={editor.memory?.id || editor.placeId || 'new-pin'}
        editor={editor}
        place={editor.placeId ? placeLookup.get(editor.placeId) : undefined}
        onClose={() => { setEditor(null); setError(null); }}
        savedPhotos={editor.memory ? photosFor(editor.memory.id, photos) : []}
        onSave={saveMemory}
        error={error}
      />}
      {accountOpen && <AccountDialog cloud={cloud} email={userEmail} onClose={() => setAccountOpen(false)} onSignIn={() => {setAccountOpen(false);setWelcomeAccount(true);setWelcomeOpen(true);}}/>}
      {backupOpen && <BackupDialog onClose={() => setBackupOpen(false)} onRestored={finishRestore} />}
      {lightbox && <PhotoLightbox photos={lightbox.photos} startIndex={lightbox.index} onClose={() => setLightbox(null)} />}
      {aboutOpen && <div className="cc-modal-layer" onMouseDown={event=> { if (event.target === event.currentTarget) setAboutOpen(false); }}>
        <section className="cc-about-modal" role="dialog" aria-modal="true" aria-label="About Campus Capsule">
          <button className="cc-dialog-x" aria-label="Close about" onClick={()=>setAboutOpen(false)}><X size={20}/></button>
          <BookHeart size={30} color="var(--cc-coral-action)"/>
          <h2>Campus Capsule</h2><p>Every place has a story. Save yours, then come back to it someday.</p>
          <div className="cc-about-pin-guide" aria-label="Map pin guide">
            <h3>Map pin guide</h3>
            <div className="cc-pin-key"><span><i className="cc-key-unvisited"/>Not visited</span><span><i className="cc-key-visited">✓</i>Visited</span><span><i className="cc-key-starred">★</i>Want to visit</span></div>
          </div>
          <p className="cc-built">Built by <a href="https://carolinege.me" target="_blank" rel="noopener noreferrer">Caroline Ge</a></p>
          <button className="cc-about-action" onClick={() => {setAboutOpen(false);setAccountOpen(true);}}><BookHeart size={17}/> Account & sync</button>
          <button className="cc-about-action" onClick={replayTutorial}><HelpCircle size={17}/> Replay map walkthrough</button>
          <button className="cc-about-action" onClick={()=>{setAboutOpen(false);setShowFeedback(true);}}><MessageSquare size={17}/> Share feedback or suggest a campus spot</button>
        </section>
      </div>}
      {showFeedback && <div className="cc-modal-layer" onMouseDown={event=>{if(event.target===event.currentTarget) setShowFeedback(false);}}>
        <section className="cc-about-modal cc-feedback-modal" role="dialog" aria-modal="true" aria-label="Share feedback or suggest a spot">
          <button className="cc-dialog-x" aria-label="Close feedback" onClick={()=>setShowFeedback(false)}><X size={20}/></button>
          <h2>Make Campus Capsule better</h2>
          <p>Have feedback, or a spot we should include in the campus discovery list?</p>
          {feedbackLink ? <><p>The same short form accepts app feedback and suggestions for iconic Western spots.</p><a className="cc-feedback-submit" href={feedbackLink} target="_blank" rel="noopener noreferrer">Open feedback & location submission form <ArrowRight size={16}/></a></> : <>
            <div className="cc-feedback-options"><button className={feedbackKind==='feedback' ? 'is-active' : ''} onClick={()=>setFeedbackKind('feedback')}>App feedback</button><button className={feedbackKind==='location' ? 'is-active' : ''} onClick={()=>setFeedbackKind('location')}>Suggest a place</button></div>
            {feedbackKind==='location' && <label>Location name<input value={feedbackPlace} maxLength={120} onChange={e=>setFeedbackPlace(e.target.value)} placeholder="e.g. Beryl Ivey Garden"/></label>}
            <label>{feedbackKind === 'location' ? 'What makes it special?' : 'What would you change?'}<textarea rows={5} value={feedbackText} onChange={e=>setFeedbackText(e.target.value)} placeholder="Tell me a little more..."/></label>
            <button className="cc-feedback-submit" onClick={()=>void copyFeedback()} disabled={!feedbackText.trim() && !feedbackPlace.trim()}><Copy size={16}/>Copy your suggestion</button><small>The submission form isn't connected yet. Copy your response for now; nothing is sent automatically.</small>
          </>}
        </section>
      </div>}
      {!welcomeOpen && tab === 'map' && tutorialStep !== null && !editor && !inspected && !routeTarget && !showFeedback && !aboutOpen && <GuidedTour step={tutorialStep} onClose={closeTutorial} onNext={()=>tutorialStep===TOUR_STEP_COUNT-1 ? closeTutorial() : setTutorialStep(step=>step===null ? 0 : step+1)} />}
      {welcomeOpen && <WelcomeScreen
        onContinue={() => { setWelcomeOpen(false); setWelcomeAccount(false); setTab('map'); setMapMode('memories'); }}
        initialPage={welcomeAccount ? 'account' : 'entry'}
        userEmail={userEmail}
        onGuest={onGuest}
      />}
      {(toast || undoVisit) && <div className="memory-toast cc-action-toast" role="status">
        <span>{toast || 'Visited ✓'}</span>
        {undoVisit && <button type="button" onClick={() => void undoLastVisit()} aria-label="Undo last visit-only check-in">Undo</button>}
      </div>}
    </div>
  );
}

function ExploreRow({ place, isStarred, onOpen, onStar }: {
  place: Place;
  isStarred: boolean;
  onOpen: (place: Place) => void;
  onStar: (place: Place) => Promise<void>;
}) {
  return <div className="explore-row">
    <button className="explore-row__save" aria-label={isStarred ? `Remove ${place.name} from Places I Want to Visit` : `Star ${place.name} for Places I Want to Visit`} aria-pressed={isStarred} onClick={() => void onStar(place)}>
      <Star size={17} fill={isStarred ? 'currentColor' : 'none'}/>
    </button>
    <button className="explore-row__place" onClick={() => onOpen(place)}>
      <span>{place.name}</span><ArrowRight size={15} />
    </button>
  </div>;
}

function MemoryEditor({ editor, place, savedPhotos, onClose, onSave, error }: {
  editor: Editor;
  place?: Place;
  savedPhotos: MemoryPhoto[];
  onClose: () => void;
  onSave: (value: MemoryDraft) => Promise<boolean>;
  error: string | null;
}) {
  const [placeName, setPlaceName] = useState('');
  const [text, setText] = useState(editor.memory?.text ?? '');
  const [justVisited, setJustVisited] = useState(false);
  const [date, setDate] = useState(editor.memory?.eventDate ?? '');
  type Precision = 'none' | 'year' | 'month' | 'day';
  const [datePrecision, setDatePrecision] = useState<Precision>(() => {
    const initial = editor.memory?.eventDate;
    return !initial ? 'none' : initial.length === 4 ? 'year' : initial.length === 7 ? 'month' : 'day';
  });
  function changePrecision(next: Precision) {
    setDatePrecision(next);
    setDate((previous) => {
      if (next === 'none') return '';
      if (next === 'year') return previous.slice(0, 4);
      if (next === 'month') return previous.length >= 7 ? previous.slice(0, 7) : '';
      return previous.length === 10 ? previous : '';
    });
  }
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [newPhotos, setNewPhotos] = useState<PreparedPhoto[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);
  const existingPhotos = savedPhotos.filter(photo => !removedPhotoIds.includes(photo.id));
  const savedPhotoUrls = usePhotoUrls(savedPhotos);
  const newPhotoUrls = usePhotoUrls(newPhotos);
  const photoCount = existingPhotos.length + newPhotos.length;

  async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    const allowed = Math.max(0, MAX_PHOTOS_PER_MEMORY - photoCount);
    if (!allowed) { setPhotoError(`Up to ${MAX_PHOTOS_PER_MEMORY} photos per memory for now.`); return; }
    setProcessing(true);
    setPhotoError(files.length > allowed ? `Only ${allowed} more photo${allowed === 1 ? '' : 's'} can be added.` : '');
    const prepared: PreparedPhoto[] = [];
    for (const file of files.slice(0, allowed)) {
      try { prepared.push(await preparePhoto(file)); }
      catch (reason) { setPhotoError(reason instanceof Error ? reason.message : 'Could not read that photo.'); }
    }
    setNewPhotos(previous => [...previous, ...prepared]);
    setProcessing(false);
  }
  const isNewCustom = Boolean(editor.coords);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((!justVisited && !text.trim()) || saving || processing) return;
    setSaving(true);
    try { await onSave({ text, justVisited, date: date || undefined, placeName, newPhotos: justVisited ? [] : newPhotos, removedPhotoIds }); }
    finally { setSaving(false); }
  }
  const form = (
      <form className={`editor-card${isNewCustom ? ' editor-card--anchored' : ''}`} role="dialog" aria-modal={!isNewCustom} aria-label="Memory editor" onSubmit={submit}>
        <header className="editor-fixed-heading"><div className="editor-heading"><span className="form-eyebrow"><Sparkles size={15} /> Keep this little moment</span><button type="button" onClick={onClose} aria-label="Close editor"><X size={20} /></button></div>
        <h2>{editor.memory ? 'Edit your memory' : 'A memory happened here?'}</h2>
        <p className="form-subtitle">Save a story, or simply check off a place you've visited.</p>
        </header>
        <div className="editor-scroll-content">
        {isNewCustom ? <label className="form-field">Name this spot <span>Optional</span><input autoFocus maxLength={65} value={placeName} onChange={(event) => setPlaceName(event.target.value)} placeholder="e.g. That bench outside UCC" /></label> : <div className="editor-place"><MapPin size={16} /> {place?.name}</div>}
        {!editor.memory && <label className="cc-visit-only"><input type="checkbox" checked={justVisited} onChange={event=>setJustVisited(event.target.checked)}/><span><strong>Just checking this place off</strong><small>Visited, but no story to write right now.</small></span></label>}
        <label className="form-field form-field--memory">The memory <span>{justVisited ? 'Not needed' : 'Required'}</span><textarea autoFocus={!isNewCustom} rows={5} value={text} disabled={justVisited} onChange={(event) => setText(event.target.value)} placeholder="What happened here? A sentence or a whole story…" required={!justVisited} maxLength={15000} /></label>
        <div className={`editor-photo-section${justVisited ? ' cc-visit-photos-off' : ''}`} aria-disabled={justVisited}>
          <div className="photo-section-heading"><strong>Add photos <span>Optional</span></strong><small>{photoCount}/{MAX_PHOTOS_PER_MEMORY}</small></div>
          <div className="editor-photo-grid">
            {existingPhotos.map((photo, index) => (
              <div className="editor-photo" key={photo.id}>
                {savedPhotoUrls.get(photo.id) && <img src={savedPhotoUrls.get(photo.id)} alt={`Saved memory photo ${index + 1}`} />}
                <button type="button" aria-label={`Remove saved photo ${index + 1}`} onClick={() => setRemovedPhotoIds(ids => [...ids, photo.id])}><X size={15} /></button>
              </div>
            ))}
            {newPhotos.map((photo, index) => (
              <div className="editor-photo" key={photo.id}>
                {newPhotoUrls.get(photo.id) && <img src={newPhotoUrls.get(photo.id)} alt={`New photo ${index + 1}`} />}
                <button type="button" aria-label={`Remove new photo ${index + 1}`} onClick={() => setNewPhotos(items => items.filter(item => item.id !== photo.id))}><X size={15} /></button>
              </div>
            ))}
            {photoCount < MAX_PHOTOS_PER_MEMORY && <label className={`photo-upload ${processing ? 'photo-upload--busy' : ''}`}>
              <input aria-label="Choose memory photos" type="file" accept="image/*" multiple onChange={(event) => void addPhotos(event)} disabled={processing || saving || justVisited} />
              <ImagePlus size={21} /><span>{processing ? 'Adding…' : 'Photos'}</span>
            </label>}
          </div>
          {photoError && <p className="photo-error" role="alert">{photoError}</p>}
          <p className="photo-helper">Up to 8 images · resized to save space · stored only on this device.</p>
        </div>
        <div className="form-field date-field">
          <label htmlFor="date-precision">When did it happen? <span>Optional</span></label>
          <div className="date-controls">
            <select id="date-precision" aria-label="How much of the memory date do you remember?" value={datePrecision} onChange={(event) => changePrecision(event.target.value as Precision)}>
              <option value="none">Not sure</option>
              <option value="year">Just the year</option>
              <option value="month">Month + year</option>
              <option value="day">Exact date</option>
            </select>
            {datePrecision === 'year' && <input aria-label="Year of memory" type="text" inputMode="numeric" placeholder="e.g. 2023" pattern="[0-9]{4}" maxLength={4} value={date} onChange={(event) => setDate(event.target.value.replace(/\D/g, ''))} required />}
            {datePrecision === 'month' && <input aria-label="Month and year of memory" type="month" max={todayDate().slice(0, 7)} value={date} onChange={(event) => setDate(event.target.value)} required />}
            {datePrecision === 'day' && <input aria-label="Exact date of memory" type="date" max={todayDate()} value={date} onChange={(event) => setDate(event.target.value)} required />}
          </div>
        </div>
        <p className="form-hint">A year is enough. You can always add more details later.</p>
        {error && <div className="form-error" role="alert">{error}</div>}
        </div>
        <footer className="editor-buttons"><button type="button" className="button-secondary" onClick={onClose}><ArrowLeft size={16} /> Back</button><button type="submit" className="button-primary" disabled={(!justVisited && !text.trim()) || saving || processing}><Check size={17} /> {saving ? 'Saving…' : justVisited ? 'Mark as visited' : editor.memory ? 'Save changes' : 'Save memory'}</button></footer>
      </form>
  );
  return isNewCustom ? form : (
    <div className="editor-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {form}
    </div>
  );
}
