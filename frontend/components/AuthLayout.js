import Icon from './icons';

/** Split screen for login and password pages: brand panel on the left, form on the right. */
export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <section className="auth-hero" aria-hidden>
        <div className="brand light"><span className="logo"><Icon name="clock" size={18} strokeWidth={2.4} /></span><span>WorkTrack<small>HR &amp; Attendance</small></span></div>
        <div className="hero-copy">
          <h2>Simple attendance for every team.</h2>
          <p>Check in and out in one tap, see your hours, and give HR a clear monthly report.</p>
          <ul>
            <li><Icon name="clock" size={16} />Multiple work sessions per day</li>
            <li><Icon name="chart" size={16} />Daily and monthly hour totals</li>
            <li><Icon name="shield" size={16} />Secure accounts with role-based access</li>
          </ul>
        </div>
        <div className="hero-card">
          <span className="pulse" /><div><b>Checked in · 08:30</b><small>Session 1 · Operations</small></div><span className="hero-time">7h 45m</span>
        </div>
      </section>
      <section className="auth-side">{children}</section>
    </div>
  );
}
