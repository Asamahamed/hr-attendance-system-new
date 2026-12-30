'use client';
import { useCallback, useEffect, useState } from 'react';
import Guard from '@/components/Guard';
import MonthDays from '@/components/MonthDays';
import { Alert, Button, Empty, PageHead } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDate, fmtMinutes, fmtMonth, fmtTime, thisMonth } from '@/lib/format';

function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

function AttendanceInner() {
  const [today, setToday] = useState(null);
  const [month, setMonth] = useState(thisMonth());
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const now = useNow();

  const loadToday = useCallback(() => api('/attendance/today').then(setToday).catch(setError), []);
  const loadHistory = useCallback(() => api('/attendance/history', { query: { month } }).then(setHistory).catch(setError), [month]);
  useEffect(() => { loadToday(); }, [loadToday]);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  async function act(kind) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await api(`/attendance/${kind}`, { method: 'POST' });
      setNotice(kind === 'check-in' ? `Checked in at ${fmtTime(r.session.checkIn)}.` : `Checked out at ${fmtTime(r.session.checkOut)} · ${fmtMinutes(r.session.durationMinutes)} worked.`);
    } catch (err) {
      setError(err); // e.g. "You are already checked in" from the server
    }
    await Promise.all([loadToday(), loadHistory()]);
    setBusy(false);
  }

  const checkedIn = today?.status === 'checked_in';
  // Live total: finished minutes + time since the open check-in.
  const liveTotal = today ? today.completedMinutes + (checkedIn && today.openSession.workDate === today.date ? Math.max(0, (now - new Date(today.openSession.checkIn)) / 60000) : 0) : 0;

  return (
    <>
      <PageHead title="My attendance" sub={today ? fmtDate(today.date) : ' '} />
      <Alert>{error?.message}</Alert>
      <Alert kind="success">{notice}</Alert>

      <section className={checkedIn ? 'card punch on' : 'card punch'}>
        <div className="punch-state">
          <span className={checkedIn ? 'dot dot-on' : 'dot'} aria-hidden />
          <div>
            <b>{!today ? 'Loading…' : checkedIn ? 'You are checked in' : 'You are checked out'}</b>
            <p className="muted">{checkedIn ? `Since ${fmtTime(today.openSession.checkIn)}${today.openSession.workDate !== today.date ? ` (${fmtDate(today.openSession.workDate)})` : ''}` : 'Tap the button when you start work.'}</p>
          </div>
        </div>
        <div className="punch-total"><small>Worked today</small><b>{fmtMinutes(liveTotal)}</b></div>
        {today ? (
          checkedIn
            ? <Button loading={busy} className="btn btn-danger btn-lg" onClick={() => act('check-out')}>Check out</Button>
            : <Button loading={busy} className="btn btn-primary btn-lg" onClick={() => act('check-in')}>Check in</Button>
        ) : null}
      </section>

      <section className="card">
        <h2>Today&apos;s sessions</h2>
        {!today ? null : today.sessions.length === 0 ? <Empty>No sessions yet today.</Empty> : (
          <ol className="sessions">
            {today.sessions.map((s, i) => (
              <li key={s.id}>
                <span className="s-no">Session {i + 1}</span>
                <span>{fmtTime(s.checkIn)} – {s.checkOut ? fmtTime(s.checkOut) : <em className="live">now</em>}</span>
                <span className="muted">{s.checkOut ? fmtMinutes(s.durationMinutes) : 'in progress'}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="card">
        <div className="row-between">
          <h2>History · {fmtMonth(month)}</h2>
          <label className="inline-field">Month <input type="month" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} /></label>
        </div>
        <MonthDays report={history} />
      </section>
    </>
  );
}

export default function AttendancePage() {
  return <Guard role="employee"><AttendanceInner /></Guard>;
}
