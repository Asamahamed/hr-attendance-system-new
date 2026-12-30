'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { homeFor, useAuth } from './AuthProvider';
import AppShell from './AppShell';

/** Shows the page only to logged-in users with the right role.
 *  (The API checks the same rules again: this guard is for a smooth UI, not for security.) */
export default function Guard({ role, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const allowed = user && !user.mustChangePassword && (!role || user.role === role);

  useEffect(() => {
    if (!loading && !allowed) router.replace(homeFor(user));
  }, [loading, allowed, user, router]);

  if (loading || !allowed) return <div className="center-page"><span className="spinner" aria-label="Loading" /></div>;
  return <AppShell>{children}</AppShell>;
}
