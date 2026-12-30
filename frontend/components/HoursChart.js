'use client';
import { fmtDate, fmtMinutes } from '@/lib/format';

/** Bar chart of hours worked per day of the month. One series, so no legend; the table below is the full data view. */
export default function HoursChart({ report }) {
  if (!report) return null;
  const byDate = new Map(report.days.map((d) => [d.date, d.totalMinutes]));
  const days = Array.from({ length: report.daysInMonth }, (_, i) => {
    const date = `${report.month}-${String(i + 1).padStart(2, '0')}`;
    return { date, day: i + 1, minutes: byDate.get(date) || 0 };
  });
  const maxH = Math.max(10, Math.ceil(Math.max(...days.map((d) => d.minutes)) / 60 / 2) * 2); // round up to even hours
  const ticks = [maxH, maxH / 2, 0];
  return (
    <figure className="chart" aria-label={`Hours worked per day in ${report.month}. Total ${report.totalHours} hours.`}>
      <div className="chart-plot">
        <div className="chart-grid" aria-hidden>{ticks.map((t) => <span key={t} style={{ bottom: `${(t / maxH) * 100}%` }}><i>{t}h</i></span>)}</div>
        <div className="chart-bars">
          {days.map((d) => (
            <div key={d.date} className="bar-col" tabIndex={d.minutes ? 0 : -1}>
              {d.minutes ? <span className="bar" style={{ height: `${(d.minutes / 60 / maxH) * 100}%` }} /> : null}
              <span className="tip" role="tooltip"><b>{fmtMinutes(d.minutes)}</b>{fmtDate(d.date)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="chart-x" aria-hidden>{days.map((d) => <span key={d.day}>{d.day === 1 || d.day % 5 === 0 ? d.day : ''}</span>)}</div>
    </figure>
  );
}
