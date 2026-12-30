'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Guard from '@/components/Guard';
import EmployeeForm from '@/components/EmployeeForm';
import TempPassword from '@/components/TempPassword';
import { PageHead } from '@/components/ui';
import { api } from '@/lib/api';

function NewEmployee() {
  const router = useRouter();
  const [created, setCreated] = useState(null);

  if (created) {
    return (
      <>
        <PageHead title="Employee added" sub={`${created.employee.fullName} · ${created.employee.employeeId}`} />
        <div className="card">
          <TempPassword email={created.employee.email} password={created.tempPassword} />
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={() => setCreated(null)}>Add another</button>
            <Link className="btn btn-primary" href={`/admin/employees/${created.employee.id}`}>View profile</Link>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <PageHead title="Add employee" sub="A temporary password is generated automatically." />
      <div className="card">
        <EmployeeForm submitLabel="Create account" onCancel={() => router.push('/admin/employees')} onSubmit={async (form) => setCreated(await api('/employees', { method: 'POST', body: form }))} />
      </div>
    </>
  );
}

export default function NewEmployeePage() {
  return <Guard role="admin"><NewEmployee /></Guard>;
}
