import { useEffect, useState } from 'react';
import { Icon } from '../components/icons';
import { PostDrawer } from '../components/PostDrawer';
import { Badge, Card, Empty, ErrorBox, Loading, PageHead, Pager } from '../components/ui';
import { api, type PostRow } from '../lib/api';
import { ago, downloadCsv } from '../lib/format';
import { KINDS, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

const LIMIT = 50;

export function Posts() {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<PostRow | null>(null);
  useEffect(() => { const t = setTimeout(() => { setSearch(q); setOffset(0); }, 300); return () => clearTimeout(t); }, [q]);
  const { data, error, loading, reload } = useLoad(() => api.posts(search, kind, false, LIMIT, offset), [search, kind, offset]);
  const total = Number(data?.[0]?.total ?? 0);

  return (
    <>
      <PageHead title="All posts" subtitle="Everything posted in the community. Authors stay anonymous unless you reveal them."
        actions={<button className="btn" disabled={!data?.length} onClick={() => downloadCsv('posts', (data ?? []).map(({ total: _t, ...r }) => r) as unknown as Record<string, unknown>[])}><Icon name="download" />CSV</button>} />
      <Card pad={false}>
        <div className="card-head">
          <div className="toolbar">
            <input className="input" placeholder="Search title or text" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search posts" style={{ width: 260 }} />
            <select className="select" value={kind} onChange={(e) => { setKind(e.target.value); setOffset(0); }} aria-label="Post type">
              <option value="">All types</option>
              {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <span className="small muted num">{total} posts</span>
        </div>
        {error ? <div className="card-body"><ErrorBox message={error} /></div> : loading && !data ? <Loading /> : !data?.length ? <Empty>No posts match.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Post</th><th>Type</th><th className="r">Comments</th><th className="r">Score</th><th>Status</th><th>Posted</th></tr></thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id} className="clickable" tabIndex={0} onClick={() => setOpen(p)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(p); }}>
                    <td><b>{p.title || 'Personal support post'}</b><div className="clamp muted small">{p.body}</div></td>
                    <td>{label(KINDS, p.kind)}<div className="small muted">{p.category}</div></td>
                    <td className="r num">{p.comments}</td>
                    <td className="r num">{p.score}</td>
                    <td>{p.hidden ? <Badge tone="warn">Hidden</Badge> : p.reports ? <Badge tone="critical">{p.reports} reports</Badge> : <Badge>Visible</Badge>}
                      {p.attachments.length ? <div className="small muted">{p.attachments.length} photo{p.attachments.length === 1 ? '' : 's'}</div> : null}</td>
                    <td className="small muted">{ago(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager offset={offset} limit={LIMIT} total={total} onChange={setOffset} />
      </Card>
      {open ? <PostDrawer post={open} onClose={() => setOpen(null)} onChanged={reload} /> : null}
    </>
  );
}
