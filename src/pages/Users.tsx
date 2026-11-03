import { useEffect, useState } from 'react';
import { Icon } from '../components/icons';
import { Badge, Card, Drawer, Empty, ErrorBox, Loading, Notice, PageHead, Pager, useConfirm } from '../components/ui';
import { api, type UserRow } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ago, date, downloadCsv } from '../lib/format';
import { startingPassword } from '../lib/password';
import { EXPERIENCE, ROLES, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

const LIMIT = 50;

export function Users() {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<UserRow | null>(null);
  useEffect(() => { const t = setTimeout(() => { setSearch(q); setOffset(0); }, 300); return () => clearTimeout(t); }, [q]);
  const { data, error, loading, reload } = useLoad(() => api.users(search, LIMIT, offset), [search, offset]);
  const total = Number(data?.[0]?.total ?? 0);

  return (
    <>
      <PageHead title="Users" subtitle="Everyone with an account. Wellbeing check-ins are private and are not shown here."
        actions={<button className="btn" disabled={!data?.length} onClick={() => downloadCsv('users', (data ?? []).map(({ total: _t, ...r }) => r) as unknown as Record<string, unknown>[])}><Icon name="download" />CSV</button>} />
      <Card pad={false}>
        <div className="card-head">
          <input className="input" placeholder="Search email, name or username" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" style={{ width: 280 }} />
          <span className="small muted num">{total} accounts</span>
        </div>
        {error ? <div className="card-body"><ErrorBox message={error} /></div> : loading && !data ? <Loading /> : !data?.length ? <Empty>No users match.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>User</th><th>Role</th><th>Experience</th><th className="r">Posts</th><th className="r">Comments</th><th className="r">Reports against</th><th>Status</th><th>Last sign-in</th></tr></thead>
              <tbody>
                {data.map((u) => (
                  <tr key={u.id} className="clickable" tabIndex={0} onClick={() => setOpen(u)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(u); }}>
                    <td><b>{u.username ? `@${u.username}` : u.display_name && u.display_name !== 'there' ? u.display_name : '—'}</b><div className="small muted">{u.email}</div></td>
                    <td>{label(ROLES, u.role)}</td>
                    <td>{label(EXPERIENCE, u.experience)}</td>
                    <td className="r num">{u.posts}</td>
                    <td className="r num">{u.comments}</td>
                    <td className="r num">{u.reports_against + u.chat_reports_against}</td>
                    <td>{u.staff_role ? <Badge tone="brand">Staff · {u.staff_role}</Badge> : u.suspended ? <Badge tone="critical">Suspended</Badge> : <Badge tone="good">Active</Badge>}</td>
                    <td className="small muted">{ago(u.last_sign_in_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager offset={offset} limit={LIMIT} total={total} onChange={setOffset} />
      </Card>
      {open ? <UserDrawer user={open} onClose={() => setOpen(null)} onChanged={() => { reload(); }} /> : null}
    </>
  );
}

function UserDrawer({ user, onClose, onChanged }: { user: UserRow; onClose: () => void; onChanged: () => void }) {
  const { isAdmin } = useAuth();
  const { ask, dialog } = useConfirm();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.display_name === 'there' ? '' : user.display_name ?? '');
  const [role, setRole] = useState(user.role ?? '');
  const [exp, setExp] = useState(user.experience ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suspended, setSuspended] = useState(user.suspended);
  const [issued, setIssued] = useState<string | null>(null);
  const staff = !!user.staff_role;

  const save = async () => {
    setBusy(true); setError(null);
    try { await api.updateUser(user.id, name, role, exp); setEditing(false); onChanged(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); }
    setBusy(false);
  };

  return (
    <Drawer title={user.display_name && user.display_name !== 'there' ? user.display_name : user.email} subtitle={user.email} onClose={onClose}>
      <div className="toolbar">
        {staff ? <Badge tone="brand">Staff · {user.staff_role}</Badge> : suspended ? <Badge tone="critical">Suspended</Badge> : <Badge tone="good">Active</Badge>}
      </div>
      {!editing ? (
        <dl className="kv">
          <dt>Username</dt><dd>{user.username ? `@${user.username}` : '—'}</dd>
          <dt>Display name</dt><dd>{user.display_name && user.display_name !== 'there' ? user.display_name : '—'}</dd>
          <dt>Role</dt><dd>{label(ROLES, user.role)}</dd>
          <dt>Experience</dt><dd>{label(EXPERIENCE, user.experience)}</dd>
          <dt>Joined</dt><dd>{date(user.created_at)}</dd>
          <dt>Last sign-in</dt><dd>{user.last_sign_in_at ? date(user.last_sign_in_at, true) : 'Never'}</dd>
          <dt>Posts / comments</dt><dd className="num">{user.posts} / {user.comments}</dd>
          <dt>Reports on their posts</dt><dd className="num">{user.reports_against}</dd>
          <dt>Reports in chats</dt><dd className="num">{user.chat_reports_against}</dd>
        </dl>
      ) : (
        <div className="grid" style={{ gap: 12 }}>
          <div className="field"><label htmlFor="u-n">Display name</label><input id="u-n" className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label htmlFor="u-r">Role</label>
            <select id="u-r" className="select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="">Not set</option>{Object.entries(ROLES).filter(([k]) => k !== 'not_set').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          <div className="field"><label htmlFor="u-e">Experience</label>
            <select id="u-e" className="select" value={exp} onChange={(e) => setExp(e.target.value)}>
              <option value="">Not set</option>{Object.entries(EXPERIENCE).filter(([k]) => k !== 'not_set').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          {error ? <ErrorBox message={error} /> : null}
          <div className="toolbar"><button className="btn primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            <button className="btn" onClick={() => setEditing(false)} disabled={busy}>Cancel</button></div>
        </div>
      )}
      {issued ? (
        <Notice tone="warn">
          <b>New starting password for {user.email}:</b>{' '}
          <code style={{ fontSize: 15, userSelect: 'all' }}>{issued}</code>{' '}
          <button className="btn sm" onClick={() => { void navigator.clipboard?.writeText(issued); }}>Copy</button>
          <div className="small">Share it with them privately. It is shown only now and is not stored anywhere readable.</div>
        </Notice>
      ) : null}
      <Notice>Wellbeing check-ins, saved items and private messages belong to the person and are not shown here.</Notice>

      {isAdmin && !staff ? (
        <div className="grid" style={{ gap: 10 }}>
          <h3>Actions</h3>
          <div className="toolbar">
            {!editing ? <button className="btn" onClick={() => setEditing(true)}><Icon name="edit" />Edit profile</button> : null}
            <button className="btn" onClick={() => ask({
              title: suspended ? 'Lift the suspension?' : 'Suspend this account?',
              message: suspended ? 'They can sign in and use the app again.' : 'They are signed out and cannot sign in or see any content until you lift it. Their posts stay up; delete them separately if needed.',
              confirm: suspended ? 'Lift suspension' : 'Suspend', danger: !suspended, needReason: true,
              run: async (r) => { await api.setSuspended(user.id, !suspended, r); setSuspended(!suspended); onChanged(); },
            })}><Icon name="ban" />{suspended ? 'Lift suspension' : 'Suspend'}</button>
            <button className="btn" onClick={() => {
              const pw = startingPassword();
              ask({
                title: 'Reset this password?',
                message: `${user.email} is signed out everywhere and gets a new starting password, shown once on the next screen. They must choose their own password the next time they sign in.`,
                confirm: 'Reset password', needReason: true,
                run: async (r) => { await api.resetPassword(user.id, pw, r); setIssued(pw); onChanged(); },
              });
            }}><Icon name="key" />Reset password</button>
            <button className="btn danger" onClick={() => ask({
              title: 'Delete this account?',
              message: `${user.email} and everything they created (posts, comments, votes, messages, check-ins, photos) are permanently deleted. This cannot be undone.`,
              confirm: 'Delete account', danger: true, needReason: true,
              run: async (r) => { await api.deleteUser(user.id, r); onChanged(); onClose(); },
            })}><Icon name="trash" />Delete account</button>
          </div>
        </div>
      ) : staff ? <Notice>Staff accounts are managed in Supabase (see the README), not here.</Notice> : <Notice>You have read-only access.</Notice>}
      {dialog}
    </Drawer>
  );
}
