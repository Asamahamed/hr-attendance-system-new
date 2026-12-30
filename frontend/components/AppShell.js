'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import Icon from './icons';
import { Avatar } from './ui';

const LINKS = {
  admin: [
    { href: '/admin', label: 'Dashboard', icon: 'dashboard' },
    { href: '/admin/employees', label: 'Employees', icon: 'users' },
    { href: '/admin/reports', label: 'Reports', icon: 'chart' },
  ],
  employee: [{ href: '/attendance', label: 'My attendance', icon: 'clock' }],
};

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = LINKS[user.role] || [];
  const active = (href) => (href === '/admin' ? path === href : path.startsWith(href));
  useEffect(() => { setOpen(false); }, [path]);

  return (
    <div className="shell">
      <aside className={open ? 'side open' : 'side'}>
        <div className="side-top">
          <Link href={links[0]?.href || '/'} className="brand"><span className="logo"><Icon name="clock" size={18} strokeWidth={2.4} /></span><span>WorkTrack<small>HR &amp; Attendance</small></span></Link>
          <button className="icon-btn side-close" aria-label="Close menu" onClick={() => setOpen(false)}><Icon name="x" /></button>
        </div>
        <p className="side-label">{user.role === 'admin' ? 'Administration' : 'Employee'}</p>
        <nav className="nav">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={active(l.href) ? 'active' : ''}><Icon name={l.icon} />{l.label}</Link>
          ))}
          <Link href="/change-password" className={path === '/change-password' ? 'active' : ''}><Icon name="key" />Change password</Link>
        </nav>
        <div className="side-user">
          <Avatar name={user.fullName} />
          <span className="who"><b>{user.fullName}</b><small>{user.role === 'admin' ? 'Administrator' : `${user.employeeId}${user.designation ? ` · ${user.designation}` : ''}`}</small></span>
          <button className="icon-btn" onClick={logout} aria-label="Log out" title="Log out"><Icon name="logout" /><span className="sr">Log out</span></button>
        </div>
      </aside>
      {open ? <div className="scrim" onClick={() => setOpen(false)} aria-hidden /> : null}

      <div className="main-col">
        <header className="mobile-top">
          <button className="icon-btn menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" /></button>
          <span className="brand"><span className="logo sm"><Icon name="clock" size={15} strokeWidth={2.4} /></span>WorkTrack</span>
          <Avatar name={user.fullName} size="sm" />
        </header>
        <main className="container">{children}</main>
      </div>
    </div>
  );
}
