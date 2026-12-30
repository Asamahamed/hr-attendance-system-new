'use client';
import { useCallback, useEffect, useState } from 'react';
import Guard from '@/components/Guard';
import MonthDays from '@/components/MonthDays';
import Icon from '@/components/icons';
import { useAuth } from '@/components/AuthProvider';
import { Alert, Button, Empty, StatCard } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtClock, fmtDate, fmtMinutes, fmtMonth, fmtTime, greeting, thisMonth } from '@/lib/format';

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

function AttendanceInner() {
  const { user } = useAuth();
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
      setNotice(kind === 'check-in' ? `Checked in at ${fmtTime(r.session.checkIn)}. Have a good session!` : `Checked out at ${fmtTime(r.session.checkOut)} · ${fmtMinutes(r.session.durationMinutes)} worked.`);
    } catch (err) {
      setError(err); // e.g. "You are already checked in" from the server
    }
    await Promise.all([loadToday(), loadHistory()]);
    setBusy(false);
  }

  const checkedIn = today?.status === 'checked_in';
  const open = today?.openSession;
  const runningMin = checkedIn ? Math.max(0, (now - new Date(open.checkIn)) / 60000) : 0;
  // Live total: finished minutes + time since the open check-in (if it started today).
  const liveTotal = today ? today.completedMinutes + (checkedIn && open.workDate === today.date ? runningMin : 0) : 0;
  const first = user.fullName.split(' ')[0];

  return (
    <>
      <div className="page-head">
        <div><h1>{greeting()}, {first}</h1><p className="muted">{today ? fmtDate(today.date) : ' '}</p></div>
      </div>
      <Alert>{error?.message}</Alert>
      <Alert kind="success">{notice}</Alert>

      <section className={checkedIn ? 'punch on' : 'punch'}>
        <div className="punch-main">
          <span className="punch-pill"><i className="pulse" />{!today ? 'Loading…' : checkedIn ? 'You are checked in' : 'You are checked out'}</span>
          <div className="punch-clock" aria-label="Current time">{fmtClock(now)}</div>
          <p className="punch-sub">
            {checkedIn
              ? `Session started at ${fmtTime(open.checkIn)}${open.workDate !== today.date ? ` (${fmtDate(open.workDate)})` : ''} · running ${fmtMinutes(runningMin)}`
              : 'Tap Check in when you start work. You can have several sessions in a day.'}
          </p>
        </div>
        <div className="punch-side">
          <div className="punch-total"><small>Worked today</small><b>{fmtMinutes(liveTotal)}</b><span>{today ? `${today.sessions.length} session${today.sessions.length === 1 ? '' : 's'}` : ''}</span></div>
          {today ? (
            checkedIn
              ? <Button loading={busy} className="btn btn-punch out" onClick={() => act('check-out')}><Icon name="power" size={20} />Check out</Button>
              : <Button loading={busy} className="btn btn-punch" onClick={() => act('check-in')}><Icon name="login" size={20} />Check in</Button>
          ) : null}
        </div>
      </section>

      <div className="grid-side">
        <section className="card">
          <div className="card-head"><h2>Today&apos;s sessions</h2></div>
          {!today ? null : today.sessions.length === 0 ? <Empty icon="clock">No sessions yet today.</Empty> : (
            <ol className="sessions">
              {today.sessions.map((s, i) => (
                <li key={s.id} className={s.checkOut ? '' : 'live'}>
                  <span className="s-dot" aria-hidden />
                  <div className="s-body">
                    <span className="s-no">Session {i + 1}</span>
                    <b>{fmtTime(s.checkIn)} – {s.checkOut ? fmtTime(s.checkOut) : <em>now</em>}</b>
                  </div>
                  <span className="s-dur">{s.checkOut ? fmtMinutes(s.durationMinutes) : 'in progress'}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="mini-stats">
          <StatCard icon="clock" tone="indigo" label={`Hours · ${fmtMonth(month)}`} value={history ? fmtMinutes(history.totalMinutes) : '–'} />
          <StatCard icon="calendar" tone="emerald" label="Days worked" value={history ? history.daysWorked : '–'} />
          <StatCard icon="chart" tone="amber" label="Average per day" value={history?.daysWorked ? fmtMinutes(history.totalMinutes / history.daysWorked) : '–'} />
        </section>
      </div>

      <section className="card">
        <div className="card-head">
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
