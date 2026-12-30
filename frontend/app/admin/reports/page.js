'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Guard from '@/components/Guard';
import MonthDays from '@/components/MonthDays';
import { Alert, Empty, PageHead } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtMinutes, fmtMonth, thisMonth } from '@/lib/format';

function Report() {
  const params = useSearchParams();
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState(params.get('employee') || '');
  const [month, setMonth] = useState(thisMonth());
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api('/employees', { query: { limit: 100 } }).then((d) => setEmployees(d.items)).catch(setError); }, []);

  useEffect(() => {
    if (!employeeId || !month) { setReport(null); return; }
    setLoading(true);
    api('/reports/attendance', { query: { employeeId, month } })
      .then((r) => { setReport(r); setError(null); })
      .catch((e) => { setReport(null); setError(e); })
      .finally(() => setLoading(false));
  }, [employeeId, month]);

  const csvUrl = report ? `/api/reports/attendance.csv?${new URLSearchParams({ employeeId, month })}` : null;

  return (
    <>
      <PageHead title="Attendance report" sub="Daily sessions and total hours for one employee and month." />
      <div className="card toolbar">
        <label className="inline-field grow">Employee
          <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <option value="">Select an employee…</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName} ({e.employeeId}){e.isActive ? '' : ' – deactivated'}</option>)}
          </select>
        </label>
        <label className="inline-field">Month <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></label>
      </div>
      <Alert>{error?.message}</Alert>
      {!employeeId ? <Empty>Select an employee to see the report.</Empty> : null}
      {loading && !report ? <div className="center-pad"><span className="spinner" aria-label="Loading" /></div> : null}
      {report ? (
        <>
          <div className="stats">
            <div className="card stat"><small>Total hours · {fmtMonth(report.month)}</small><b>{report.totalHours}</b><span className="muted">{fmtMinutes(report.totalMinutes)}</span></div>
            <div className="card stat"><small>Days worked</small><b>{report.daysWorked}</b><span className="muted">of {report.daysInMonth} days</span></div>
            <div className="card stat"><small>Sessions</small><b>{report.sessionCount}</b><span className="muted">check-ins</span></div>
            <div className="card stat"><small>Average per day</small><b>{report.daysWorked ? fmtMinutes(report.totalMinutes / report.daysWorked) : '–'}</b><span className="muted">on days worked</span></div>
          </div>
          <section className="card">
            <div className="row-between">
              <h2>{report.employee.fullName} · {fmtMonth(report.month)}</h2>
              {report.days.length ? <a className="btn btn-ghost" href={csvUrl}>Download CSV</a> : null}
            </div>
            <MonthDays report={report} />
          </section>
        </>
      ) : null}
    </>
  );
}

export default function ReportsPage() {
  return <Guard role="admin"><Suspense><Report /></Suspense></Guard>;
}
