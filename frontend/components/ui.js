'use client';
// Small shared UI pieces.
export function Alert({ kind = 'error', children }) {
  if (!children) return null;
  return <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>;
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
  return <span className={active ? 'badge badge-green' : 'badge badge-grey'}>{active ? 'Active' : 'Deactivated'}</span>;
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{sub ? <p className="muted">{sub}</p> : null}</div>
      {children ? <div className="page-actions">{children}</div> : null}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
