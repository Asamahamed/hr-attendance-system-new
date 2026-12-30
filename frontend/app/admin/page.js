'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Guard from '@/components/Guard';
import { Alert, PageHead } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';

function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { api('/dashboard/summary').then(setData).catch(setError); }, []);

  const cards = data ? [
    { label: 'Active employees', value: data.activeEmployees, sub: `${data.totalEmployees} in total` },
    { label: 'Checked in now', value: data.checkedInNow, sub: 'currently working' },
    { label: 'Present today', value: data.presentToday, sub: 'at least one session' },
    { label: 'Deactivated', value: data.inactiveEmployees, sub: 'cannot log in' },
  ] : [];

  return (
    <>
      <PageHead title="Dashboard" sub={data ? fmtDate(data.date) : ' '}>
        <Link className="btn btn-primary" href="/admin/employees/new">+ Add employee</Link>
      </PageHead>
      <Alert>{error?.message}</Alert>
      <div className="stats">
        {(data ? cards : [1, 2, 3, 4]).map((c, i) => (
          <div className="card stat" key={c.label || i}>
            <small>{c.label || ' '}</small><b>{data ? c.value : '–'}</b><span className="muted">{c.sub || ' '}</span>
          </div>
        ))}
      </div>
      <div className="grid2">
        <Link href="/admin/employees" className="card link-card"><h2>Employees →</h2><p className="muted">Search, add, edit or deactivate employee accounts.</p></Link>
        <Link href="/admin/reports" className="card link-card"><h2>Attendance report →</h2><p className="muted">Pick an employee and a month to see daily sessions and total hours.</p></Link>
      </div>
    </>
  );
}

export default function AdminPage() {
  return <Guard role="admin"><Dashboard /></Guard>;
}
