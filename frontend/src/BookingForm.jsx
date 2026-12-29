import React, { useState } from 'react';
import { hours, plateNumber, stamp } from './rules.js';

export default function BookingForm({ slot, start, end, minutes, onSubmit, busy }) {
  const [vehicle, setVehicle] = useState('');
  const [warning, setWarning] = useState('');
  function submit(event) {
    event.preventDefault();
    const normalized = plateNumber(vehicle);
    if (!normalized) {
      setWarning('Enter a plate like TN 00 AB 1234 or 24 BH 0001 AA.');
      return;
    }
    if (slot && !busy) onSubmit({ slot: slot.code, vehicle: normalized, start, end });
  }
  const billed = hours(minutes);
  return <form className="summary" onSubmit={submit}>
    <h2>Your reservation</h2>
    {slot ? <>
      <div className="choice">
        <strong>{slot.code}</strong>
        <div><b>{slot.category} space</b><small>Ground floor · Row {slot.code[0]}</small></div>
      </div>
      <dl>
        <div><dt>Arrival</dt><dd>{stamp(start)}</dd></div>
        <div><dt>Departure</dt><dd>{stamp(end)}</dd></div>
        <div><dt>Hourly rate</dt><dd>₹{slot.hourlyRate} × {billed} {billed === 1 ? 'hour' : 'hours'}</dd></div>
      </dl>
    </> : <p className="empty">Choose a free space on the map to see the price.</p>}
    <label htmlFor="vehicle">Vehicle number</label>
    <input id="vehicle" type="text" maxLength={18} placeholder="TN 00 AB 1234" autoComplete="off"
      value={vehicle} onChange={e => { setVehicle(e.target.value.toUpperCase()); setWarning(''); }}
      disabled={busy} aria-invalid={!!warning} aria-describedby="plateHint"/>
    <small id="plateHint">Use a fictional number for this demo.</small>
    {warning && <p className="error" role="alert">{warning}</p>}
    <div className="total"><b>Total fee</b><strong>{slot ? '₹' + slot.hourlyRate * billed : '—'}</strong></div>
    <button type="submit" className="primary" disabled={!slot || busy}>
      {busy ? 'Reserving…' : slot ? 'Reserve ' + slot.code : 'Select a space'} <span aria-hidden="true">→</span>
    </button>
    <small className="hint">Billed per started hour · No payment taken</small>
  </form>;
}
