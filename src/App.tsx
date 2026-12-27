import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft, ArrowRight, BookHeart, Check, Compass, MapPin,
  Plus, Search, Sparkles, Trash2, X, ImagePlus,
} from 'lucide-react';
import MapCanvas from './components/MapCanvas';
import { MemoryPhotos, PhotoLightbox, usePhotoUrls } from './components/MemoryPhotos';
import { MAX_PHOTOS_PER_MEMORY, preparePhoto, type PreparedPhoto } from './lib/photos';
import { db, memoriesFor, shortDate } from './lib/db';
import { LANDMARKS } from './lib/places';
import type { Coordinates, MapMode, Memory, MemoryPhoto, Place, Tab } from './lib/types';

type Editor = { placeId?: string; coords?: Coordinates; memory?: Memory; returnTab?: Tab };
type MemoryDraft = { text: string; date?: string; placeName?: string; newPhotos: PreparedPhoto[]; removedPhotoIds: string[] };
const photosFor = (memoryId: string, photos: MemoryPhoto[]) => photos.filter(photo => photo.memoryId === memoryId).sort((a, b) => a.order - b.order);

function memoryCount(placeId: string, memories: Memory[]) {
  return memories.filter((memory) => memory.placeId === placeId).length;
}

function todayDate() {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export default function App() {
  const customPlaces = useLiveQuery(() => db.customPlaces.toArray(), [], []) ?? [];
  const memories = useLiveQuery(() => db.memories.toArray(), [], []) ?? [];
  const photos = useLiveQuery(() => db.photos.toArray(), [], []) ?? [];
  const places = useMemo(() => [...LANDMARKS, ...customPlaces], [customPlaces]);
  const placeLookup = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const visitedIds = useMemo(() => new Set(memories.map((memory) => memory.placeId)), [memories]);
  const visitedLandmarks = LANDMARKS.filter((p) => visitedIds.has(p.id)).length;

  const [tab, setTab] = useState<Tab>('map');
  const [mapMode, setMapMode] = useState<MapMode>('memories');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [inspectedPlaceId, setInspectedPlaceId] = useState<string | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [placing, setPlacing] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [lightbox, setLightbox] = useState<{ photos: MemoryPhoto[]; index: number } | null>(null);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 2600); return () => window.clearTimeout(timer); }, [toast]);

  const matchedPlaces = query.trim()
    ? places.filter((place) => place.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 7)
    : [];
  const sortedMemories = useMemo(() => [...memories].sort((a, b) =>
    (b.eventDate || b.createdAt).localeCompare(a.eventDate || a.createdAt)), [memories]);

  const selectPlace = (id: string) => {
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
  const openCapsule = () => {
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
    if (!editor || !value.text.trim()) return false;
    try {
      const memoryId = editor.memory?.id || crypto.randomUUID();
      let savedPlaceId = editor.placeId;
      const now = new Date().toISOString();
      // Atomic write: failed photo storage should not leave orphaned custom pins.
      await db.transaction('rw', db.customPlaces, db.memories, db.photos, async () => {
        if (editor.coords) {
          const newPlace: Place = {
            id: crypto.randomUUID(),
            name: value.placeName?.trim() || 'A little spot on campus',
            kind: 'custom',
            ...editor.coords,
          };
          await db.customPlaces.add(newPlace);
          savedPlaceId = newPlace.id;
        }
        if (!savedPlaceId) throw new Error('Choose a place first.');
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
      });
      setEditor(null);
      setError(null);
      setSelectedPlaceId(editor.returnTab === 'capsule' ? null : savedPlaceId || null);
      setTab(editor.returnTab || 'map');
      // M2 UX: keep the small marker preview; never force-open the detail drawer after saving.
      setInspectedPlaceId(null);
      setToast(editor.memory ? 'Memory updated ♡' : 'Memory tucked away ♡');
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save. Please try again.');
      return false;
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
    await db.customPlaces.delete(place.id);
    setInspectedPlaceId(null);
    setSelectedPlaceId(null);
  };

  const inspected = inspectedPlaceId ? placeLookup.get(inspectedPlaceId) : null;

  return (
    <div className="app-shell">
      <main className="viewport">
        {/* The map stays mounted while browsing the capsule so viewport and zoom are preserved. */}
        <div className={`map-screen ${tab === 'map' ? 'map-screen--visible' : ''}`}>
          <MapCanvas
            places={places}
            memories={memories}
            photos={photos}
            mode={mapMode}
            selectedPlaceId={selectedPlaceId}
            placing={placing}
            onSelect={selectPlace}
            onOpen={openPlace}
            onAdd={beginAdd}
            onProposePin={beginNewPin}
          />
          <header className="top-overlay">
            <div className="brand-line">
              <div>
                <div className="brand">campus capsule<span className="brand-spark">✳</span></div>
                <div className="brand-subtitle">Western University · Your little corner of the world</div>
              </div>
              <span className="brand-blob" aria-hidden="true">✦</span>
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
                    <button key={place.id} onClick={() => { selectPlace(place.id); setQuery(''); }}>
                      <MapPin size={16} />
                      <span>{place.name}<small>{place.kind === 'custom' ? 'Your place' : place.category}</small></span>
                      <ArrowRight size={15} />
                    </button>
                  )) : <div className="no-results">No matching places yet.</div>}
                </div>
              )}
            </div>
            <div className="map-tools">
              <button
                className={`explore-toggle ${mapMode === 'explore' ? 'active' : ''}`}
                aria-pressed={mapMode === 'explore'}
                onClick={() => setMapMode((current) => current === 'explore' ? 'memories' : 'explore')}
              ><Compass size={15} /> Explore campus</button>
              {mapMode === 'explore' && <span className="explore-count">{visitedLandmarks}/{LANDMARKS.length} explored</span>}
            </div>
          </header>

          {placing && (
            <div className="placing-banner" role="status">
              <span><MapPin size={18} /> Tap anywhere to drop your memory pin.</span>
              <button onClick={() => setPlacing(false)} aria-label="Cancel adding pin"><X size={17} /></button>
            </div>
          )}

          <div className="map-bottom-controls">
            {memories.length === 0 && !placing && <p className="hello-note">Every place has a story. <span>Start with yours.</span></p>}
            <button className={`primary-add ${placing ? 'primary-add--cancel' : ''}`} onClick={() => { setPlacing((value) => !value); setSelectedPlaceId(null); }}>
              {placing ? <X size={18} /> : <Plus size={18} />}
              {placing ? 'Cancel pin' : 'Drop a memory'}
            </button>
            <span className="long-press-tip">Or double-click (desktop) / hold (mobile)</span>
          </div>
        </div>

        <section className={`capsule-screen ${tab === 'capsule' ? 'capsule-screen--visible' : ''}`} aria-label="My Time Capsule" aria-hidden={tab !== 'capsule'}>
          <div className="capsule-content">
            <div className="capsule-header">
              <span className="capsule-eyebrow"><Sparkles size={15} /> A little collection of moments</span>
              <h1>My Time <em>Capsule.</em></h1>
              <p>Your university years, saved one memory at a time.</p>
              <div className="capsule-stats">
                <span><strong>{memories.length}</strong> {memories.length === 1 ? 'memory' : 'memories'} saved</span>
                <span className="stat-divider" />
                <span><strong>{visitedIds.size}</strong> {visitedIds.size === 1 ? 'place' : 'places'} remembered</span>
              </div>
            </div>
            {sortedMemories.length ? (
              <div className="memory-list">
                {sortedMemories.map((memory, index) => {
                  const place = placeLookup.get(memory.placeId);
                  return (
                    <article className="memory-card" key={memory.id}>
                      <div className="memory-card__top">
                        <span className="memory-card__number">No. {String(sortedMemories.length - index).padStart(2, '0')}</span>
                        <span className="memory-card__date">{memory.eventDate ? shortDate(memory.eventDate) : 'Date not added'}</span>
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
            <p className="capsule-footer">Made for the years you'll always carry with you. ✳</p>
          </div>
        </section>
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        <button className={tab === 'map' ? 'is-active' : ''} aria-current={tab === 'map' ? 'page' : undefined} onClick={openMap}><MapPin size={20} fill={tab === 'map' ? 'currentColor' : 'none'} /><span>My Map</span></button>
        <button className={tab === 'capsule' ? 'is-active' : ''} aria-current={tab === 'capsule' ? 'page' : undefined} onClick={openCapsule}><BookHeart size={20} /><span>Time Capsule</span>{memories.length > 0 && <span className="nav-count">{memories.length}</span>}</button>
      </nav>

      {inspected && (
        <div className="sheet-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) setInspectedPlaceId(null); }}>
          <section className="place-sheet" role="dialog" aria-modal="true" aria-label={`Memories at ${inspected.name}`}>
            <div className="sheet-handle" />
            <button className="sheet-close" aria-label="Close place details" onClick={() => setInspectedPlaceId(null)}><X size={19} /></button>
            <div className="sheet-kicker"><MapPin size={15} /> {inspected.kind === 'custom' ? 'Your special spot' : inspected.category}</div>
            <h2>{inspected.name}</h2>
            <p className="sheet-summary">{memoryCount(inspected.id, memories)} {memoryCount(inspected.id, memories) === 1 ? 'memory' : 'memories'} here</p>
            <div className="sheet-entry-list">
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
              )) : <div className="sheet-empty">Nothing written here yet. Want to be the first?</div>}
            </div>
            <button className="button-primary sheet-add" onClick={() => beginAdd(inspected.id)}><Plus size={17} /> Add a memory</button>
            {inspected.kind === 'custom' && memoryCount(inspected.id, memories) === 0 && (
              <button className="text-link" onClick={() => void deleteEmptyCustomPlace(inspected)}>Remove empty custom pin</button>
            )}
          </section>
        </div>
      )}
      {editor && <MemoryEditor
        key={editor.memory?.id || editor.placeId || 'new-pin'}
        editor={editor}
        place={editor.placeId ? placeLookup.get(editor.placeId) : undefined}
        onClose={() => { setEditor(null); setError(null); }}
        savedPhotos={editor.memory ? photosFor(editor.memory.id, photos) : []}
        onSave={saveMemory}
        error={error}
      />}
      {lightbox && <PhotoLightbox photos={lightbox.photos} startIndex={lightbox.index} onClose={() => setLightbox(null)} />}
      {toast && <div className="memory-toast" role="status">{toast}</div>}
    </div>
  );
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
    if (!text.trim() || saving || processing) return;
    setSaving(true);
    try { await onSave({ text, date: date || undefined, placeName, newPhotos, removedPhotoIds }); }
    finally { setSaving(false); }
  }
  return (
    <div className="editor-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form className="editor-card" role="dialog" aria-modal="true" aria-label="Memory editor" onSubmit={submit}>
        <div className="editor-heading"><span className="form-eyebrow"><Sparkles size={15} /> Keep this little moment</span><button type="button" onClick={onClose} aria-label="Close editor"><X size={20} /></button></div>
        <h2>{editor.memory ? 'Edit your memory' : 'A memory happened here?'}</h2>
        <p className="form-subtitle">A couple words or a whole story. It's yours to tell.</p>
        {isNewCustom ? <label className="form-field">Name this spot <span>Optional</span><input autoFocus maxLength={65} value={placeName} onChange={(event) => setPlaceName(event.target.value)} placeholder="e.g. That bench outside UCC" /></label> : <div className="editor-place"><MapPin size={16} /> {place?.name}</div>}
        <label className="form-field form-field--memory">The memory <span>Required</span><textarea autoFocus={!isNewCustom} rows={5} value={text} onChange={(event) => setText(event.target.value)} placeholder="I remember when..." required maxLength={15000} /></label>
        <div className="editor-photo-section">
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
              <input aria-label="Choose memory photos" type="file" accept="image/*" multiple onChange={(event) => void addPhotos(event)} disabled={processing || saving} />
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
        <div className="editor-buttons"><button type="button" className="button-secondary" onClick={onClose}><ArrowLeft size={16} /> Back</button><button type="submit" className="button-primary" disabled={!text.trim() || saving || processing}><Check size={17} /> {saving ? 'Saving…' : editor.memory ? 'Save changes' : 'Save memory'}</button></div>
      </form>
    </div>
  );
}
