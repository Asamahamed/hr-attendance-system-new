'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Guard from '@/components/Guard';
import Icon from '@/components/icons';
import { Alert, Avatar, Empty, PageHead, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';

const TABS = [['all', 'All'], ['active', 'Active'], ['inactive', 'Deactivated']];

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
      <PageHead title="Employees" sub={data ? `${data.total} employee${data.total === 1 ? '' : 's'}${search ? ` matching “${search}”` : ''}` : ' '}>
        <Link className="btn btn-primary" href="/admin/employees/new"><Icon name="plus" size={17} />Add employee</Link>
      </PageHead>
      <div className="toolbar">
        <span className="input-ico search"><Icon name="search" size={17} /><input type="search" placeholder="Search by name…" aria-label="Search by name" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></span>
        <div className="seg" role="tablist" aria-label="Status">
          {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={status === k} className={status === k ? 'on' : ''} onClick={() => { setStatus(k); setPage(1); }}>{label}</button>)}
        </div>
      </div>
      <Alert>{error?.message}</Alert>
      {data && data.items.length === 0 ? <Empty icon="users">{search ? `No employee named “${search}”.` : 'No employees here yet.'}</Empty> : null}
      {data && data.items.length > 0 ? (
        <div className="card table-wrap flush">
          <table className="table list">
            <thead><tr><th>Employee</th><th>ID</th><th>Department</th><th>Designation</th><th>Status</th><th aria-label="Open" /></tr></thead>
            <tbody>
              {data.items.map((e) => (
                <tr key={e.id}>
                  <td data-label="Employee">
                    <Link href={`/admin/employees/${e.id}`} className="person"><Avatar name={e.fullName} /><span><b>{e.fullName}</b><small>{e.email}</small></span></Link>
                  </td>
                  <td data-label="ID"><span className="mono">{e.employeeId}</span></td>
                  <td data-label="Department">{e.department ? <span className="pill">{e.department}</span> : '—'}</td>
                  <td data-label="Designation">{e.designation || '—'}</td>
                  <td data-label="Status"><StatusBadge active={e.isActive} /></td>
                  <td className="row-go"><Link href={`/admin/employees/${e.id}`} aria-label={`Open ${e.fullName}`}><Icon name="arrowRight" size={16} /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {data && data.pages > 1 ? (
        <div className="pager">
          <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="arrowLeft" size={16} />Previous</button>
          <span>Page {data.page} of {data.pages}</span>
          <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next<Icon name="arrowRight" size={16} /></button>
        </div>
      ) : null}
    </>
  );
}

export default function EmployeesPage() {
  return <Guard role="admin"><EmployeeList /></Guard>;
}
