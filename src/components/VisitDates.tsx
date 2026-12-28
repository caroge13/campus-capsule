import { useState, type FormEvent } from 'react';
import { CalendarDays, Check, Pencil, X } from 'lucide-react';
import type { PlaceVisit } from '../lib/types';
import { shortDate } from '../lib/db';
import { validPartialDate, visitDatesConflict } from '../lib/visits';

type Precision = 'none' | 'year' | 'month' | 'day';
function precisionOf(date?: string): Precision {
  return !date ? 'none' : date.length === 4 ? 'year' : date.length === 7 ? 'month' : 'day';
}
function DateInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const precision = precisionOf(value);
  // A separately selected precision permits entering a year without immediately changing UI.
  const [selected, setSelected] = useState<Precision>(precision);
  const change = (next: Precision) => {
    setSelected(next);
    onChange(next === 'none' ? '' : next === 'year' ? value.slice(0, 4) :
      next === 'month' ? (value.length >= 7 ? value.slice(0, 7) : '') :
      value.length === 10 ? value : '');
  };
  return <label className="visit-date-field">
    <span>{label}</span>
    <div className="date-controls">
      <select aria-label={`${label} precision`} value={selected} onChange={event => change(event.target.value as Precision)}>
        <option value="none">Not sure</option>
        <option value="year">Year</option>
        <option value="month">Month + year</option>
        <option value="day">Exact date</option>
      </select>
      {selected === 'year' && <input type="text" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required aria-label={`${label} year`} placeholder="e.g. 2023" value={value} onChange={event => onChange(event.target.value.replace(/\D/g, ''))} />}
      {selected === 'month' && <input type="month" required aria-label={`${label} month and year`} value={value} onChange={event => onChange(event.target.value)} />}
      {selected === 'day' && <input type="date" required aria-label={`${label} exact date`} value={value} onChange={event => onChange(event.target.value)} />}
    </div>
  </label>;
}

export function VisitDates({ visit, onSave }: { visit?: PlaceVisit; onSave: (first: string, last: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [first, setFirst] = useState(visit?.firstDate || '');
  const [last, setLast] = useState(visit?.lastDate || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const hasDates = Boolean(visit?.firstDate || visit?.lastDate);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validPartialDate(first) || !validPartialDate(last)) { setError('Please enter a real date.'); return; }
    if (visitDatesConflict(first, last)) { setError('Your first visit cannot happen after your last visit.'); return; }
    setSaving(true);
    setError('');
    try { await onSave(first, last); setEditing(false); }
    catch { setError('Unable to save visit dates. Please retry.'); }
    finally { setSaving(false); }
  }
  return <section className="visit-module" aria-label="First and last visit dates">
    <div className="visit-module__heading">
      <h3><CalendarDays size={15} /> Visits</h3>
      <button type="button" onClick={() => {
        if (editing) { setEditing(false); setError(''); }
        else { setFirst(visit?.firstDate || ''); setLast(visit?.lastDate || ''); setEditing(true); }
      }}>{editing ? <><X size={14} /> Cancel</> : <><Pencil size={13} /> {hasDates ? 'Edit dates' : 'Add dates'}</>}</button>
    </div>
    {!editing ? <>
      {hasDates ? <div className="visit-module__values">
        <div><small>First visited</small><strong>{visit?.firstDate ? shortDate(visit.firstDate) : 'Not sure'}</strong></div>
        <div><small>Last visited</small><strong>{visit?.lastDate ? shortDate(visit.lastDate) : 'Not sure'}</strong></div>
      </div> : <p className="visit-module__empty">Remember your first or last visit? You can record just the year.</p>}
    </> : <form onSubmit={event => void submit(event)}>
      <DateInput key={`first-${visit?.firstDate || 'empty'}`} label="First visited" value={first} onChange={setFirst} />
      <DateInput key={`last-${visit?.lastDate || 'empty'}`} label="Last visited" value={last} onChange={setLast} />
      {error && <p className="visit-module__error" role="alert">{error}</p>}
      <button type="submit" className="visit-module__save" disabled={saving}><Check size={14} /> {saving ? 'Saving…' : 'Save visit dates'}</button>
    </form>}
  </section>;
}
