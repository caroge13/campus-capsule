import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import maplibregl, { type Map as MapLibreMap, type Marker } from 'maplibre-gl';
import type { Coordinates, MapMode, Memory, MemoryPhoto, Place } from '../lib/types';
import type { WalkingRoute } from '../lib/routing';
import { WESTERN } from '../lib/places';
import { categoryForPlace } from '../lib/placeCategories';
import { memoriesLoggedAt, shortDate } from '../lib/db';
import { choosePreviewSize, layoutPreview } from '../lib/popupGeometry';
import { isExploreEligible, FEATURED_PIN_PLACES, RELIABLE_NAMED_PLACES, PERMANENT_PLACES } from '../lib/explorationCatalog';
import { suggestedActivitiesFor } from '../lib/suggestedActivities';

type Props = {
  places: Place[];
  memories: Memory[];
  photos: MemoryPhoto[];
  mode: MapMode;
  selectedPlaceId: string | null;
  placing: boolean;
  draftCoords?: Coordinates;
  draftEditor?: ReactNode;
  onSelect: (id: string) => void;
  onDeselect: () => void;
  onOpen: (id: string) => void;
  onAdd: (id: string) => void;
  onProposePin: (coordinates: Coordinates) => void;
  onDirections: (id: string) => void;
  onExploreToggle: (id: string) => void;
  exploreIds: Set<string>;
  featuredPinIds: Set<string>;
  alwaysPinIds: Set<string>;
  visitedIds: Set<string>;
  recentlyVisitedId: string | null;
  starFeedback: {id:string;added:boolean}|null;
  choosingExplorePoint: boolean;
  onExplorePoint: (coords: Coordinates) => void;
  route?: WalkingRoute | null;
  routeStart?: Coordinates | null;
  routeTarget?: Place;
  liveGps?: Coordinates | null;
  choosingRouteStart: boolean;
  onRouteStart: (coords: Coordinates) => void;
  focusTarget?: Coordinates | null;
  overviewRequest?: number;
};

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const FEATURED_PIN_NAMES = new Set(FEATURED_PIN_PLACES.map(place => place.name.toLowerCase()));
const RELIABLE_PIN_NAMES = new Set(RELIABLE_NAMED_PLACES.map(place => place.name.toLowerCase()));

/** OpenFreeMap Liberty includes its own point-of-interest icons/labels (the
 * source-layer `poi`). Those produced duplicate residence/Lucy's markers and
 * unrelated bus stops, parking lots and shops. Keep basemap roads, buildings,
 * paths and water, but let the curated app catalogue own all destination pins.
 * Reapply after any future style reload, without mutating the remote style.
 */
export function hideBasemapPointsOfInterest(map: MapLibreMap) {
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type === 'symbol' && layer['source-layer'] === 'poi') {
      map.setLayoutProperty(layer.id, 'visibility', 'none');
    }
  }
}

/** Change only quiet geographic fills, not streets, useful labels, or app pins.
 * Reapply after style reload. The 54 editorial markers remain separate DOM pins. */
export function softenCampusBaseMap(map: MapLibreMap) {
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type === 'background') {
      map.setPaintProperty(layer.id, 'background-color', '#f5f1e7');
      continue;
    }
    if (layer.type !== 'fill') continue;
    const id = layer.id.toLowerCase();
    // Layer IDs are from the public OpenFreeMap Liberty style. Check types
    // before writing, because symbol/text layers must stay unchanged.
    if (/water/.test(id) && !/waterway|label/.test(id))
      map.setPaintProperty(layer.id, 'fill-color', '#bddbd7');
    else if (/park|garden|grass|wood|forest/.test(id))
      map.setPaintProperty(layer.id, 'fill-color', '#deead7');
    else if (/building/.test(id))
      map.setPaintProperty(layer.id, 'fill-color', '#e7e0d4');
  }
}

/** The first view intentionally includes Ontario Hall and north residences.
 * King's is still discoverable via search/Explore; fitting that satellite
 * campus too would make the main campus microscopic on a phone. */
const OVERVIEW_PLACES = PERMANENT_PLACES.filter(p => p.id !== 'western-kings-main');

