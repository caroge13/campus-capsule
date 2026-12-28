import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { MemoryPhoto } from '../lib/types';

/** Object URLs, rather than base64 strings, keep photo blobs out of React state and HTML. */
export function usePhotoUrls(photos: { id: string; data: Blob }[]): Map<string, string> {
  const [urls, setUrls] = useState<Map<string, string>>(new Map());
  const keys = useMemo(() => photos.map(p => p.id).join('|'), [photos]);
  useEffect(() => {
    const next = new Map(photos.map(photo => [photo.id, URL.createObjectURL(photo.data)]));
    setUrls(next);
    return () => { next.forEach(url => URL.revokeObjectURL(url)); };
    // keyed to ID list; photo blobs don't change for an existing saved photo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);
  return urls;
}

export function MemoryPhotos({ photos, mode = 'card', onOpen }: {
  photos: MemoryPhoto[];
  mode?: 'card' | 'sheet';
  onOpen: (photos: MemoryPhoto[], index: number) => void;
}) {
  const urls = usePhotoUrls(photos);
  if (!photos.length) return null;
  const visible = photos.slice(0, mode === 'card' ? 4 : 4);
  const countClass = `memory-photos--${Math.min(visible.length, 4)}`;
  const collageClass = mode === 'card' ? (photos.length > 1 ? 'memory-photos--strip' : 'memory-photos--single') : '';
  return (
    <div className={`memory-photos memory-photos--${mode} ${countClass} ${collageClass}`.trim()}>
      {visible.map((photo, index) => (
        <button key={photo.id} className="photo-thumb" type="button" onClick={() => onOpen(photos, index)} aria-label={`Open photo ${index + 1} of ${photos.length}`}>
          {urls.get(photo.id) && <img alt={`Memory photo ${index + 1}`} src={urls.get(photo.id)} loading="lazy" />}
          {index === visible.length - 1 && photos.length > visible.length && <span className="photo-overflow">+{photos.length - visible.length}</span>}
        </button>
      ))}
    </div>
  );
}

export function PhotoLightbox({ photos, startIndex, onClose }: {
  photos: MemoryPhoto[];
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const urls = usePhotoUrls(photos);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') setIndex(i => (i + 1) % photos.length);
      if (event.key === 'ArrowLeft') setIndex(i => (i + photos.length - 1) % photos.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, photos.length]);
  const photo = photos[index];
  return (
    <div className="photo-lightbox" role="dialog" aria-modal="true" aria-label="Memory photos" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <button className="lightbox-close" aria-label="Close photos" onClick={onClose}><X size={23} /></button>
      <div className="lightbox-content">
        {urls.get(photo.id) && <img src={urls.get(photo.id)} alt={`${photo.name}, photo ${index + 1} of ${photos.length}`} />}
        <div className="lightbox-controls">
          <button disabled={photos.length < 2} aria-label="Previous photo" onClick={() => setIndex(i => (i + photos.length - 1) % photos.length)}><ChevronLeft size={24} /></button>
          <span>{index + 1} / {photos.length}</span>
          <button disabled={photos.length < 2} aria-label="Next photo" onClick={() => setIndex(i => (i + 1) % photos.length)}><ChevronRight size={24} /></button>
        </div>
      </div>
    </div>
  );
}
