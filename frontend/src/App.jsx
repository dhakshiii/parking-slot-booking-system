import React, { useEffect, useState } from 'react';
import BookingForm from './BookingForm.jsx';
import { Garage } from './Garage.jsx';
import { api } from './api.js';
import { garageNow, nextStart, shift, stamp, validWindow } from './rules.js';

const stays = [[30, '30 min'], [60, '1 hour'], [90, '1 hr 30 min'], [120, '2 hours'],
  [180, '3 hours'], [240, '4 hours'], [360, '6 hours'], [720, '12 hours']];

function MyBookings({ tickets, onCancel, busy, onBack }) {
  const [confirm, setConfirm] = useState(null);
  return <section className="tickets">
    <h1>My bookings</h1>
    <p>Reservations for this browser session. All times are in India.</p>
    {tickets.length === 0 && <p className="empty">You have no reservations yet.</p>}
    {tickets.map(t => {
      const now = garageNow();
      const state = t.cancelled ? 'Cancelled' : t.end.slice(0, 16) <= now ? 'Completed'
        : t.start.slice(0, 16) <= now ? 'In progress' : 'Reserved';
      return <article key={t.id}>
        <div className="slot-tag">{t.slot}</div>
        <div><b>{t.vehicle} · ₹{t.total}</b>
          <p>{stamp(t.start)} – {stamp(t.end)}</p><small>Reference {t.id.slice(0, 8)}</small>
        </div>
        <strong>{state}</strong>
        {state === 'Reserved' && (confirm === t.id ? <div>
          <button disabled={busy} onClick={() => setConfirm(null)}>Keep</button>
          <button disabled={busy} className="cancel" onClick={() => onCancel(t.id)}>Confirm cancellation</button>
        </div> : <button className="cancel" onClick={() => setConfirm(t.id)} disabled={busy}>Cancel booking</button>)}
      </article>;
    })}
    <button className="primary" onClick={onBack}>Find a space →</button>
  </section>;
}

export default function App() {
  const [start, setStart] = useState(nextStart);
  const [minutes, setMinutes] = useState(120);
  const [picked, setPicked] = useState('A03');
  const [tickets, setTickets] = useState([]);
  const [mine, setMine] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const valid = validWindow(start, minutes);
  const end = valid ? shift(start, minutes) : '';
  const key = start + '/' + end + '/' + revision + '/' + mine;
  const loading = valid && result?.key !== key;
  const slots = result?.key === key ? result.slots : [];
  const selected = slots.find(s => s.code === picked && s.available);

  useEffect(() => {
    if (!mine && !valid) return;
    const controller = new AbortController();
    const path = mine ? '/bookings' : '/slots?' + new URLSearchParams({ start, end });
    api(path, { signal: controller.signal }).then(data => {
      if (controller.signal.aborted) return;
      if (mine) setTickets(data);
      setResult({ key, slots: mine ? [] : data });
    }).catch(err => {
      if (controller.signal.aborted) return;
      setResult({ key, slots: [] });
      setError(err.message);
    });
    return () => controller.abort();
  }, [key, mine, valid, start, end]);

  function clear() { setError(''); setNotice(''); }
  function switchPage(value) {
    clear();
    setMine(value);
    setRevision(n => n + 1);
  }
  async function change(payload, cancelId) {
    if (busy) return;
    setBusy(true);
    clear();
    try {
      if (cancelId) {
        await api('/bookings/' + cancelId, { method: 'DELETE' });
        setNotice('Booking cancelled. The space is available again.');
        setTickets(list => list.map(t => t.id === cancelId ? { ...t, cancelled: true } : t));
      } else {
        const ticket = await api('/bookings', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        });
        setNotice('Space ' + ticket.slot + ' reserved for ' + stamp(ticket.start) + ' IST.');
        setTickets(list => [ticket, ...list.filter(t => t.id !== ticket.id)]);
        setMine(true);
      }
    } catch (err) {
      setError(err.message);
      if (err.status === 409) setPicked('');
    } finally {
      setBusy(false);
      setRevision(n => n + 1);
    }
  }

  return <>
    <header><nav>
      <div className="brand"><span>P</span>Parkline</div>
      <button aria-pressed={!mine} disabled={busy} onClick={() => switchPage(false)}>Find parking</button>
      <button aria-pressed={mine} disabled={busy} onClick={() => switchPage(true)}>My bookings</button>
      <small className="badge">Demo garage</small>
    </nav></header>
    <main>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <div role="alert" className="error">{error} <button onClick={() => switchPage(mine)}>Refresh</button></div>}
      {mine ? <MyBookings tickets={tickets} onCancel={id => change(null, id)} busy={busy} onBack={() => switchPage(false)}/> : <>
        <div className="eyebrow"><i/> CENTRAL GARAGE · LEVEL G</div>
        <h1>Choose your space</h1>
        <p>Set your arrival and pick an open bay. All times are in IST.</p>
        <div className="layout">
          <div>
            <div className="filters">
              <label>Arrival
                <input type="datetime-local" value={start} min={garageNow()} max={shift(garageNow(), 43200)}
                  disabled={busy} onChange={e => { clear(); setStart(e.target.value); }}/>
              </label>
              <label>Duration
                <select value={minutes} disabled={busy} onChange={e => { clear(); setMinutes(Number(e.target.value)); }}>
                  {stays.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </div>
            {!valid ? <p className="error" role="alert">Choose a future arrival within 30 days.</p>
              : loading || slots.length > 0 ? <Garage slots={slots} selected={selected}
                  onChoose={code => { clear(); setPicked(code); }} loading={loading || busy}/>
              : <p className="empty">Parking data unavailable. Refresh to check again.</p>}
          </div>
          <BookingForm slot={selected} minutes={minutes} start={start} end={end}
            onSubmit={value => change(value)} busy={busy}/>
        </div>
      </>}
    </main>
  </>;
}
