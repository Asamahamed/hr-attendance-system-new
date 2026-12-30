'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Guard from '@/components/Guard';
import { Alert, Empty, PageHead, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';

function EmployeeList() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Small delay so we search after the user stops typing.
    const t = setTimeout(() => {
      api('/employees', { query: { search, status, page } }).then((d) => { setData(d); setError(null); }).catch(setError);
    }, 250);
    return () => clearTimeout(t);
  }, [search, status, page]);

  return (
    <>
      <PageHead title="Employees" sub={data ? `${data.total} employee${data.total === 1 ? '' : 's'}` : ' '}>
        <Link className="btn btn-primary" href="/admin/employees/new">+ Add employee</Link>
      </PageHead>
      <div className="card toolbar">
        <input type="search" placeholder="Search by name…" aria-label="Search by name" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="all">All</option><option value="active">Active</option><option value="inactive">Deactivated</option>
        </select>
      </div>
      <Alert>{error?.message}</Alert>
      {data && data.items.length === 0 ? <Empty>{search ? `No employee named “${search}”.` : 'No employees yet. Add the first one.'}</Empty> : null}
      {data && data.items.length > 0 ? (
        <div className="card table-wrap flush">
          <table className="table list">
            <thead><tr><th>Employee</th><th>ID</th><th>Department</th><th>Designation</th><th>Status</th></tr></thead>
            <tbody>
              {data.items.map((e) => (
                <tr key={e.id}>
                  <td data-label="Employee"><Link href={`/admin/employees/${e.id}`} className="strong-link">{e.fullName}</Link><small className="muted block">{e.email}</small></td>
                  <td data-label="ID">{e.employeeId}</td>
                  <td data-label="Department">{e.department || '—'}</td>
                  <td data-label="Designation">{e.designation || '—'}</td>
                  <td data-label="Status"><StatusBadge active={e.isActive} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {data && data.pages > 1 ? (
        <div className="pager">
          <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button>
          <span>Page {data.page} of {data.pages}</span>
          <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      ) : null}
    </>
  );
}

export default function EmployeesPage() {
  return <Guard role="admin"><EmployeeList /></Guard>;
}
