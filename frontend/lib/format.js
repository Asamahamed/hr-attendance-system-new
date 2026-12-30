// Display helpers. Times are shown in Sri Lanka time to match the server.
const TZ = 'Asia/Colombo';

export const fmtTime = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }) : '—');

export const fmtDate = (ymd) =>
  new Date(`${ymd}T12:00:00+05:30`).toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export const fmtMonth = (ym) => new Date(`${ym}-15T12:00:00+05:30`).toLocaleDateString('en-GB', { timeZone: TZ, month: 'long', year: 'numeric' });

/** 450 -> "7h 30m" */
export function fmtMinutes(mins) {
  const m = Math.max(0, Math.round(mins || 0));
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? `${h}h ${String(r).padStart(2, '0')}m` : `${r}m`;
}

export const thisMonth = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ }).slice(0, 7);
