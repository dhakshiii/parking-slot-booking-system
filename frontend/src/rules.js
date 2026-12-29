// Garage clock values are always in India time, even on a laptop abroad.
export function garageNow() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16);
}

export function shift(value, minutes) {
  const stamp = Date.parse(value + ':00Z') + minutes * 60000;
  return Number.isNaN(stamp) ? '' : new Date(stamp).toISOString().slice(0, 16);
}

export function nextStart() {
  const now = garageNow();
  return shift(now, 30 - Number(now.slice(-2)) % 30);
}

export function validWindow(start, minutes) {
  const now = garageNow();
  return Boolean(start && start > now && start <= shift(now, 30 * 24 * 60)
    && Number.isInteger(minutes) && minutes > 0 && minutes <= 720);
}

export function hours(minutes) {
  return Math.ceil(minutes / 60);
}

export function plateNumber(value) {
  const compact = value.replace(/[ -]/g, '').toUpperCase();
  return /^(?:[A-Z]{2}\d{2}[A-Z]{1,3}\d{4}|\d{2}BH\d{4}[A-Z]{1,2})$/.test(compact) ? compact : '';
}

export function stamp(value) {
  return new Date(value.slice(0, 16) + ':00Z').toLocaleString('en-IN', {
    timeZone: 'UTC', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
  });
}
