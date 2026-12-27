import { useEffect, useRef } from 'react';
import maplibregl, { type Map as MapLibreMap, type Marker, type Popup } from 'maplibre-gl';
import type { Coordinates, MapMode, Memory, MemoryPhoto, Place } from '../lib/types';
import { WESTERN } from '../lib/places';
import { memoriesFor, shortDate } from '../lib/db';

type Props = {
  places: Place[];
  memories: Memory[];
  photos: MemoryPhoto[];
  mode: MapMode;
  selectedPlaceId: string | null;
  placing: boolean;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
  onAdd: (id: string) => void;
  onProposePin: (coordinates: Coordinates) => void;
};

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

export default function MapCanvas({
  places, memories, photos, mode, selectedPlaceId, placing,
  onSelect, onOpen, onAdd, onProposePin,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRefs = useRef<Marker[]>([]);
  const markerElementRefs = useRef<Map<string, { visual: HTMLSpanElement; anchor: HTMLDivElement }>>(new Map());
  const popupRef = useRef<Popup | null>(null);
  const handlersRef = useRef({ onSelect, onOpen, onAdd, onProposePin });
  const placingRef = useRef(placing);

  useEffect(() => {
    handlersRef.current = { onSelect, onOpen, onAdd, onProposePin };
    placingRef.current = placing;
  }, [onSelect, onOpen, onAdd, onProposePin, places, memories, placing]);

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
    // Double-click creates a personal memory instead of unexpectedly zooming.
    map.doubleClickZoom.disable();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    // Explicit tap-to-place mode is a mobile-friendly alternative to a long press.
    const onMapClick = (event: maplibregl.MapMouseEvent) => {
      if (placingRef.current) {
        handlersRef.current.onProposePin({ lng: event.lngLat.lng, lat: event.lngLat.lat });
      }
    };
    map.on('click', onMapClick);
    const onDoubleClick = (event: maplibregl.MapMouseEvent) => {
      // On touch devices long-press and the explicit button are more reliable.
      if (placingRef.current || window.matchMedia('(pointer: coarse)').matches) return;
      event.preventDefault();
      handlersRef.current.onProposePin({ lng: event.lngLat.lng, lat: event.lngLat.lat });
    };
    map.on('dblclick', onDoubleClick);
    // Long-press shouldn't open a browser context menu. Right-click alone
    // should not accidentally create a memory.
    const onContextMenu = (event: maplibregl.MapMouseEvent) => event.preventDefault();
    map.on('contextmenu', onContextMenu);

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
      if (placingRef.current || event.button !== 0) return;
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
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointerleave', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('click', preventSyntheticTap, true);
      markerRefs.current.forEach((m) => m.remove());
      markerElementRefs.current.clear();
      popupRef.current?.remove();
      mapRef.current = null;
      map.remove();
    };
  }, []);

  // Keep map positioning and visual transformations on DIFFERENT elements.
  // MapLibre positions the outer marker using a CSS transform; rotating/scaling
  // that same element makes the marker drift away from its geographic point.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRefs.current.forEach((marker) => marker.remove());
    markerRefs.current = [];
    markerElementRefs.current.clear();

    places.forEach((place) => {
      const count = memories.filter((memory) => memory.placeId === place.id).length;

      // MapLibre controls ONLY this outer anchor's position and transform.
      const anchor = document.createElement('div');
      anchor.className = 'capsule-marker-anchor';

      // The hit target has a stable 44×44 size, independent of pin style.
      const hitTarget = document.createElement('button');
      hitTarget.type = 'button';
      hitTarget.className = 'capsule-pin-hit';
      hitTarget.setAttribute('aria-label', `${place.name}${count ? `, ${count} memories` : ', not yet visited'}`);
      hitTarget.title = place.name;

      // Only the inner visual may be rotated or decorated by our CSS.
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

      hitTarget.addEventListener('click', (event) => {
        event.stopPropagation();
        handlersRef.current.onSelect(place.id);
      });
      // Double-click is reserved for empty map locations, not existing pins.
      hitTarget.addEventListener('dblclick', (event) => {
        event.stopPropagation();
        event.preventDefault();
      });
      hitTarget.append(visual);
      anchor.append(hitTarget);
      markerElementRefs.current.set(place.id, { visual, anchor });
      markerRefs.current.push(new maplibregl.Marker({ element: anchor, anchor: 'bottom' })
        .setLngLat([place.lng, place.lat]).addTo(map));
    });

    // Recreate markers only when their DATA changes; selection alone must
    // not destroy/recreate the DOM node being clicked or hovered.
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
    if (!map || !selectedPlaceId) return;

    const place = places.find((item) => item.id === selectedPlaceId);
    if (!place) return;
    const entries = memoriesFor(place.id, memories);
    const popup = document.createElement('div');
    popup.className = 'pin-popup';
    const eyebrow = document.createElement('span');
    eyebrow.className = 'pin-popup__eyebrow';
    eyebrow.textContent = place.kind === 'custom' ? '✦ Your special spot' : place.category || 'Western';
    const title = document.createElement('h3');
    title.textContent = place.name;
    popup.append(eyebrow, title);
    let previewUrl: string | null = null;
    if (entries.length) {
      const preview = photos.filter(photo => photo.memoryId === entries[0].id).sort((a, b) => a.order - b.order)[0];
      if (preview) {
        previewUrl = URL.createObjectURL(preview.data);
        const image = document.createElement('img');
        image.className = 'pin-popup__photo';
        image.alt = 'A photo from this memory';
        image.src = previewUrl;
        popup.append(image);
      }
      const excerpt = document.createElement('p');
      excerpt.className = 'pin-popup__excerpt';
      excerpt.textContent = `“${entries[0].text.slice(0, 105)}${entries[0].text.length > 105 ? '…' : ''}”`;
      const meta = document.createElement('span');
      meta.className = 'pin-popup__meta';
      meta.textContent = `${entries.length} ${entries.length === 1 ? 'memory' : 'memories'} · ${entries[0].eventDate ? shortDate(entries[0].eventDate) : 'A moment saved'}`;
      popup.append(excerpt, meta);
    } else {
      const hint = document.createElement('p');
      hint.className = 'pin-popup__empty';
      hint.textContent = 'No memories here yet. Your story could start here.';
      popup.append(hint);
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
    popup.append(actions);

    // Keep the location visible: the preview sits horizontally beside the pin.
    // Choose whichever side has more space, so edge pins remain usable.
    const projected = map.project([place.lng, place.lat]);
    const containerWidth = map.getContainer().clientWidth;
    const anchor = projected.x < containerWidth / 2 ? 'left' : 'right';
    const availableSide = anchor === 'left' ? containerWidth - projected.x : projected.x;
    const popupWidth = Math.min(260, Math.max(140, Math.floor(availableSide - 30)));
    const offsetX = anchor === 'left' ? 18 : -18;
    popupRef.current = new maplibregl.Popup({
      closeButton: true,
      closeOnClick: false,
      anchor,
      offset: [offsetX, -20],
      maxWidth: `${popupWidth}px`,
      className: `capsule-popup capsule-popup--side${popupWidth < 205 ? ' capsule-popup--compact' : ''}`,
    }).setLngLat([place.lng, place.lat]).setDOMContent(popup).addTo(map);

    // Do not recenter the map when selecting a pin: the popup should appear
    // attached to its location without making the map jump.
    return () => {
      popupRef.current?.remove();
      popupRef.current = null;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [selectedPlaceId, places, memories, photos]);

  return <div ref={rootRef} className={`map-canvas${placing ? ' map-canvas--placing' : ''}`} aria-label="Interactive Western University campus map" />;
}
