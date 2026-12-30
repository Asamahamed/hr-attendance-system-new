'use client';
import Icon from './icons';

// Small shared UI pieces.
export function Alert({ kind = 'error', children }) {
  if (!children) return null;
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon name={kind === 'error' ? 'x' : 'check'} size={16} />
      <span>{children}</span>
    </div>
  );
}

export function Field({ label, error, hint, children }) {
  return (
    <label className={error ? 'field has-error' : 'field'}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function Button({ loading, children, className = 'btn btn-primary', ...rest }) {
  return (
    <button className={className} disabled={loading || rest.disabled} {...rest}>
      {loading ? <span className="spinner sm" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function StatusBadge({ active }) {
  return <span className={active ? 'badge badge-green' : 'badge badge-grey'}><i className="badge-dot" />{active ? 'Active' : 'Deactivated'}</span>;
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{sub ? <p className="muted">{sub}</p> : null}</div>
      {children ? <div className="page-actions">{children}</div> : null}
    </div>
  );
}

export function Empty({ icon = 'search', children }) {
  return <div className="empty"><span className="empty-ico"><Icon name={icon} size={22} /></span><p>{children}</p></div>;
}

const TONES = ['indigo', 'emerald', 'amber', 'rose', 'sky', 'violet'];
const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
const toneOf = (name = '') => TONES[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length];

/** Round avatar with the person's initials; the colour is fixed per name. */
export function Avatar({ name, size = 'md' }) {
  return <span className={`avatar avatar-${size} tone-${toneOf(name)}`} aria-hidden>{initials(name)}</span>;
}

export function StatCard({ icon, tone = 'indigo', label, value, sub }) {
  return (
    <div className="card stat">
      <span className={`stat-ico tone-${tone}`}><Icon name={icon} size={20} /></span>
      <div><small>{label}</small><b>{value}</b>{sub ? <span className="muted">{sub}</span> : null}</div>
    </div>
  );
}