export default function MapCanvas({
  places, memories, photos, mode, selectedPlaceId, placing,
  draftCoords, draftEditor, onSelect, onDeselect, onOpen, onAdd, onProposePin,
  onDirections, onExploreToggle, exploreIds, featuredPinIds, alwaysPinIds, visitedIds, recentlyVisitedId, starFeedback, choosingExplorePoint, onExplorePoint, route, routeStart, routeTarget, liveGps, choosingRouteStart, onRouteStart, focusTarget, overviewRequest = 0,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const fitOverviewRef = useRef<(duration: number) => void>(() => {});
  const markerRefs = useRef<Marker[]>([]);
  const markerElementRefs = useRef<Map<string, { visual: HTMLSpanElement; anchor: HTMLDivElement }>>(new Map());
  const selectedRef = useRef(selectedPlaceId);
  selectedRef.current = selectedPlaceId;
  const updateVisibilityRef = useRef<() => void>(() => {});
  const popupRef = useRef<HTMLElement | null>(null);
  const draftMarkerRef = useRef<Marker | null>(null);
  const handlersRef = useRef({ onSelect, onDeselect, onOpen, onAdd, onProposePin, onDirections, onRouteStart, onExploreToggle, onExplorePoint });
  const placingRef = useRef(placing);
  const hasDraftRef = useRef(Boolean(draftCoords));
  const choosingRouteStartRef = useRef(choosingRouteStart);
  const choosingExplorePointRef = useRef(choosingExplorePoint);
  const routeStartMarkerRef = useRef<Marker | null>(null);
  const liveMarkerRef = useRef<Marker | null>(null);
  const destinationMarkerRef = useRef<Marker | null>(null);
  const [draftHost, setDraftHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    handlersRef.current = { onSelect, onDeselect, onOpen, onAdd, onProposePin, onDirections, onRouteStart, onExploreToggle, onExplorePoint };
    placingRef.current = placing;
    hasDraftRef.current = Boolean(draftCoords);
    choosingRouteStartRef.current = choosingRouteStart;
    choosingExplorePointRef.current = choosingExplorePoint;
  }, [onSelect, onDeselect, onOpen, onAdd, onProposePin, onDirections, onRouteStart, onExploreToggle, onExplorePoint, placing, draftCoords, choosingRouteStart, choosingExplorePoint]);

  useEffect(() => {
    if (!rootRef.current) return;

    const map = new maplibregl.Map({
      container: rootRef.current,
      style: STYLE_URL,
      center: WESTERN.center,
      zoom: 15.7,
      minZoom: 13.6,
      maxZoom: 19,
      maxBounds: WESTERN.bounds,
      attributionControl: false,
    });
    mapRef.current = map;
    map.doubleClickZoom.disable();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    // Hide OpenStreetMap POI symbols, including bus stops, parking, Subway,
    // and duplicate labels for our curated destinations. Do not hide street
    // names/path labels: they remain useful map navigation context.
    const onStyleLoad = () => {
      hideBasemapPointsOfInterest(map);
      softenCampusBaseMap(map);
    };
    map.on('style.load', onStyleLoad);
    if (map.isStyleLoaded()) onStyleLoad();

    const fitInitialOverview = (duration = 0) => {
      // A single initial camera operation: never recenter on tab switches or
      // after a user has panned. Padding reserves space for map UI on phones.
      const bounds = new maplibregl.LngLatBounds();
      OVERVIEW_PLACES.forEach(p => bounds.extend([p.lng, p.lat]));
      const width = rootRef.current?.clientWidth ?? window.innerWidth;
      const height = rootRef.current?.clientHeight ?? window.innerHeight;
      const mobile = width <= 700;
      const padding = mobile
        ? { top: Math.min(215, Math.round(height * .28)), bottom: Math.min(145, Math.round(height * .2)), left: 20, right: 20 }
        : { top: 56, bottom: 80, left: Math.min(455, Math.round(width * .34)), right: 65 };
      map.resize();
      map.fitBounds(bounds, { padding, duration, maxZoom: mobile ? 15.35 : 15.85 });
    };
    // Camera geometry is available before tiles finish loading. Set it now so
    // slow basemap requests cannot leave the starting view too zoomed in.
    fitOverviewRef.current = fitInitialOverview;
    fitInitialOverview();
    const resizeMap = () => map.resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resizeMap) : null;
    if (rootRef.current) observer?.observe(rootRef.current);
    window.addEventListener('orientationchange', resizeMap);
    window.addEventListener('pageshow', resizeMap);


    const onMapClick = (event: maplibregl.MapMouseEvent) => {
      if (hasDraftRef.current) return;
      if (choosingExplorePointRef.current) { handlersRef.current.onExplorePoint({ lng:event.lngLat.lng, lat:event.lngLat.lat }); return; }
      if (choosingRouteStartRef.current) {
        handlersRef.current.onRouteStart({ lng: event.lngLat.lng, lat: event.lngLat.lat });
        return;
      }
      if (placingRef.current) handlersRef.current.onProposePin({ lng: event.lngLat.lng, lat: event.lngLat.lat });
    };
    map.on('click', onMapClick);
    const onDoubleClick = (event: maplibregl.MapMouseEvent) => {
      event.preventDefault();
      if (hasDraftRef.current) return;
      if (choosingExplorePointRef.current) { handlersRef.current.onExplorePoint({lng:event.lngLat.lng,lat:event.lngLat.lat}); return; }
      if (choosingRouteStartRef.current) {
        handlersRef.current.onRouteStart({ lng: event.lngLat.lng, lat: event.lngLat.lat });
        return;
      }
      if (!window.matchMedia('(pointer: coarse)').matches) {
        handlersRef.current.onProposePin({ lng: event.lngLat.lng, lat: event.lngLat.lat });
      }
    };
    map.on('dblclick', onDoubleClick);
    const onContextMenu = (event: maplibregl.MapMouseEvent) => event.preventDefault();
    map.on('contextmenu', onContextMenu);

    const onMouseMove = () => {
      map.getCanvas().style.cursor = placingRef.current || choosingRouteStartRef.current || choosingExplorePointRef.current ? 'crosshair' : '';
    };
    map.on('mousemove', onMouseMove);
    // No automatic label scan: only the explicit curated 54 (plus personal
    // custom pins) are allowed to become app markers.

    let pressTimer: ReturnType<typeof setTimeout> | null = null;
    let startX = 0;
    let startY = 0;
    let justLongPressed = false;
    const canvas = map.getCanvas();
    const cancel = () => {
      if (pressTimer !== null) clearTimeout(pressTimer);
      pressTimer = null;
    };
    const down = (event: PointerEvent) => {
      // Long-press is deliberately touch-only; desktop users double-click.
      if (hasDraftRef.current || placingRef.current || choosingRouteStartRef.current || choosingExplorePointRef.current || event.pointerType !== 'touch' || event.button !== 0) return;
      startX = event.clientX;
      startY = event.clientY;
      cancel();
      pressTimer = setTimeout(() => {
        justLongPressed = true;
        const bounds = canvas.getBoundingClientRect();
        const position = map.unproject([startX - bounds.left, startY - bounds.top]);
        handlersRef.current.onProposePin({ lng: position.lng, lat: position.lat });
        cancel();
      }, 620);
    };
    const move = (event: PointerEvent) => {
      if (Math.hypot(event.clientX - startX, event.clientY - startY) > 12) cancel();
    };
    const up = () => cancel();
    const preventSyntheticTap = (event: MouseEvent) => {
      if (justLongPressed) {
        event.stopImmediatePropagation();
        event.preventDefault();
        justLongPressed = false;
      }
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointerleave', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('click', preventSyntheticTap, true);

    return () => {
      cancel();
      map.off('click', onMapClick);
      map.off('dblclick', onDoubleClick);
      map.off('contextmenu', onContextMenu);
      map.off('mousemove', onMouseMove);
      map.off('style.load', onStyleLoad);
      observer?.disconnect();
      window.removeEventListener('orientationchange', resizeMap);
      window.removeEventListener('pageshow', resizeMap);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointerleave', up);
      canvas.removeEventListener('pointercancel', up);
      markerRefs.current.forEach(m => m.remove());
      markerElementRefs.current.clear();
      popupRef.current?.remove();
      draftMarkerRef.current?.remove();
      routeStartMarkerRef.current?.remove();
      liveMarkerRef.current?.remove();
      destinationMarkerRef.current?.remove();
      mapRef.current = null;
      fitOverviewRef.current = () => {};
      map.remove();
    };
  }, []);

  // Keep MapLibre's geographic transform separate from visual effects.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRefs.current.forEach(marker => marker.remove());
    markerRefs.current = [];
    markerElementRefs.current.clear();

    const markerData: Array<{ place:Place; anchor:HTMLDivElement; hitTarget:HTMLButtonElement; priority:number }> = [];
    places.forEach(place => {
      // Only curated places and explicitly created custom pins arrive here.
      const canonicalName = place.name.trim().toLowerCase();
      const reliableName = RELIABLE_PIN_NAMES.has(canonicalName);
      const featuredName = FEATURED_PIN_NAMES.has(canonicalName);
      // All curated destinations have stable IDs and are rendered as app pins.
      // Visibility and decluttering below decide which are displayed.
      // M5.7: Middlesex College and the Grad Club are distinct approved
      // destinations; close-zoom decluttering keeps both accessible.
      const count = memories.filter(memory => memory.placeId === place.id).length;
      const visited = visitedIds.has(place.id);
      const starred = !visited && exploreIds.has(place.id);
      const featured = featuredPinIds.has(place.id) || featuredName;
      const anchor = document.createElement('div');
      anchor.className = 'capsule-marker-anchor';
      const hitTarget = document.createElement('button');
      hitTarget.type = 'button';
      hitTarget.className = 'capsule-pin-hit';
      hitTarget.setAttribute('aria-label', `${place.name}${visited ? count ? `, visited, ${count} memories` : ', visited' : ', not yet visited'}`);
      hitTarget.title = place.name;
      const visual = document.createElement('span');
      visual.className = [
        'capsule-pin',
        visited ? 'capsule-pin--memory' : starred ? 'capsule-pin--starred' : 'capsule-pin--landmark',
        visited && place.id === recentlyVisitedId ? 'capsule-pin--just-visited' : '',
        place.kind === 'custom' ? 'capsule-pin--custom' : '',
        featured ? 'capsule-pin--featured' : '',
        mode === 'explore' && !visited && place.kind === 'landmark' && !starred ? 'capsule-pin--explore' : '',
        mode === 'memories' && !visited && !starred && !featured ? 'capsule-pin--quiet' : '',
        mode === 'explore' && visited && !starred ? 'capsule-pin--quiet-in-explore' : '',
        ((mode === 'wishlist' && !starred) ||
          (mode === 'explore' && (visited || starred || !isExploreEligible(place)))) && place.id !== selectedPlaceId
          ? 'capsule-pin--deemphasized' : '',
      ].filter(Boolean).join(' ');
      visual.innerHTML = visited ? '<span aria-hidden="true">✓</span>' : starred ? '<span aria-hidden="true">★</span>'
        : featured ? '<span aria-hidden="true" class="pin-dot"></span>'
        : '<span aria-hidden="true" class="pin-dot"></span>';
      hitTarget.addEventListener('click', event => {
        event.stopPropagation();
        if (choosingRouteStartRef.current) { handlersRef.current.onRouteStart({lng: place.lng, lat: place.lat}); return; }
        if (choosingExplorePointRef.current) { handlersRef.current.onExplorePoint({lng: place.lng, lat: place.lat}); return; }
        handlersRef.current.onSelect(place.id);
      });
      hitTarget.addEventListener('dblclick', event => {
        event.stopPropagation();
        event.preventDefault();
      });
      hitTarget.append(visual);
      anchor.append(hitTarget);
      markerElementRefs.current.set(place.id, { visual, anchor });
      const marker = new maplibregl.Marker({ element: anchor, anchor: 'bottom' })
        .setLngLat([place.lng, place.lat]).addTo(map);
      markerRefs.current.push(marker);
      const priority = starred ? 110 : visited ? 100 : featured ? 85 : alwaysPinIds.has(place.id) || reliableName ? 78 : place.kind === 'landmark' ? 55 : 30;
      markerData.push({place,anchor,hitTarget,priority});
    });

    // A map-wide collision rule used to hide distinct locations, then render
    // a numeric badge and chooser. Zooming in should reveal real, individual
    // pins instead. Only the *inner* hit target is ever shifted: the anchor
    // and its MapLibre-controlled position/transform remain untouched.
    const syncVisibility = () => {
      const zoom = map.getZoom();
      const detailed = zoom >= 17.15;
      const width = map.getContainer().clientWidth;
      const height = map.getContainer().clientHeight;
      const positions = markerData.map(item => {
        const point = map.project([item.place.lng, item.place.lat]);
        return {item, x:point.x, y:point.y, dx:0, dy:0};
      });

      // At detailed zoom, 'spiderfy' truly coincident/very-close positions.
      // All individual buttons remain independently clickable.
      if (detailed) {
        const visited = new Set<number>();
        for (let index=0; index<positions.length; index++) {
          if (visited.has(index)) continue;
          const group = [index]; visited.add(index);
          for (let cursor=0; cursor<group.length; cursor++) {
            const base = positions[group[cursor]];
            for (let next=0; next<positions.length; next++) {
              if (visited.has(next)) continue;
              if (Math.hypot(positions[next].x-base.x,positions[next].y-base.y) < 31) {
                group.push(next); visited.add(next);
              }
            }
          }
          if (group.length < 2) continue;
          // Cap the radial distance to avoid misleading geographic offsets.
          group.sort((a,b) => positions[a].item.place.id.localeCompare(positions[b].item.place.id));
          const cx = group.reduce((sum,i)=>sum+positions[i].x,0)/group.length;
          const cy = group.reduce((sum,i)=>sum+positions[i].y,0)/group.length;
          const radius = Math.min(33, 18+group.length*3);
          group.forEach((i,j) => {
            const angle = -Math.PI/2 + j*Math.PI*2/group.length;
            const targetX = cx+Math.cos(angle)*radius;
            const targetY = cy+Math.sin(angle)*radius;
            positions[i].dx = targetX-positions[i].x;
            positions[i].dy = targetY-positions[i].y;
          });
        }
      }

      const placed: Array<{x:number;y:number}> = [];
      const ordered = [...positions].sort((a,b) => {
        const priority = (point:typeof a) => {
          if (point.item.place.id === selectedRef.current) return 1000;
          if (mode === 'wishlist' && exploreIds.has(point.item.place.id)) return 500+point.item.priority;
          if (mode === 'explore' && !visitedIds.has(point.item.place.id) && isExploreEligible(point.item.place)) return 450+point.item.priority;
          return point.item.priority;
        };
        return priority(b)-priority(a);
      });
      ordered.forEach(({item,x,y,dx,dy}) => {
        const starred = exploreIds.has(item.place.id);
        const visited = visitedIds.has(item.place.id);
        const notable = featuredPinIds.has(item.place.id) || FEATURED_PIN_NAMES.has(item.place.name.toLowerCase()) || alwaysPinIds.has(item.place.id) || RELIABLE_PIN_NAMES.has(item.place.name.toLowerCase());
        const personallyRelevant = starred || visited || item.place.kind === 'custom';
        const minZoom = personallyRelevant || item.place.id === 'western-ontario-hall' ? 0 : notable ? 13.6 : item.place.kind === 'landmark' ? 15.25 : 16.45;
        const shownX = x+dx, shownY=y+dy;
        const onscreen = shownX > -38 && shownY > -38 && shownX < width+38 && shownY < height+38;
        const collides = !detailed && placed.some(p => Math.hypot(p.x-shownX,p.y-shownY) < 38);
        const show = onscreen && (item.place.id === selectedRef.current || (zoom >= minZoom && !collides));
        item.hitTarget.style.transform = detailed && (dx || dy) ? `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)` : '';
        item.anchor.style.visibility = show ? 'visible' : 'hidden';
        item.anchor.style.pointerEvents = show ? 'auto' : 'none';
        item.anchor.style.zIndex = starred ? '5' : visited ? '4' : '';
        if (show) placed.push({x:shownX,y:shownY});
      });
    };
    updateVisibilityRef.current = syncVisibility;
    syncVisibility();
    map.on('zoom', syncVisibility);
    map.on('moveend', syncVisibility);
    map.on('resize', syncVisibility);
    return () => {
      updateVisibilityRef.current = () => {};
      map.off('zoom',syncVisibility);
      map.off('moveend',syncVisibility);
      map.off('resize',syncVisibility);
    };
  }, [places, memories, mode, exploreIds, featuredPinIds, alwaysPinIds, visitedIds, recentlyVisitedId]);

  useEffect(() => {
    markerElementRefs.current.forEach(({ visual, anchor }, id) => {
      const isSelected = id === selectedPlaceId;
      visual.classList.toggle('capsule-pin--selected', isSelected);
      anchor.classList.toggle('capsule-marker-anchor--selected', isSelected);
    });
    updateVisibilityRef.current();
  }, [selectedPlaceId, places, memories, mode]);

  useEffect(() => {
    const map = mapRef.current;
    popupRef.current?.remove();
    popupRef.current = null;
    if (!map || !selectedPlaceId || draftCoords) return;

    const place = places.find(item => item.id === selectedPlaceId);
    if (!place) return;
    const entries = memoriesLoggedAt(place.id, memories);
    const popup = document.createElement('div');
    popup.className = 'pin-popup pin-popup--stack';
    const header = document.createElement('div');
    header.className = 'pin-popup__header';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'pin-popup__close';
    close.setAttribute('aria-label', 'Close memory preview');
    close.textContent = '×';
    close.addEventListener('click', () => handlersRef.current.onDeselect());
    header.append(close);
    const eyebrow = document.createElement('span');
    eyebrow.className = 'pin-popup__eyebrow';
    eyebrow.textContent = visitedIds.has(place.id) ? '✓ VISITED' : exploreIds.has(place.id) ? '★ WANT TO VISIT' : place.kind === 'custom' ? '✦ Your special spot' : categoryForPlace(place);
    const title = document.createElement('h3');
    title.textContent = place.name;
    const titleRow = document.createElement('div');
    titleRow.className = 'cc-popup-title-row';
    titleRow.append(title);
    if (visitedIds.has(place.id)) {
      const checked = document.createElement('span');
      checked.className = 'cc-title-visited';
      checked.textContent = '✓';
      checked.setAttribute('aria-label', 'Visited');
      titleRow.append(checked);
    } else {
      const star = document.createElement('button');
      star.type='button'; star.className='cc-star-title';
      star.setAttribute('aria-label', exploreIds.has(place.id) ? 'Remove from Places I Want to Visit' : 'Add to Places I Want to Visit');
      star.setAttribute('aria-pressed', String(exploreIds.has(place.id)));
      star.textContent = exploreIds.has(place.id) ? '★' : '☆';
      star.addEventListener('click', () => handlersRef.current.onExploreToggle(place.id));
      titleRow.append(star);
    }
    header.append(eyebrow, titleRow);
    if (starFeedback?.id === place.id) {
      const feedback = document.createElement('small');
      feedback.className='cc-star-feedback'; feedback.setAttribute('role','status');
      feedback.textContent=starFeedback.added ? 'Added to Places I Want to Visit' : 'Removed from Places I Want to Visit';
      header.append(feedback);
    }
    popup.append(header);

    // A short editorial preview lets students see that the place has ideas
    // before opening the full memory/place reader. Never turn it into a task.
    const ideas = suggestedActivitiesFor(place.id);
    if (ideas.length) {
      const tip = document.createElement('div');
      tip.className = 'pin-popup__idea';
      const label = document.createElement('strong');
      label.textContent = '✧ While you’re here';
      const summary = document.createElement('p');
      summary.textContent = ideas[0];
      tip.append(label, summary);
      popup.append(tip);
    }

    const urls: string[] = [];
    if (entries.length) {
      const scroll = document.createElement('div');
      scroll.className = 'pin-popup__memories';
      scroll.setAttribute('aria-label', `${entries.length} memories, newest entry first`);
      // Prevent scrolling the list from zooming the map beneath it.
      scroll.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
      scroll.addEventListener('touchmove', e => e.stopPropagation(), { passive: true });
      entries.forEach((entry, index) => {
        const item = document.createElement('article');
        item.className = 'pin-popup__memory';
        const meta = document.createElement('div');
        meta.className = 'pin-popup__memory-meta';
        const when = document.createElement('span');
        when.textContent = entry.eventDate ? shortDate(entry.eventDate) : 'Date not added';
        meta.append(when);
        if (index === 0 && entries.length > 1) {
          const latest = document.createElement('span');
          latest.className = 'pin-popup__latest';
          latest.textContent = 'Latest logged';
          meta.append(latest);
        }
        item.append(meta);
        const photo = photos.filter(p => p.memoryId === entry.id).sort((a, b) => a.order - b.order)[0];
        if (photo) {
          const url = URL.createObjectURL(photo.data);
          urls.push(url);
          const image = document.createElement('img');
          image.className = 'pin-popup__photo';
          image.src = url;
          image.alt = `Photo for memory from ${when.textContent}`;
          item.append(image);
        }
        const excerpt = document.createElement('p');
        excerpt.className = 'pin-popup__excerpt';
        excerpt.textContent = entry.text;
        item.append(excerpt);
        scroll.append(item);
      });
      popup.append(scroll);
    } else {
      const empty = document.createElement('p');
      empty.className = 'pin-popup__empty';
      empty.textContent = visitedIds.has(place.id) ? 'You have checked off this place. Add a memory whenever you like.' : 'No memories here yet. Your story could start here.';
      popup.append(empty);
    }

    const actions = document.createElement('div');
    actions.className = 'pin-popup__actions';
    const open = document.createElement('button');
    open.type = 'button';
    open.textContent = entries.length ? 'View memories' : 'View place';
    open.addEventListener('click', () => handlersRef.current.onOpen(place.id));
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'pin-popup__add';
    add.textContent = '+ Add memory';
    add.addEventListener('click', () => handlersRef.current.onAdd(place.id));
    actions.append(open, add);
    const navigate = document.createElement('button');
    navigate.type = 'button';
    navigate.className = 'pin-popup__directions';
    navigate.textContent = '↗ Directions';
    navigate.addEventListener('click', () => handlersRef.current.onDirections(place.id));
    actions.append(navigate);
    popup.append(actions);

    // M5.2: selected-place previews are map-relative DOM overlays, not
    // MapLibre popups. MapLibre's side anchors vertically center tall cards,
    // which could place the top of the card *above* the visible viewport.
    // Positioning after layout means both short and photo-heavy cards fit.
    const container = map.getContainer();
    const host = document.createElement('section');
    host.className = 'capsule-place-preview';
    host.setAttribute('aria-label', `Preview for ${place.name}`);
    host.dataset.placement = 'right';
    host.append(popup);
    host.addEventListener('wheel', event => event.stopPropagation(), { passive: true });
    host.addEventListener('touchmove', event => event.stopPropagation(), { passive: true });
    container.append(host);
    popupRef.current = host;

    // Avoid global map pans on selection: the geographic marker remains at
    // the precise location the user clicked, even at viewport edges.
    const position = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width < 120 || height < 120) return;
      const point = map.project([place.lng, place.lat]);
      const px = point.x;
      const py = point.y;
      const visible = px >= 0 && px <= width && py >= 0 && py <= height;
      host.hidden = !visible;
      if (!visible) return;

      const sizing = choosePreviewSize(width, px);
      host.style.width = `${Math.floor(sizing.width)}px`;
      host.style.maxHeight = `${Math.max(110, height - 24)}px`;
      const cardHeight = host.offsetHeight;
      const layout = layoutPreview(width, height, px, py, sizing.width, cardHeight, sizing);
      host.dataset.placement = layout.placement;
      host.style.left = `${Math.round(layout.left)}px`;
      host.style.top = `${Math.round(layout.top)}px`;

    };
    position();
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(position) : null;
    resize?.observe(host);
    map.on('move', position);
    map.on('resize', position);
    return () => {
      resize?.disconnect();
      map.off('move', position);
      map.off('resize', position);
      host.remove();
      if (popupRef.current === host) popupRef.current = null;
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [selectedPlaceId, places, memories, photos, draftCoords, exploreIds, visitedIds, starFeedback]);

  useEffect(() => {
    const map = mapRef.current;
    setDraftHost(null);
    draftMarkerRef.current?.remove();
    draftMarkerRef.current = null;
    if (!map || !draftCoords) return;

    const anchor = document.createElement('div');
    anchor.className = 'capsule-marker-anchor capsule-marker-anchor--draft';
    anchor.setAttribute('aria-label', 'Unsaved memory location');
    const visual = document.createElement('span');
    visual.className = 'capsule-draft-pin';
    visual.textContent = '✦';
    anchor.append(visual);
    draftMarkerRef.current = new maplibregl.Marker({ element: anchor, anchor: 'bottom' })
      .setLngLat([draftCoords.lng, draftCoords.lat]).addTo(map);

    const host = document.createElement('div');
    host.addEventListener('wheel', event => event.stopPropagation(), { passive: true });
    host.addEventListener('touchmove', event => event.stopPropagation(), { passive: true });
    const isMobile = window.matchMedia('(max-width: 700px)').matches;
    const container = map.getContainer();
    if (isMobile) {
      host.className = 'capsule-draft-mobile';
      container.append(host);
      const point = map.project([draftCoords.lng, draftCoords.lat]);
      const targetY = Math.max(135, container.clientHeight * 0.23);
      // Keep the tentative pin above the mobile sheet. No temporary location is saved until submission.
      if (point.y > targetY) map.panBy([0, point.y - targetY], { duration: 350 });
    } else {
      // A fixed-height, map-relative portal avoids MapLibre's vertically centered side popup
      // (which used to disappear past the viewport edge for pins near the top).
      host.className = 'capsule-draft-desktop';
      container.append(host);
    }

    const positionDesktopEditor = () => {
      if (isMobile) return;
      const { clientWidth: width, clientHeight: height } = container;
      const point = map.project([draftCoords.lng, draftCoords.lat]);
      const leftSpace = point.x - 28;
      const rightSpace = width - point.x - 28;
      const side = rightSpace >= leftSpace ? 'left' : 'right'; // popup attachment side
      const freeSpace = Math.max(leftSpace, rightSpace);
      const popupWidth = Math.max(220, Math.min(420, freeSpace - 14, width - 24));
      const popupHeight = Math.min(700, height - 24);
      const desiredLeft = side === 'left' ? point.x + 28 : point.x - popupWidth - 28;
      const left = Math.max(12, Math.min(desiredLeft, width - popupWidth - 12));
      const idealTop = point.y - popupHeight / 2;
      const top = Math.max(12, Math.min(idealTop, height - popupHeight - 12));
      host.style.width = `${popupWidth}px`;
      host.style.height = `${popupHeight}px`;
      host.style.left = `${left}px`;
      host.style.top = `${top}px`;
      host.dataset.side = side;
      // The connector follows the true pin position even when the editor is edge-clamped.
      host.style.setProperty('--connector-y', `${Math.max(14, Math.min(popupHeight - 14, point.y - top))}px`);
    };
    positionDesktopEditor();
    map.on('move', positionDesktopEditor);
    map.on('resize', positionDesktopEditor);
    setDraftHost(host);
    return () => {
      map.off('move', positionDesktopEditor);
      map.off('resize', positionDesktopEditor);
      draftMarkerRef.current?.remove();
      draftMarkerRef.current = null;
      host.remove();
    };
  }, [draftCoords?.lat, draftCoords?.lng]);


  // Explore list and destination searches can explicitly focus the map without
  // making every pin click unexpectedly recenter it.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    map.easeTo({ center: [focusTarget.lng, focusTarget.lat], zoom: Math.max(map.getZoom(), 17.3), duration: 450 });
  }, [focusTarget]);

  // Explicit list-item navigation returns to the SAME initial campus overview
  // when its popup/details are dismissed, without resetting ordinary map pans.
  useEffect(() => {
    if (overviewRequest > 0) fitOverviewRef.current(520);
  }, [overviewRequest]);

  // Route geometry is a real pedestrian path returned by a routing engine.
  // Never draw a misleading straight line when routing fails.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const updateRoute = () => {
      const currentStyle = map.getStyle();
      if (!currentStyle) return;
      const feature = {
        type: 'Feature' as const,
        properties: {},
        geometry: { type: 'LineString' as const, coordinates: route?.coordinates ?? [] },
      };
      const data = { type: 'FeatureCollection' as const, features: route ? [feature] : [] };
      const existing = map.getSource('capsule-walking-route') as maplibregl.GeoJSONSource | undefined;
      if (existing) existing.setData(data);
      else {
        map.addSource('capsule-walking-route', { type: 'geojson', data });
        const firstSymbol = currentStyle.layers?.find(layer => layer.type === 'symbol')?.id;
        map.addLayer({ id: 'capsule-route-outline', type: 'line', source: 'capsule-walking-route',
          paint: { 'line-color': '#fffbf5', 'line-width': 9, 'line-opacity': .92 },
          layout: { 'line-cap': 'round', 'line-join': 'round' } }, firstSymbol);
        map.addLayer({ id: 'capsule-route-line', type: 'line', source: 'capsule-walking-route',
          paint: { 'line-color': '#287fba', 'line-width': 5, 'line-opacity': .96 },
          layout: { 'line-cap': 'round', 'line-join': 'round' } }, firstSymbol);
      }
      if (route && route.coordinates.length >= 2) {
        const bounds = new maplibregl.LngLatBounds();
        route.coordinates.forEach(point => bounds.extend(point));
        const mobile = window.matchMedia('(max-width:700px)').matches;
        map.fitBounds(bounds, { padding: mobile ? { top: 250, bottom: 65, left: 35, right: 35 } :
          { top: 70, bottom: 90, left: 350, right: 60 }, maxZoom: 17.6, duration: 500 });
      }
    };
    if (map.isStyleLoaded()) updateRoute();
    else map.once('load', updateRoute);
    return () => { map.off('load', updateRoute); };
  }, [route]);

  // Start, destination (for label-only places) and real GPS position remain
  // anchored to their coordinates as the user pans or zooms.
  useEffect(() => {
    const map = mapRef.current;
    routeStartMarkerRef.current?.remove();
    routeStartMarkerRef.current = null;
    if (!map || !routeStart) return;
    const node = document.createElement('div');
    node.className = 'capsule-route-start';
    node.title = 'Walking route starts here';
    routeStartMarkerRef.current = new maplibregl.Marker({ element: node, anchor: 'center' })
      .setLngLat([routeStart.lng, routeStart.lat]).addTo(map);
    return () => { routeStartMarkerRef.current?.remove(); routeStartMarkerRef.current = null; };
  }, [routeStart]);

  useEffect(() => {
    const map = mapRef.current;
    destinationMarkerRef.current?.remove();
    destinationMarkerRef.current = null;
    // Curated and custom destinations already have exactly one app pin.
    // Keep the separate route marker only for historic, non-curated destinations.
    if (!map || !routeTarget || routeTarget.kind !== 'secondary' || isExploreEligible(routeTarget)) return;
    const node = document.createElement('div');
    node.className = 'capsule-route-destination';
    node.textContent = '✦';
    node.title = `Destination: ${routeTarget.name}`;
    destinationMarkerRef.current = new maplibregl.Marker({ element: node, anchor: 'bottom' })
      .setLngLat([routeTarget.lng, routeTarget.lat]).addTo(map);
    return () => { destinationMarkerRef.current?.remove(); destinationMarkerRef.current = null; };
  }, [routeTarget]);

  useEffect(() => {
    const map = mapRef.current;
    liveMarkerRef.current?.remove();
    liveMarkerRef.current = null;
    if (!map || !liveGps) return;
    const node = document.createElement('div');
    node.className = 'capsule-live-gps';
    node.title = 'Your latest GPS position';
    liveMarkerRef.current = new maplibregl.Marker({ element: node, anchor: 'center' })
      .setLngLat([liveGps.lng, liveGps.lat]).addTo(map);
    return () => { liveMarkerRef.current?.remove(); liveMarkerRef.current = null; };
  }, [liveGps]);

  return <>
    <div ref={rootRef} className={`map-canvas${placing || choosingRouteStart ? ' map-canvas--placing' : ''}`} aria-label="Interactive Western University campus map" />
    <div className="cc-map-attribution">Map: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a></div>
    {draftHost && draftEditor && createPortal(draftEditor, draftHost)}
  </>;
}
