'use client';
import { useState } from 'react';
import { Alert, Button, Field } from './ui';

const FIELDS = [
  { name: 'fullName', label: 'Full name', required: true, autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email', hint: 'The employee logs in with this email.' },
  { name: 'phone', label: 'Phone number', type: 'tel', autoComplete: 'tel', hint: 'e.g. 0771234567' },
  { name: 'department', label: 'Department' },
  { name: 'designation', label: 'Designation' },
];

/** Add / edit form. The server validates again; its field errors are shown under each input. */
export default function EmployeeForm({ initial = {}, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map((f) => [f.name, initial[f.name] || ''])));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (!form.fullName.trim() || !form.email.trim()) return setError({ message: 'Full name and email are required.' });
    setBusy(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} noValidate className="form-grid">
      <div className="span2"><Alert>{error?.message}</Alert></div>
      {FIELDS.map((f) => (
        <Field key={f.name} label={`${f.label}${f.required ? ' *' : ''}`} error={error?.field?.(f.name)} hint={f.hint}>
          <input type={f.type || 'text'} autoComplete={f.autoComplete} value={form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
        </Field>
      ))}
      <div className="span2 form-actions">
        {onCancel ? <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button> : null}
        <Button type="submit" loading={busy}>{submitLabel}</Button>
      </div>
    </form>
  );
}
