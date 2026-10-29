import { Icon } from '../components/icons';
import { Badge, Card, Empty, ErrorBox, Loading, Notice, PageHead, useConfirm } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ago, downloadCsv } from '../lib/format';
import { useLoad } from '../lib/useLoad';

/**
 * People reported in private chats. Message content is never shown: chats are private between two people.
 * Three different reporters remove a person from discovery automatically until this is reviewed.
 */
export function Safety() {
  const { isAdmin } = useAuth();
  const { ask, dialog } = useConfirm();
  const { data, error, loading, reload } = useLoad(() => api.chatReports());

  return (
    <>
      <PageHead title="Chat safety" subtitle="People reported in private conversations."
        actions={<>
          <button className="btn" onClick={reload}><Icon name="refresh" />Refresh</button>
          <button className="btn" disabled={!data?.length} onClick={() => downloadCsv('chat-reports', (data ?? []) as unknown as Record<string, unknown>[])}><Icon name="download" />CSV</button>
        </>} />
      <Notice>Private messages are not visible to staff. Act on the pattern of reports: three different reporters take someone out of "People who understand" automatically.</Notice>
      <Card pad={false}>
        {error ? <div className="card-body"><ErrorBox message={error} /></div> : loading && !data ? <Loading /> : !data?.length ? <Empty>No one has been reported.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Person</th><th className="r">Reports</th><th className="r">Reporters</th><th>Last report</th><th>Status</th>{isAdmin ? <th>Actions</th> : null}</tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.user_id}>
                    <td><b>{r.display_name && r.display_name !== 'there' ? r.display_name : '—'}</b><div className="small muted">{r.email}</div></td>
                    <td className="r num">{r.reports}</td>
                    <td className="r num">{r.reporters}</td>
                    <td className="small muted">{ago(r.last_reported)}</td>
                    <td>
                      {r.suspended ? <Badge tone="critical">Suspended</Badge> : r.reporters >= 3 ? <Badge tone="warn">Hidden from discovery</Badge> : <Badge>Active</Badge>}
                    </td>
                    {isAdmin ? (
                      <td>
                        <div className="toolbar">
                          <button className="btn sm" onClick={() => ask({
                            title: r.suspended ? 'Lift the suspension?' : 'Suspend this account?',
                            message: r.suspended ? 'They can use the app again.' : 'They are signed out and cannot use the app until you lift it.',
                            confirm: r.suspended ? 'Lift suspension' : 'Suspend', danger: !r.suspended, needReason: true,
                            run: async (why) => { await api.setSuspended(r.user_id, !r.suspended, why); reload(); },
                          })}>{r.suspended ? 'Lift suspension' : 'Suspend'}</button>
                          <button className="btn sm" onClick={() => ask({
                            title: 'Clear these reports?', message: 'Use this when the reports were reviewed and no action is needed.', confirm: 'Clear reports', needReason: true,
                            run: async (why) => { await api.dismissChatReports(r.user_id, why); reload(); },
                          })}>Clear</button>
                          <button className="btn sm danger" onClick={() => ask({
                            title: 'Delete this account?', message: `${r.email} and everything they created are permanently deleted.`, confirm: 'Delete account', danger: true, needReason: true,
                            run: async (why) => { await api.deleteUser(r.user_id, why); reload(); },
                          })}>Delete</button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {dialog}
    </>
  );
}
