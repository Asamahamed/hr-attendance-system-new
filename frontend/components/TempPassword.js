'use client';
import { useState } from 'react';

/** Shows a new temporary password once, with a copy button. */
export default function TempPassword({ email, password }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(password); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <div className="temp-pass">
      <p><b>Temporary password</b> for {email}:</p>
      <div className="temp-row"><code>{password}</code><button type="button" className="btn btn-ghost" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button></div>
      <p className="muted small">Give this to the employee. It is shown only once. They must set their own password at first login.</p>
    </div>
  );
}
