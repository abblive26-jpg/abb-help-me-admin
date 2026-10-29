import { useState } from 'react';
import { DonutChart, SERIES_COLORS, foldSlices } from '../components/charts/Charts';
import { Icon } from '../components/icons';
import { Card, Empty, ErrorBox, Loading, Notice, PageHead } from '../components/ui';
import { api } from '../lib/api';
import { downloadCsv, monthKey, monthTitle } from '../lib/format';
import { FEEDBACK, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

/** Anonymous feedback to ABB. The rows hold no account and only the month, so they cannot be traced to anyone. */
export function Feedback() {
  const now = new Date();
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [cat, setCat] = useState('');
  const { data, error, loading } = useLoad(() => api.feedback(monthKey(month)), [month.getTime()]);
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const isCurrent = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();

  const counts = Object.keys(FEEDBACK).map((k) => ({ label: FEEDBACK[k], value: (data ?? []).filter((f) => f.category === k).length })).filter((r) => r.value);
  const list = (data ?? []).filter((f) => !cat || f.category === cat);

  return (
    <>
      <PageHead title="Employee feedback" subtitle="Anonymous feedback sent from the app, by month."
        actions={<>
          <button className="btn" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          <b style={{ minWidth: 130, textAlign: 'center' }} aria-live="polite">{monthTitle(month)}</b>
          <button className="btn" onClick={() => shift(1)} disabled={isCurrent} aria-label="Next month">›</button>
          <button className="btn" disabled={!data?.length} onClick={() => downloadCsv(`feedback-${monthKey(month).slice(0, 7)}`, (data ?? []) as unknown as Record<string, unknown>[])}><Icon name="download" />CSV</button>
        </>} />
      <Notice>Feedback is stored without any account, name or exact date. In the app, colleagues only see categories with 3 or more submissions.</Notice>
      {error ? <ErrorBox message={error} /> : loading && !data ? <Loading /> : (
        <div className="grid two">
          <Card title="By category" subtitle={`${data?.length ?? 0} submissions in ${monthTitle(month)}`}>
            {counts.length ? <DonutChart caption="Feedback by category" centerLabel="submissions" slices={foldSlices(counts.map((c) => ({ key: c.label, label: c.label, value: c.value })), SERIES_COLORS)} /> : <Empty>No feedback this month.</Empty>}
          </Card>
          <Card title="Submissions" actions={
            <select className="select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
              <option value="">All categories</option>{Object.entries(FEEDBACK).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>}>
            {list.length ? (
              <div className="grid" style={{ gap: 10, maxHeight: 520, overflowY: 'auto' }}>
                {list.map((f) => (
                  <div key={f.id} className="card" style={{ padding: 12 }}>
                    <div className="small muted" style={{ marginBottom: 4 }}>{label(FEEDBACK, f.category)}</div>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{f.body}</div>
                  </div>
                ))}
              </div>
            ) : <Empty>Nothing to show.</Empty>}
          </Card>
        </div>
      )}
    </>
  );
}
