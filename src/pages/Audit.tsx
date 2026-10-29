import { Icon } from '../components/icons';
import { Card, Empty, ErrorBox, Loading, PageHead } from '../components/ui';
import { api } from '../lib/api';
import { date, downloadCsv } from '../lib/format';
import { ACTIONS, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

/** Every change and every author reveal, with who did it, when and why. Entries cannot be edited or removed from here. */
export function Audit() {
  const { data, error, loading, reload } = useLoad(() => api.audit(500));
  return (
    <>
      <PageHead title="Audit log" subtitle="Every change made in this console, and every time an author was revealed."
        actions={<>
          <button className="btn" onClick={reload}><Icon name="refresh" />Refresh</button>
          <button className="btn" disabled={!data?.length} onClick={() => downloadCsv('audit-log', (data ?? []) as unknown as Record<string, unknown>[])}><Icon name="download" />CSV</button>
        </>} />
      <Card pad={false}>
        {error ? <div className="card-body"><ErrorBox message={error} /></div> : loading && !data ? <Loading /> : !data?.length ? <Empty>Nothing recorded yet.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Reason and details</th></tr></thead>
              <tbody>
                {data.map((a) => {
                  const { reason, ...rest } = a.detail as { reason?: string } & Record<string, unknown>;
                  const extra = Object.entries(rest).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k}: ${String(v)}`).join(' · ');
                  return (
                    <tr key={a.id}>
                      <td className="small num" style={{ whiteSpace: 'nowrap' }}>{date(a.created_at, true)}</td>
                      <td className="small">{a.actor_email ?? '—'}</td>
                      <td>{label(ACTIONS, a.action)}</td>
                      <td className="small muted">{a.target_type} {a.target_id ? <code>{a.target_id.slice(0, 13)}</code> : null}</td>
                      <td className="small">{reason ? <div>{reason}</div> : null}{extra ? <div className="muted">{extra}</div> : null}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
