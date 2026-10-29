import { useState } from 'react';
import { Icon } from '../components/icons';
import { Badge, Card, Drawer, Empty, ErrorBox, Loading, Notice, PageHead, useConfirm } from '../components/ui';
import { api, type Resource } from '../lib/api';
import { useAuth } from '../lib/auth';
import { date, num } from '../lib/format';
import { RESOURCE_GROUPS, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

const BLANK: Resource = { id: '', grp: 'wellbeing', title: '', subtitle: '', body: '', url: '', phone: '', email: '', verified: false, source: 'ABB', reviewed_at: null, sort: 200 };

export function Content() {
  const { isAdmin } = useAuth();
  const { ask, dialog } = useConfirm();
  const res = useLoad(() => api.resources());
  const com = useLoad(() => api.communities());
  const [edit, setEdit] = useState<Resource | null>(null);
  const [leaderEmail, setLeaderEmail] = useState<Record<string, string>>({});
  const [comError, setComError] = useState<string | null>(null);

  const addLeader = async (id: string) => {
    setComError(null);
    try { await api.setLeader(id, leaderEmail[id] ?? '', true); setLeaderEmail((m) => ({ ...m, [id]: '' })); com.reload(); }
    catch (e) { setComError(e instanceof Error ? e.message : 'Could not add the leader.'); }
  };

  return (
    <>
      <PageHead title="Resources & communities" subtitle="What employees see in Resources, and who leads each community." />
      <Card title="Resources" subtitle="Mark a resource verified and set its review date once ABB has approved it. External resources are labelled in the app."
        actions={isAdmin ? <button className="btn primary" onClick={() => setEdit({ ...BLANK })}>Add resource</button> : undefined} pad={false}>
        {res.error ? <div className="card-body"><ErrorBox message={res.error} /></div> : !res.data ? <Loading /> : !res.data.length ? <Empty>No resources.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Resource</th><th>Group</th><th>Source</th><th>Contact</th><th>Status</th><th>Reviewed</th></tr></thead>
              <tbody>
                {res.data.map((r) => (
                  <tr key={r.id} className={isAdmin ? 'clickable' : undefined} tabIndex={isAdmin ? 0 : undefined}
                    onClick={isAdmin ? () => setEdit({ ...r }) : undefined} onKeyDown={isAdmin ? (e) => { if (e.key === 'Enter') setEdit({ ...r }); } : undefined}>
                    <td><b>{r.title}</b><div className="small muted">{r.subtitle}</div></td>
                    <td>{label(RESOURCE_GROUPS, r.grp)}</td>
                    <td>{r.source}</td>
                    <td className="small">{[r.phone, r.email, r.url].filter(Boolean).join(' · ') || <span className="muted">None</span>}</td>
                    <td>{r.verified ? <Badge tone="good">Verified</Badge> : <Badge tone="warn">Not verified</Badge>}</td>
                    <td className="small muted">{date(r.reviewed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Communities" subtitle="Leaders' posts carry a Community leader badge in the app." pad={false}>
        {comError ? <div className="card-body"><ErrorBox message={comError} /></div> : null}
        {com.error ? <div className="card-body"><ErrorBox message={com.error} /></div> : !com.data ? <Loading /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Community</th><th className="r">Members</th><th className="r">Posts this week</th><th>Leaders</th></tr></thead>
              <tbody>
                {com.data.map((c) => (
                  <tr key={c.id}>
                    <td><b>{c.name}</b><div className="small muted">{c.description}</div></td>
                    <td className="r num">{num(c.members)}</td>
                    <td className="r num">{num(c.posts_7d)}</td>
                    <td>
                      <div className="grid" style={{ gap: 6 }}>
                        {c.leaders.map((l) => (
                          <div key={l.user_id} className="toolbar small">
                            {l.email}
                            {isAdmin ? <button className="btn sm ghost" onClick={() => ask({
                              title: 'Remove this leader?', message: `${l.email} will no longer show the leader badge in ${c.name}.`, confirm: 'Remove',
                              run: async () => { await api.setLeader(c.id, l.email, false); com.reload(); },
                            })}><Icon name="x" /></button> : null}
                          </div>
                        ))}
                        {!c.leaders.length ? <span className="small muted">None</span> : null}
                        {isAdmin ? (
                          <div className="toolbar">
                            <input className="input" style={{ height: 28, width: 210 }} placeholder="Leader's account email" aria-label={`Add leader to ${c.name}`}
                              value={leaderEmail[c.id] ?? ''} onChange={(e) => setLeaderEmail((m) => ({ ...m, [c.id]: e.target.value }))} />
                            <button className="btn sm" disabled={!leaderEmail[c.id]?.trim()} onClick={() => addLeader(c.id)}>Add</button>
                          </div>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edit ? <ResourceEditor value={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); res.reload(); }}
        onDelete={() => ask({ title: 'Delete this resource?', message: 'It disappears from the app and from people\'s saved items.', confirm: 'Delete', danger: true,
          run: async () => { await api.deleteResource(edit.id); setEdit(null); res.reload(); } })} /> : null}
      {dialog}
    </>
  );
}

function ResourceEditor({ value, onClose, onSaved, onDelete }: { value: Resource; onClose: () => void; onSaved: () => void; onDelete: () => void }) {
  const [r, setR] = useState<Resource>(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = !value.id;
  const set = <K extends keyof Resource>(k: K, v: Resource[K]) => setR((x) => ({ ...x, [k]: v }));

  const save = async () => {
    if (!/^[a-z0-9-]{2,40}$/.test(r.id)) { setError('Id: 2 to 40 lowercase letters, numbers or dashes, e.g. r-eap.'); return; }
    if (!r.title.trim()) { setError('Add a title.'); return; }
    setBusy(true); setError(null);
    try { await api.saveResource(r); onSaved(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); setBusy(false); }
  };

  return (
    <Drawer title={isNew ? 'New resource' : r.title} subtitle={isNew ? undefined : r.id} onClose={onClose}>
      <div className="grid" style={{ gap: 12 }}>
        {isNew ? <div className="field"><label htmlFor="r-id">Id</label><input id="r-id" className="input" value={r.id} onChange={(e) => set('id', e.target.value.trim())} placeholder="r-eap" /></div> : null}
        <div className="field"><label htmlFor="r-t">Title</label><input id="r-t" className="input" value={r.title} onChange={(e) => set('title', e.target.value)} /></div>
        <div className="field"><label htmlFor="r-s">Subtitle</label><input id="r-s" className="input" value={r.subtitle} onChange={(e) => set('subtitle', e.target.value)} /></div>
        <div className="field"><label htmlFor="r-b">Text</label><textarea id="r-b" className="input" rows={5} value={r.body} onChange={(e) => set('body', e.target.value)} /></div>
        <div className="grid two" style={{ gap: 12 }}>
          <div className="field"><label htmlFor="r-g">Group</label>
            <select id="r-g" className="select" value={r.grp} onChange={(e) => set('grp', e.target.value)}>
              {Object.entries(RESOURCE_GROUPS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          <div className="field"><label htmlFor="r-src">Source</label>
            <select id="r-src" className="select" value={r.source} onChange={(e) => set('source', e.target.value as Resource['source'])}>
              <option value="ABB">ABB</option><option value="External">External</option>
            </select></div>
        </div>
        <div className="field"><label htmlFor="r-p">Phone</label><input id="r-p" className="input" value={r.phone ?? ''} onChange={(e) => set('phone', e.target.value)} /></div>
        <div className="field"><label htmlFor="r-e">Email</label><input id="r-e" className="input" value={r.email ?? ''} onChange={(e) => set('email', e.target.value)} /></div>
        <div className="field"><label htmlFor="r-u">Link (https://…)</label><input id="r-u" className="input" value={r.url ?? ''} onChange={(e) => set('url', e.target.value)} /></div>
        <div className="grid two" style={{ gap: 12 }}>
          <div className="field"><label htmlFor="r-rv">Last reviewed</label><input id="r-rv" className="input" type="date" value={r.reviewed_at ?? ''} onChange={(e) => set('reviewed_at', e.target.value || null)} /></div>
          <div className="field"><label htmlFor="r-o">Order</label><input id="r-o" className="input" type="number" value={r.sort} onChange={(e) => set('sort', Number(e.target.value) || 0)} /></div>
        </div>
        <label className="toolbar"><input type="checkbox" checked={r.verified} onChange={(e) => set('verified', e.target.checked)} /> Verified by ABB</label>
        <Notice>Only add contact details ABB has approved. They are shown to every employee.</Notice>
        {error ? <ErrorBox message={error} /> : null}
        <div className="toolbar">
          <button className="btn primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          {!isNew ? <button className="btn danger" onClick={onDelete} disabled={busy}><Icon name="trash" />Delete</button> : null}
        </div>
      </div>
    </Drawer>
  );
}
