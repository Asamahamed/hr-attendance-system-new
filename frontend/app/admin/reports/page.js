'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Guard from '@/components/Guard';
import HoursChart from '@/components/HoursChart';
import Icon from '@/components/icons';
import MonthDays from '@/components/MonthDays';
import { Alert, Avatar, Empty, PageHead, StatCard } from '@/components/ui';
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
      <div className="card filters">
        <label className="inline-field grow">Employee
          <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <option value="">Select an employee…</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName} ({e.employeeId}){e.isActive ? '' : ' – deactivated'}</option>)}
          </select>
        </label>
        <label className="inline-field">Month <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></label>
      </div>
      <Alert>{error?.message}</Alert>
      {!employeeId ? <Empty icon="chart">Select an employee to see the report.</Empty> : null}
      {loading && !report ? <div className="center-pad"><span className="spinner" aria-label="Loading" /></div> : null}
      {report ? (
        <>
          <div className="stats">
            <StatCard icon="clock" tone="indigo" label={`Total hours · ${fmtMonth(report.month)}`} value={report.totalHours} sub={fmtMinutes(report.totalMinutes)} />
            <StatCard icon="calendar" tone="emerald" label="Days worked" value={report.daysWorked} sub={`of ${report.daysInMonth} days`} />
            <StatCard icon="login" tone="sky" label="Sessions" value={report.sessionCount} sub="check-ins" />
            <StatCard icon="chart" tone="amber" label="Average per day" value={report.daysWorked ? fmtMinutes(report.totalMinutes / report.daysWorked) : '–'} sub="on days worked" />
          </div>
          <section className="card">
            <div className="card-head">
              <div className="person"><Avatar name={report.employee.fullName} /><span><b>{report.employee.fullName}</b><small>{report.employee.employeeId} · {fmtMonth(report.month)}</small></span></div>
              {report.days.length ? <a className="btn btn-ghost" href={csvUrl}><Icon name="download" size={16} />Download CSV</a> : null}
            </div>
            {report.days.length ? <><h3 className="sub-title">Hours per day</h3><HoursChart report={report} /><h3 className="sub-title">Daily sessions</h3></> : null}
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
