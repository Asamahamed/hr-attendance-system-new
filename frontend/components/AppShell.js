'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from './AuthProvider';

const LINKS = {
  admin: [
    { href: '/admin', label: 'Dashboard' },
    { href: '/admin/employees', label: 'Employees' },
    { href: '/admin/reports', label: 'Reports' },
  ],
  employee: [{ href: '/attendance', label: 'My attendance' }],
};

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = LINKS[user.role] || [];
  const active = (href) => (href === '/admin' ? path === href : path.startsWith(href));

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <Link href={links[0]?.href || '/'} className="brand"><span className="logo">HR</span> Attendance</Link>
          <button className="menu-btn" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
          <nav className={open ? 'nav open' : 'nav'} onClick={() => setOpen(false)}>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={active(l.href) ? 'active' : ''}>{l.label}</Link>
            ))}
            <span className="who" title={user.email}>{user.fullName}<small>{user.role === 'admin' ? 'Administrator' : user.employeeId}</small></span>
            <button className="btn btn-ghost" onClick={logout}>Log out</button>
          </nav>
        </div>
      </header>
      <main className="container">{children}</main>
    </>
  );
}
