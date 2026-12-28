import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import maplibregl, { type Map as MapLibreMap, type Marker, type Popup } from 'maplibre-gl';
import type { Coordinates, MapMode, Memory, MemoryPhoto, Place } from '../lib/types';
import type { WalkingRoute } from '../lib/routing';
import { WESTERN } from '../lib/places';
import { memoriesLoggedAt, shortDate } from '../lib/db';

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
  onLabelSelect: (place: Place) => void;
  onOpen: (id: string) => void;
  onAdd: (id: string) => void;
  onProposePin: (coordinates: Coordinates) => void;
  onDirections: (id: string) => void;
  route?: WalkingRoute | null;
  routeStart?: Coordinates | null;
  routeTarget?: Place;
  liveGps?: Coordinates | null;
  choosingRouteStart: boolean;
  onRouteStart: (coords: Coordinates) => void;
  focusTarget?: Coordinates | null;
};

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const MAX_LABEL_DISTANCE_METERS = 110;

function distanceMeters(a: Coordinates, b: Coordinates) {
  const dy = (a.lat - b.lat) * 111_195;
  const dx = (a.lng - b.lng) * 111_195 * Math.cos(a.lat * Math.PI / 180);
  return Math.hypot(dx, dy);
}

function normalize(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function stableLabelId(name: string, coords: Coordinates) {
  return `western-label-${normalize(name).slice(0, 48)}-${coords.lat.toFixed(5)}-${coords.lng.toFixed(5)}`;
}

function featureCenter(feature: ReturnType<MapLibreMap['queryRenderedFeatures']>[number], fallback: Coordinates): Coordinates {
  if (feature.geometry.type === 'Point') {
    const [lng, lat] = feature.geometry.coordinates;
    return { lng, lat };
  }
  if (feature.geometry.type === 'MultiPoint' && feature.geometry.coordinates.length) {
    const [lng, lat] = feature.geometry.coordinates[0];
    return { lng, lat };
  }
  // Non-point features sometimes contain point-on-surface labels. Use the
  // click location instead of guessing an inaccurate polygon centroid.
  return fallback;
}

const excludedLabelLayer = /road|highway|motorway|tunnel|bridge|housenumber|country|province|state|continent|boundary|waterway|water_name|street|transportation_name/i;

export default function MapCanvas({
  places, memories, photos, mode, selectedPlaceId, placing,
  draftCoords, draftEditor, onSelect, onDeselect, onLabelSelect, onOpen, onAdd, onProposePin,
  onDirections, route, routeStart, routeTarget, liveGps, choosingRouteStart, onRouteStart, focusTarget,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRefs = useRef<Marker[]>([]);
  const markerElementRefs = useRef<Map<string, { visual: HTMLSpanElement; anchor: HTMLDivElement }>>(new Map());
  const popupRef = useRef<Popup | null>(null);
  const draftPopupRef = useRef<Popup | null>(null);
  const draftMarkerRef = useRef<Marker | null>(null);
  const handlersRef = useRef({ onSelect, onDeselect, onLabelSelect, onOpen, onAdd, onProposePin, onDirections, onRouteStart });
  const placesRef = useRef(places);
  const placingRef = useRef(placing);
  const hasDraftRef = useRef(Boolean(draftCoords));
  const choosingRouteStartRef = useRef(choosingRouteStart);
  const routeStartMarkerRef = useRef<Marker | null>(null);
  const liveMarkerRef = useRef<Marker | null>(null);
  const destinationMarkerRef = useRef<Marker | null>(null);
  const [draftHost, setDraftHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    handlersRef.current = { onSelect, onDeselect, onLabelSelect, onOpen, onAdd, onProposePin, onDirections, onRouteStart };
    placesRef.current = places;
    placingRef.current = placing;
    hasDraftRef.current = Boolean(draftCoords);
    choosingRouteStartRef.current = choosingRouteStart;
  }, [onSelect, onDeselect, onLabelSelect, onOpen, onAdd, onProposePin, onDirections, onRouteStart, places, placing, draftCoords, choosingRouteStart]);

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
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.doubleClickZoom.disable();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    /** Choose a *visible named place label*, not an arbitrary underlying polygon. */
    function namedLabel(event: maplibregl.MapMouseEvent): Place | null {
      if (!map.getStyle()?.layers?.length) return null;
      const layers = map.getStyle()?.layers
        ?.filter(layer => layer.type === 'symbol' && Boolean(layer.layout?.['text-field']) && !excludedLabelLayer.test(`${layer.id} ${layer['source-layer'] || ''}`))
        .map(layer => layer.id) ?? [];
      if (!layers.length) return null;
      const point = event.point;
      const results = map.queryRenderedFeatures([
        [point.x - 5, point.y - 5], [point.x + 5, point.y + 5],
      ], { layers });
      for (const result of results) {
        const rawName = result.properties?.name_en || result.properties?.name;
        if (typeof rawName !== 'string' || !rawName.trim() || rawName.trim().length > 100) continue;
        const name = rawName.trim();
        const coords = featureCenter(result, { lng: event.lngLat.lng, lat: event.lngLat.lat });
        // Match a known location first, so clicking the basemap's label never
        // creates a second diary for the same place.
        const existing = placesRef.current.find(place =>
          normalize(place.name) === normalize(name) && distanceMeters(place, coords) < MAX_LABEL_DISTANCE_METERS,
        );
        return existing || { id: stableLabelId(name, coords), name, kind: 'secondary', category: 'Campus place', ...coords };
      }
      return null;
    }

    const onMapClick = (event: maplibregl.MapMouseEvent) => {
      if (hasDraftRef.current) return;
      if (choosingRouteStartRef.current) {
        handlersRef.current.onRouteStart({ lng: event.lngLat.lng, lat: event.lngLat.lat });
        return;
      }
      const label = namedLabel(event);
      if (label) {
        handlersRef.current.onLabelSelect(label);
        return;
      }
      if (placingRef.current) handlersRef.current.onProposePin({ lng: event.lngLat.lng, lat: event.lngLat.lat });
    };
    map.on('click', onMapClick);
    const onDoubleClick = (event: maplibregl.MapMouseEvent) => {
      event.preventDefault();
      if (hasDraftRef.current) return;
      if (choosingRouteStartRef.current) {
        handlersRef.current.onRouteStart({ lng: event.lngLat.lng, lat: event.lngLat.lat });
        return;
      }
      const label = namedLabel(event);
      if (label) { handlersRef.current.onLabelSelect(label); return; }
      if (!window.matchMedia('(pointer: coarse)').matches) {
        handlersRef.current.onProposePin({ lng: event.lngLat.lng, lat: event.lngLat.lat });
      }
    };
    map.on('dblclick', onDoubleClick);
    const onContextMenu = (event: maplibregl.MapMouseEvent) => event.preventDefault();
    map.on('contextmenu', onContextMenu);

    const onMouseMove = (event: maplibregl.MapMouseEvent) => {
      if (placingRef.current || choosingRouteStartRef.current) { map.getCanvas().style.cursor = 'crosshair'; return; }
      map.getCanvas().style.cursor = namedLabel(event) ? 'pointer' : '';
    };
    map.on('mousemove', onMouseMove);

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
      if (hasDraftRef.current || placingRef.current || choosingRouteStartRef.current || event.pointerType !== 'touch' || event.button !== 0) return;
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
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointerleave', up);
      canvas.removeEventListener('pointercancel', up);
      markerRefs.current.forEach(m => m.remove());
      markerElementRefs.current.clear();
      popupRef.current?.remove();
      draftPopupRef.current?.remove();
      draftMarkerRef.current?.remove();
      routeStartMarkerRef.current?.remove();
      liveMarkerRef.current?.remove();
      destinationMarkerRef.current?.remove();
      mapRef.current = null;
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

    places.forEach(place => {
      // Secondary places deliberately have a clickable MAP LABEL, not a pin.
      if (place.kind === 'secondary') return;
      const count = memories.filter(memory => memory.placeId === place.id).length;
      const anchor = document.createElement('div');
      anchor.className = 'capsule-marker-anchor';
      const hitTarget = document.createElement('button');
      hitTarget.type = 'button';
      hitTarget.className = 'capsule-pin-hit';
      hitTarget.setAttribute('aria-label', `${place.name}${count ? `, ${count} memories` : ', not yet visited'}`);
      hitTarget.title = place.name;
      const visual = document.createElement('span');
      visual.className = [
        'capsule-pin',
        count ? 'capsule-pin--memory' : 'capsule-pin--landmark',
        place.kind === 'custom' ? 'capsule-pin--custom' : '',
        mode === 'explore' && !count && place.kind === 'landmark' ? 'capsule-pin--explore' : '',
        mode === 'memories' && !count ? 'capsule-pin--quiet' : '',
        mode === 'explore' && count ? 'capsule-pin--quiet-in-explore' : '',
      ].filter(Boolean).join(' ');
      visual.innerHTML = count ? '<span aria-hidden="true">♥</span>' : place.kind === 'custom'
        ? '<span aria-hidden="true">✦</span>'
        : '<span aria-hidden="true" class="pin-dot"></span>';
      hitTarget.addEventListener('click', event => {
        event.stopPropagation();
        handlersRef.current.onSelect(place.id);
      });
      hitTarget.addEventListener('dblclick', event => {
        event.stopPropagation();
        event.preventDefault();
      });
      hitTarget.append(visual);
      anchor.append(hitTarget);
      markerElementRefs.current.set(place.id, { visual, anchor });
      markerRefs.current.push(new maplibregl.Marker({ element: anchor, anchor: 'bottom' })
        .setLngLat([place.lng, place.lat]).addTo(map));
    });
  }, [places, memories, mode]);

  useEffect(() => {
    markerElementRefs.current.forEach(({ visual, anchor }, id) => {
      const isSelected = id === selectedPlaceId;
      visual.classList.toggle('capsule-pin--selected', isSelected);
      anchor.classList.toggle('capsule-marker-anchor--selected', isSelected);
    });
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
    eyebrow.textContent = place.kind === 'custom' ? '✦ Your special spot' : place.category || 'Western';
    const title = document.createElement('h3');
    title.textContent = place.name;
    header.append(eyebrow, title);
    popup.append(header);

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
      empty.textContent = 'No memories here yet. Your story could start here.';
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

    // All previews stay geographically anchored, including nameless-pin labels.
    const projected = map.project([place.lng, place.lat]);
    const width = map.getContainer().clientWidth;
    const anchor = projected.x < width / 2 ? 'left' : 'right';
    const available = anchor === 'left' ? width - projected.x : projected.x;
    const popupWidth = Math.min(295, Math.max(165, Math.floor(available - 30)));
    popupRef.current = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      anchor,
      offset: anchor === 'left' ? [18, -12] : [-18, -12],
      maxWidth: `${popupWidth}px`,
      className: `capsule-popup capsule-popup--side${popupWidth < 210 ? ' capsule-popup--compact' : ''}`,
    }).setLngLat([place.lng, place.lat]).setDOMContent(popup).addTo(map);

    return () => {
      popupRef.current?.remove();
      popupRef.current = null;
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [selectedPlaceId, places, memories, photos, draftCoords]);

  useEffect(() => {
    const map = mapRef.current;
    setDraftHost(null);
    draftPopupRef.current?.remove();
    draftPopupRef.current = null;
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
    if (isMobile) {
      host.className = 'capsule-draft-mobile';
      map.getContainer().append(host);
      const point = map.project([draftCoords.lng, draftCoords.lat]);
      const targetY = Math.max(135, map.getContainer().clientHeight * 0.23);
      // Keep the tentative pin visible *above* the mobile sheet.
      if (point.y > targetY) map.panBy([0, point.y - targetY], { duration: 350 });
    } else {
      const projected = map.project([draftCoords.lng, draftCoords.lat]);
      const width = map.getContainer().clientWidth;
      const side = projected.x < width / 2 ? 'left' : 'right';
      const available = side === 'left' ? width - projected.x : projected.x;
      const maxWidth = Math.min(420, Math.max(240, Math.floor(available - 28)));
      host.style.width = `${maxWidth - 4}px`;
      draftPopupRef.current = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        anchor: side,
        offset: side === 'left' ? [22, -14] : [-22, -14],
        maxWidth: `${maxWidth}px`,
        className: 'capsule-draft-popup',
      }).setLngLat([draftCoords.lng, draftCoords.lat]).setDOMContent(host).addTo(map);
    }
    setDraftHost(host);
    return () => {
      draftPopupRef.current?.remove();
      draftPopupRef.current = null;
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
    map.easeTo({ center: [focusTarget.lng, focusTarget.lat], zoom: Math.max(map.getZoom(), 16), duration: 450 });
  }, [focusTarget]);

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
    if (!map || !routeTarget || routeTarget.kind !== 'secondary') return;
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
    {draftHost && draftEditor && createPortal(draftEditor, draftHost)}
  </>;
}
