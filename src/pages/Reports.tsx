import { useState } from 'react';
import { Icon } from '../components/icons';
import { PostDrawer, type PostSummary } from '../components/PostDrawer';
import { Badge, Card, Empty, ErrorBox, Loading, Notice, PageHead } from '../components/ui';
import { api } from '../lib/api';
import { ago, downloadCsv } from '../lib/format';
import { KINDS, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

/** Posts colleagues reported. Three reports hide a post automatically until someone reviews it. */
export function Reports() {
  const { data, error, loading, reload } = useLoad(() => api.reports());
  const [open, setOpen] = useState<PostSummary | null>(null);

  return (
    <>
      <PageHead title="Reported posts" subtitle="Review what colleagues flagged. Keep it and clear the reports, or delete it."
        actions={<>
          <button className="btn" onClick={reload}><Icon name="refresh" />Refresh</button>
          <button className="btn" disabled={!data?.length} onClick={() => downloadCsv('reported-posts', (data ?? []) as unknown as Record<string, unknown>[])}><Icon name="download" />CSV</button>
        </>} />
      <Notice>A post reported by 3 different people is hidden from the community until you act on it. Its author still sees it.</Notice>
      <Card pad={false}>
        {error ? <div className="card-body"><ErrorBox message={error} /></div> : loading && !data ? <Loading /> : !data?.length ? <Empty>No reported posts. All clear.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Post</th><th>Type</th><th className="r">Reports</th><th>Reasons</th><th>Status</th><th>Last report</th></tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.post_id} className="clickable" tabIndex={0}
                    onClick={() => setOpen({ id: r.post_id, kind: r.kind, title: r.title, body: r.body, reports: r.reports, hidden: r.hidden })}
                    onKeyDown={(e) => { if (e.key === 'Enter') setOpen({ id: r.post_id, kind: r.kind, title: r.title, body: r.body, reports: r.reports, hidden: r.hidden }); }}>
                    <td><b>{r.title || 'Personal support post'}</b><div className="clamp muted small">{r.body}</div></td>
                    <td>{label(KINDS, r.kind)}</td>
                    <td className="r num">{r.reports}</td>
                    <td className="small">{r.reasons.map((x) => x === 'user_report' ? 'Reported by a user' : x).join(', ')}</td>
                    <td>{r.hidden ? <Badge tone="warn">Hidden</Badge> : <Badge>Visible</Badge>}</td>
                    <td className="small muted">{ago(r.last_reported)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {open ? <PostDrawer post={open} onClose={() => setOpen(null)} onChanged={reload} /> : null}
    </>
  );
}
