'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Guard from '@/components/Guard';
import Icon from '@/components/icons';
import { useAuth } from '@/components/AuthProvider';
import { Alert, Avatar, Empty, PageHead, StatCard } from '@/components/ui';
import { api } from '@/lib/api';
import { fmtDate, fmtMinutes, fmtTime, greeting } from '@/lib/format';

function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { api('/dashboard/summary').then(setData).catch(setError); }, []);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);

  const v = (x) => (data ? x : '–');
  return (
    <>
      <PageHead title={`${greeting()}, ${user.fullName.split(' ')[0]}`} sub={data ? `Here is your team today · ${fmtDate(data.date)}` : ' '}>
        <Link className="btn btn-primary" href="/admin/employees/new"><Icon name="plus" size={17} />Add employee</Link>
      </PageHead>
      <Alert>{error?.message}</Alert>
      <div className="stats">
        <StatCard icon="users" tone="indigo" label="Active employees" value={v(data?.activeEmployees)} sub={data ? `${data.totalEmployees} in total` : ' '} />
        <StatCard icon="clock" tone="emerald" label="Checked in now" value={v(data?.checkedInNow)} sub="currently working" />
        <StatCard icon="userCheck" tone="sky" label="Present today" value={v(data?.presentToday)} sub="at least one session" />
        <StatCard icon="userX" tone="rose" label="Deactivated" value={v(data?.inactiveEmployees)} sub="cannot log in" />
      </div>

      <div className="grid-side">
        <section className="card">
          <div className="card-head"><h2><span className="live-dot" />Checked in now</h2><Link className="link-more" href="/admin/employees">All employees <Icon name="arrowRight" size={15} /></Link></div>
          {!data ? null : data.workingNow.length === 0 ? <Empty icon="clock">Nobody is checked in right now.</Empty> : (
            <ul className="people">
              {data.workingNow.map((p) => (
                <li key={p.id}>
                  <Avatar name={p.fullName} />
                  <Link href={`/admin/employees/${p.id}`} className="people-name"><b>{p.fullName}</b><small>{p.employeeId}{p.designation ? ` · ${p.designation}` : ''}</small></Link>
                  <span className="people-time"><b>since {fmtTime(p.since)}</b><small>{fmtMinutes((now - new Date(p.since)) / 60000)}</small></span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="quick">
          <Link href="/admin/employees/new" className="card quick-card"><span className="stat-ico tone-indigo"><Icon name="plus" /></span><div><b>Add an employee</b><small>Creates the account and a temporary password</small></div><Icon name="arrowRight" /></Link>
          <Link href="/admin/employees" className="card quick-card"><span className="stat-ico tone-emerald"><Icon name="users" /></span><div><b>Manage employees</b><small>Search, edit, deactivate, reset passwords</small></div><Icon name="arrowRight" /></Link>
          <Link href="/admin/reports" className="card quick-card"><span className="stat-ico tone-amber"><Icon name="chart" /></span><div><b>Monthly report</b><small>Daily sessions, hours and CSV export</small></div><Icon name="arrowRight" /></Link>
        </section>
      </div>
    </>
  );
}

export default function AdminPage() {
  return <Guard role="admin"><Dashboard /></Guard>;
}
