import React from 'react';

function Car({ color, flip }) {
  return <svg className="car" viewBox="0 0 58 100" aria-hidden="true" style={{ transform: flip ? 'rotate(180deg)' : undefined }}>
    <rect x="5" y="16" width="48" height="69" rx="7" fill="#0e2027" />
    <path fill={color} stroke="#122631" strokeWidth="1.2" d="M7 12Q8 3 18 2H40Q50 3 51 12L53 29V88Q52 98 44 98H14Q6 98 5 88V29Z"/>
    <path d="M7 33L1 35M51 33L57 35" stroke={color} strokeWidth="4" />
    <path d="M9 30Q27 23 49 30L43 44H15ZM9 36L13 46V69L8 76ZM49 36L45 46V69L50 76ZM14 72H44L48 83Q28 88 10 83Z" fill="#23343f"/>
    <path d="M16 45H42V69H16ZM12 12Q28 7 46 12V25Q28 20 12 25Z" fill="white" opacity=".22" />
    <path stroke="#fffcda" strokeWidth="3" strokeLinecap="round" d="M10 11L17 7M48 11L41 7" />
    <path stroke="#ef725b" strokeWidth="3" strokeLinecap="round" d="M9 91L17 93M49 91L41 93" />
  </svg>;
}

export function Garage({ slots, selected, onChoose, loading }) {
  const rows = ['A', 'B'];
  return <section className="garage" aria-label="Parking spaces" aria-busy={loading}>
    <div className="garage-title">
      <b>Ground floor</b>
      <span>{loading ? 'Checking…' : slots.filter(s => s.available).length + ' of ' + slots.length + ' free'}</span>
    </div>
    <div className="asphalt">
      {rows.map((row, index) => <React.Fragment key={row}>
        {index === 1 && <div className="lane" aria-hidden="true"><span>IN</span><i/><strong>→</strong><i/><strong>→</strong><i/><span>OUT</span></div>}
        <div className={'row row-' + row}>
          {slots.filter(s => s.code[0] === row).map((slot, i) => {
            const active = selected?.code === slot.code;
            return <button key={slot.code} className={'bay' + (active ? ' chosen' : '')}
              disabled={!slot.available || loading}
              aria-pressed={active}
              aria-label={slot.code + ' ' + slot.category + (slot.available ? ' available' : ' occupied')}
              onClick={() => onChoose(slot.code)}>
              {slot.available ? <>
                {slot.category === 'EV' && <span className="electric">EV</span>}
                <span>{slot.code}</span>
                {active && <span className="tick">✓</span>}
              </> : <Car flip={index === 1} color={['#7994be', '#c7d2d8', '#edb15b', '#cf7869', '#87a3bc', '#a9b4c0'][i]} />}
            </button>;
          })}
        </div>
      </React.Fragment>)}
    </div>
    <div className="legend">
      <span><i/>Available</span><span><i className="taken"/>Occupied</span><span><i className="picked"/>Selected</span>
      <span className="evKey">EV · Charging</span>
    </div>
  </section>;
}
