'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Guard from '@/components/Guard';
import EmployeeForm from '@/components/EmployeeForm';
import Icon from '@/components/icons';
import TempPassword from '@/components/TempPassword';
import { Avatar, PageHead } from '@/components/ui';
import { api } from '@/lib/api';

function NewEmployee() {
  const router = useRouter();
  const [created, setCreated] = useState(null);

  if (created) {
    const e = created.employee;
    return (
      <>
        <PageHead title="Employee added" sub="Share the temporary password with the employee." />
        <div className="card success-card">
          <div className="success-head"><span className="success-ico"><Icon name="check" size={22} strokeWidth={3} /></span><Avatar name={e.fullName} size="lg" /><div><b>{e.fullName}</b><small>{e.employeeId} · {e.email}</small></div></div>
          <TempPassword email={e.email} password={created.tempPassword} />
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={() => setCreated(null)}><Icon name="plus" size={16} />Add another</button>
            <Link className="btn btn-primary" href={`/admin/employees/${e.id}`}>View profile</Link>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <Link href="/admin/employees" className="back"><Icon name="arrowLeft" size={16} />Employees</Link>
      <PageHead title="Add employee" sub="An employee ID and a temporary password are created automatically." />
      <div className="card form-card">
        <EmployeeForm submitLabel="Create account" onCancel={() => router.push('/admin/employees')} onSubmit={async (form) => setCreated(await api('/employees', { method: 'POST', body: form }))} />
      </div>
    </>
  );
}

export default function NewEmployeePage() {
  return <Guard role="admin"><NewEmployee /></Guard>;
}
