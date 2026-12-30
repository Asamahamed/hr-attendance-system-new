'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { homeFor, useAuth } from '@/components/AuthProvider';
import AuthLayout from '@/components/AuthLayout';
import Icon from '@/components/icons';
import { Alert, Button, Field } from '@/components/ui';

const rules = (p) => [
  { ok: p.length >= 8, text: 'At least 8 characters' },
  { ok: /[A-Za-z]/.test(p), text: 'A letter' },
  { ok: /\d/.test(p), text: 'A number' },
];

export default function ChangePasswordPage() {
  const { user, loading, setUser, logout } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, user, router]);
  if (loading || !user) return <div className="center-page"><span className="spinner" aria-label="Loading" /></div>;

  const forced = user.mustChangePassword;
  const mismatch = form.confirm && form.confirm !== form.newPassword;

  async function submit(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return setError({ message: 'The two new passwords do not match.' });
    setError(null);
    setBusy(true);
    try {
      const { user } = await api('/auth/change-password', { method: 'POST', body: { currentPassword: form.currentPassword, newPassword: form.newPassword } });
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
        <span className="auth-ico"><Icon name="key" size={22} /></span>
        <h1>{forced ? 'Set your own password' : 'Change password'}</h1>
        <p className="muted">{forced ? `Welcome, ${user.fullName}. You logged in with a temporary password. Choose a new one to continue.` : 'Choose a new password for your account.'}</p>
        <Alert>{error?.message}</Alert>
        <Field label={forced ? 'Temporary password' : 'Current password'} error={error?.field?.('currentPassword')}>
          <input type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
        </Field>
        <Field label="New password" error={error?.field?.('newPassword')}>
          <input type="password" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
        </Field>
        <ul className="rules">{rules(form.newPassword).map((r) => <li key={r.text} className={r.ok ? 'ok' : ''}><Icon name={r.ok ? 'check' : 'x'} size={13} />{r.text}</li>)}</ul>
        <Field label="Confirm new password" error={mismatch ? 'Passwords do not match.' : null}>
          <input type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
        </Field>
        <Button type="submit" loading={busy} className="btn btn-primary btn-block btn-lg">Save password</Button>
        <button type="button" className="btn btn-ghost btn-block" onClick={forced ? logout : () => router.back()}>{forced ? 'Log out' : 'Cancel'}</button>
      </form>
    </AuthLayout>
  );
}
