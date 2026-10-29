import { useState, type FormEvent } from 'react';
import { Badge, Card, ErrorBox, Notice, PageHead } from '../components/ui';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

export function Account() {
  const { session, role } = useAuth();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const change = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null); setError(null);
    if (pw.length < 12 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[0-9]/.test(pw)) {
      setError('Use at least 12 characters with upper and lower case letters and a number.'); return;
    }
    if (pw !== pw2) { setError('The two passwords do not match.'); return; }
    setBusy(true);
    const { error: err } = await supabase!.auth.updateUser({ password: pw });
    setBusy(false);
    if (err) setError(err.message);
    else { setMsg('Password changed. Use it the next time you sign in.'); setPw(''); setPw2(''); }
  };

  return (
    <>
      <PageHead title="Account" subtitle="Your staff account." />
      <div className="grid two">
        <Card title="Signed in as">
          <dl className="kv">
            <dt>Email</dt><dd>{session?.user.email}</dd>
            <dt>Access</dt><dd>{role === 'admin' ? <Badge tone="brand">Admin</Badge> : <Badge>Viewer · read only</Badge>}</dd>
          </dl>
        </Card>
        <Card title="Change password" subtitle="Change the starting password straight after your first sign-in.">
          <form className="grid" style={{ gap: 12 }} onSubmit={change}>
            <div className="field"><label htmlFor="p1">New password</label><input id="p1" className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
            <div className="field"><label htmlFor="p2">Repeat new password</label><input id="p2" className="input" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
            {error ? <ErrorBox message={error} /> : null}
            {msg ? <Notice>{msg}</Notice> : null}
            <div><button className="btn primary" type="submit" disabled={busy || !pw}>{busy ? 'Saving…' : 'Change password'}</button></div>
          </form>
        </Card>
      </div>
    </>
  );
}
