// All attendance dates use Sri Lanka time (UTC+5:30, no daylight saving).
export const TIME_ZONE = 'Asia/Colombo';

const dateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false });

/** Sri Lanka calendar date of a moment, as "YYYY-MM-DD". */
export const sriLankaDate = (date = new Date()) => dateFmt.format(date);

/** Sri Lanka clock time, as "HH:mm". */
export const sriLankaTime = (date) => timeFmt.format(date);

/** Current month in Sri Lanka, as "YYYY-MM". */
export const currentMonth = () => sriLankaDate().slice(0, 7);

/** First and last date strings of a "YYYY-MM" month. */
export function monthBounds(month) {
  const [y, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(days).padStart(2, '0')}`, daysInMonth: days };
}

export const minutesBetween = (start, end) => Math.max(0, Math.round((end - start) / 60000));
export const toHours = (minutes) => Math.round((minutes / 60) * 100) / 100;
