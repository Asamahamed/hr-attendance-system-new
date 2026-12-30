'use client';
import { fmtDate, fmtMinutes, fmtTime } from '@/lib/format';
import { Empty } from './ui';

/** Table of days: each day's sessions and the day total. Used by the employee history and the admin report. */
export default function MonthDays({ report }) {
  if (!report) return null;
  if (!report.days.length) return <Empty icon="calendar">No attendance recorded for this month.</Empty>;
  return (
    <div className="table-wrap">
      <table className="table days">
        <thead>
          <tr><th>Date</th><th>Sessions (check in – check out)</th><th className="num">Day total</th></tr>
        </thead>
        <tbody>
          {report.days.map((d) => (
            <tr key={d.date}>
              <td className="nowrap">{fmtDate(d.date)}</td>
              <td>
                <div className="chips">
                  {d.sessions.map((s, i) => (
                    <span key={s.id} className={s.checkOut ? 'chip' : 'chip chip-live'}>
                      <b>{i + 1}.</b> {fmtTime(s.checkIn)} – {s.checkOut ? fmtTime(s.checkOut) : 'in progress'}
                      {s.checkOut ? <small> · {fmtMinutes(s.durationMinutes)}</small> : null}
                    </span>
                  ))}
                </div>
              </td>
              <td className="num nowrap"><b>{fmtMinutes(d.totalMinutes)}</b></td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan={2}>Month total · {report.daysWorked} day{report.daysWorked === 1 ? '' : 's'} worked</td><td className="num nowrap"><b>{fmtMinutes(report.totalMinutes)}</b><small className="muted"> ({report.totalHours} h)</small></td></tr>
        </tfoot>
      </table>
    </div>
  );
}
