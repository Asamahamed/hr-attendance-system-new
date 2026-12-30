'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { homeFor, useAuth } from '@/components/AuthProvider';

// "/" sends each user to their own start page.
export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading) router.replace(homeFor(user)); }, [loading, user, router]);
  return <div className="center-page"><span className="spinner" aria-label="Loading" /></div>;
}
