'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { homeFor, useAuth } from '@/components/AuthProvider';
import { Alert, Button, Field } from '@/components/ui';

export default function LoginPage() {
  const { user, loading, setUser } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && user) router.replace(homeFor(user)); }, [loading, user, router]);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { user } = await api('/auth/login', { method: 'POST', body: form });
      setUser(user);
      router.replace(homeFor(user));
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <div className="auth-brand"><span className="logo">HR</span><div><h1>HR &amp; Attendance</h1><p className="muted">Log in to continue</p></div></div>
        <Alert>{error?.message}</Alert>
        <Field label="Email" error={error?.field?.('email')}>
          <input type="email" autoComplete="username" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" error={error?.field?.('password')}>
          <input type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Button type="submit" loading={busy} className="btn btn-primary btn-block">Log in</Button>
        <p className="muted small center">New employee? Use the temporary password from your administrator. You will set your own password next.</p>
      </form>
    </div>
  );
}
