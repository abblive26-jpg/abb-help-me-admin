import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { useLoad } from '../lib/useLoad';
import { Icon, type IconName } from './icons';
import { applyTheme, getTheme, type Theme } from '../lib/theme';
import { Badge } from './ui';

const NAV: { group: string; items: { to: string; label: string; icon: IconName; count?: 'reports' | 'people' }[] }[] = [
  { group: 'Insights', items: [
    { to: '/', label: 'Overview', icon: 'overview' },
    { to: '/wellbeing', label: 'Wellbeing', icon: 'heart' },
    { to: '/mood', label: 'Daily mood & roles', icon: 'smile' },
    { to: '/feedback', label: 'Employee feedback', icon: 'inbox' },
  ] },
  { group: 'Moderation', items: [
    { to: '/reports', label: 'Reported posts', icon: 'flag', count: 'reports' },
    { to: '/posts', label: 'All posts', icon: 'posts' },
    { to: '/safety', label: 'Chat safety', icon: 'shield', count: 'people' },
  ] },
  { group: 'Administration', items: [
    { to: '/users', label: 'Users', icon: 'users' },
    { to: '/content', label: 'Resources & communities', icon: 'book' },
    { to: '/audit', label: 'Audit log', icon: 'list' },
    { to: '/account', label: 'Account', icon: 'key' },
  ] },
];

export function Layout() {
  const { session, role, signOut } = useAuth();
  const wide = () => window.matchMedia('(min-width: 901px)').matches;
  const [open, setOpen] = useState(wide);
  const [theme, setTheme] = useState<Theme>(getTheme);
  const loc = useLocation();

  // On a phone the menu starts closed and closes after a choice; on a wide screen it starts open and the button collapses it.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px)');
    const onChange = () => setOpen(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useEffect(() => { if (!wide()) setOpen(false); }, [loc.pathname]);
  const pick = (t: Theme) => { setTheme(t); applyTheme(t); };
  const { data: o } = useLoad(() => api.overview(), [loc.pathname]);
  const counts = { reports: o?.reported_posts ?? 0, people: o?.reported_people ?? 0 };

  return (
    <div className={`shell ${open ? 'nav-open' : 'nav-closed'}`}>
      {open ? <button className="nav-scrim" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}
      <nav id="main-nav" className={`sidebar${open ? ' open' : ''}`} aria-label="Main">
        <div className="brand">
          <div className="brand-mark" aria-hidden>AH</div>
          <div><b>ABB Help Me</b><span>Admin console</span></div>
        </div>
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="nav-group">{g.group}</div>
            <div className="nav">
              {g.items.map((i) => (
                <NavLink key={i.to} to={i.to} end={i.to === '/'} onClick={() => { if (!wide()) setOpen(false); }}>
                  <Icon name={i.icon} />{i.label}
                  {i.count && counts[i.count] ? <span className="count" aria-label={`${counts[i.count]} open`}>{counts[i.count]}</span> : null}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
        <div className="sidebar-foot small muted">
          Data is shown under the ABB Help Me privacy rules. Individual wellbeing check-ins are never shown.
        </div>
      </nav>
      <div className="main">
        <header className="topbar">
          <button className="btn ghost menu-btn" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="main-nav"><Icon name="menu" /></button>
          <div className="small muted" style={{ flex: 1 }} />
          <div className="toolbar">
            <div className="theme" role="group" aria-label="Colour theme">
              {([['light', 'sun', 'Light'], ['system', 'monitor', 'Match device'], ['dark', 'moon', 'Dark']] as const).map(([t, ic, name]) => (
                <button key={t} aria-pressed={theme === t} aria-label={name} title={name} onClick={() => pick(t)}><Icon name={ic} /></button>
              ))}
            </div>
            <Badge tone={role === 'admin' ? 'brand' : undefined}>{role === 'admin' ? 'Admin' : 'Viewer · read only'}</Badge>
            <span className="small muted who" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>{session?.user.email}</span>
            <button className="btn sm" onClick={() => void signOut()}><Icon name="logout" />Sign out</button>
          </div>
        </header>
        <main className="page"><Outlet /></main>
      </div>
    </div>
  );
}
