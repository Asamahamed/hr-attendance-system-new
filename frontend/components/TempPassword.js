'use client';
import { useState } from 'react';
import Icon from './icons';

/** Shows a new temporary password once, with a copy button. */
export default function TempPassword({ email, password }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(password); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <div className="temp-pass">
      <p className="temp-label"><Icon name="key" size={16} />Temporary password for <b>{email}</b></p>
      <div className="temp-row"><code>{password}</code><button type="button" className="btn btn-ghost" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={16} />{copied ? 'Copied' : 'Copy'}</button></div>
      <p className="muted small">Shown only once. The employee must set their own password at first login.</p>
    </div>
  );
}
