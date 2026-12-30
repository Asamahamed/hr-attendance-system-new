'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import Guard from '@/components/Guard';
import EmployeeForm from '@/components/EmployeeForm';
import TempPassword from '@/components/TempPassword';
import { Alert, Button, PageHead, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';

function Profile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(null);
  const [temp, setTemp] = useState(null);

  const load = useCallback(() => api(`/employees/${id}`).then(setData).catch(setError), [id]);
  useEffect(() => { load(); }, [load]);

  async function run(kind, fn, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(kind); setError(null); setNotice(null);
    try { await fn(); } catch (err) { setError(err); }
    setBusy(null);
  }

  if (error && !data) return <><PageHead title="Employee" /><Alert>{error.message}</Alert><Link href="/admin/employees">← Back to employees</Link></>;
  if (!data) return <div className="center-page"><span className="spinner" aria-label="Loading" /></div>;
  const e = data.employee;

  const rows = [
    ['Employee ID', e.employeeId], ['Full name', e.fullName], ['Email', e.email], ['Phone', e.phone || '—'],
    ['Department', e.department || '—'], ['Designation', e.designation || '—'],
    ['Password', e.mustChangePassword ? 'Temporary (not changed yet)' : 'Set by employee'],
    ['Right now', data.checkedIn ? 'Checked in' : 'Checked out'],
  ];

  return (
    <>
      <Link href="/admin/employees" className="back">← Employees</Link>
      <PageHead title={e.fullName} sub={<><StatusBadge active={e.isActive} /> {e.designation}{e.department ? ` · ${e.department}` : ''}</>}>
        <Link className="btn btn-ghost" href={`/admin/reports?employee=${e.id}`}>Attendance report</Link>
        {!editing ? <button className="btn btn-primary" onClick={() => setEditing(true)}>Edit</button> : null}
      </PageHead>
      <Alert>{error?.message}</Alert>
      <Alert kind="success">{notice}</Alert>

      {editing ? (
        <div className="card">
          <h2>Edit details</h2>
          <EmployeeForm initial={e} submitLabel="Save changes" onCancel={() => setEditing(false)}
            onSubmit={async (form) => { const r = await api(`/employees/${id}`, { method: 'PATCH', body: form }); setData({ ...data, employee: r.employee }); setEditing(false); setNotice('Details saved.'); }} />
        </div>
      ) : (
        <div className="card">
          <dl className="details">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      )}

      {temp ? <div className="card"><TempPassword email={e.email} password={temp} /></div> : null}

      <div className="card danger-zone">
        <h2>Account</h2>
        <div className="zone-row">
          <div><b>Reset password</b><p className="muted">Creates a new temporary password and logs the employee out.</p></div>
          <Button className="btn btn-ghost" loading={busy === 'reset'} disabled={!e.isActive}
            onClick={() => run('reset', async () => { const r = await api(`/employees/${id}/reset-password`, { method: 'POST' }); setTemp(r.tempPassword); setData({ ...data, employee: r.employee }); }, `Reset the password for ${e.fullName}?`)}>Reset password</Button>
        </div>
        <div className="zone-row">
          <div><b>{e.isActive ? 'Deactivate account' : 'Reactivate account'}</b><p className="muted">{e.isActive ? 'The employee can no longer log in. Their attendance history is kept.' : 'Lets the employee log in again.'}</p></div>
          <Button className={e.isActive ? 'btn btn-danger' : 'btn btn-primary'} loading={busy === 'status'}
            onClick={() => run('status', async () => { const r = await api(`/employees/${id}/status`, { method: 'PATCH', body: { isActive: !e.isActive } }); setData({ ...data, employee: r.employee, checkedIn: false }); setNotice(r.employee.isActive ? 'Account reactivated.' : 'Account deactivated.'); }, e.isActive ? `Deactivate ${e.fullName}? They will be logged out.` : null)}>
            {e.isActive ? 'Deactivate' : 'Reactivate'}
          </Button>
        </div>
      </div>
    </>
  );
}

export default function EmployeeProfilePage() {
  return <Guard role="admin"><Profile /></Guard>;
}
