import { useState, type FormEvent } from 'react';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { ErrorBox } from '../components/ui';
import { useAuth } from '../lib/auth';

export function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    const err = await signIn(email, password);
    if (err) { setError(err); setBusy(false); }
  };

  return (
    <div className="login">
      <div className="login-theme"><ThemeSwitch /></div>
      <form className="card" onSubmit={submit}>
        <div className="brand" style={{ padding: 0 }}>
          <div className="brand-mark" aria-hidden>AH</div>
          <div><b>ABB Help Me</b><span>Admin console</span></div>
        </div>
        <div>
          <h1>Sign in</h1>
          <p className="muted small" style={{ margin: '4px 0 0' }}>Staff access only. Activity in this console is recorded.</p>
        </div>
        <div className="field">
          <label htmlFor="em">Email</label>
          <input id="em" className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="pw">Password</label>
          <input id="pw" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error ? <ErrorBox message={error} /> : null}
        <button className="btn primary" type="submit" disabled={busy} style={{ justifyContent: 'center' }}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="small muted" style={{ margin: 0 }}>You are signed out after 30 minutes without activity, or when you close this tab.</p>
      </form>
    </div>
  );
}
