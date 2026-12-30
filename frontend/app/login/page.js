'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { homeFor, useAuth } from '@/components/AuthProvider';
import AuthLayout from '@/components/AuthLayout';
import Icon from '@/components/icons';
import { Alert, Button, Field } from '@/components/ui';

export default function LoginPage() {
  const { user, loading, setUser } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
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
    <AuthLayout>
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="brand mobile-only"><span className="logo"><Icon name="clock" size={18} strokeWidth={2.4} /></span><span>WorkTrack<small>HR &amp; Attendance</small></span></div>
        <h1>Welcome back</h1>
        <p className="muted">Log in with the email your administrator registered.</p>
        <Alert>{error?.message}</Alert>
        <Field label="Email" error={error?.field?.('email')}>
          <span className="input-ico"><Icon name="mail" size={17} /><input type="email" autoComplete="username" placeholder="you@company.com" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></span>
        </Field>
        <Field label="Password" error={error?.field?.('password')}>
          <span className="input-ico"><Icon name="key" size={17} />
            <input type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" className="show-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
          </span>
        </Field>
        <Button type="submit" loading={busy} className="btn btn-primary btn-block btn-lg">Log in <Icon name="arrowRight" size={17} /></Button>
        <p className="note"><Icon name="shield" size={15} />New employee? Use the temporary password from your administrator. You will choose your own password next.</p>
      </form>
    </AuthLayout>
  );
}
