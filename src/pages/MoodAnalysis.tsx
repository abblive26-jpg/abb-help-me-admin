import { useMemo, useState } from 'react';
import { DonutChart, Heatmap, StackedBars, type Slice } from '../components/charts/Charts';
import { Icon } from '../components/icons';
import { Card, Empty, ErrorBox, Kpi, Loading, Notice, PageHead, Seg } from '../components/ui';
import { api, type MoodRole } from '../lib/api';
import { downloadCsv, num, pct } from '../lib/format';
import { MOODS, MOOD_LABEL, ROLES, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

const MOOD_SERIES = MOODS.map((m) => ({ key: m, label: MOOD_LABEL[m], color: `var(--mood-${m})` }));
const dayLabel = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const K = 5;

/**
 * Daily mood across the organisation, by role, and as a role-by-week heatmap. Every number is a group figure:
 * a day, role or week with fewer than 5 people is withheld by the database and shown as a gap.
 */
export function MoodAnalysis() {
  const [days, setDays] = useState(30);
  const [role, setRole] = useState('');
  const daily = useLoad(() => api.moodDaily(days, role), [days, role]);
  const roles = useLoad(() => api.moodRoles(days), [days]);
  const matrix = useLoad(() => api.moodMatrix(8), []);

  const shown = useMemo(() => (daily.data ?? []).filter((d) => !d.suppressed), [daily.data]);
  const totals = useMemo(() => {
    const t = { great: 0, okay: 0, not_great: 0, struggling: 0 };
    for (const d of shown) for (const m of MOODS) t[m] += d[m] ?? 0;
    const all = t.great + t.okay + t.not_great + t.struggling;
    const avg = all ? (t.great * 4 + t.okay * 3 + t.not_great * 2 + t.struggling) / all : null;
    return { ...t, all, avg, low: all ? Math.round(((t.not_great + t.struggling) / all) * 100) : null };
  }, [shown]);

  const slices: Slice[] = MOODS.map((m) => ({ key: m, label: MOOD_LABEL[m], value: totals[m], color: `var(--mood-${m})` })).filter((s) => s.value > 0);
  const roleList = (roles.data ?? []).filter((r) => r.checkins > 0 || r.members > 0);
  const weeks = useMemo(() => [...new Set((matrix.data ?? []).map((c) => c.week))].sort(), [matrix.data]);
  const matrixRows = useMemo(() => {
    const ids = [...new Set((matrix.data ?? []).map((c) => c.role))];
    const order = new Map(roleList.map((r, i) => [r.role, i]));
    return ids.sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99)).map((id) => ({ id, label: label(ROLES, id) }));
  }, [matrix.data, roleList]);
  const cells = useMemo(() => new Map((matrix.data ?? []).map((c) => [`${c.role}|${c.week}`, c])), [matrix.data]);

  const selectedRow: MoodRole | undefined = role ? roleList.find((r) => r.role === role) : undefined;
  const title = role ? label(ROLES, role) : 'everyone';

  return (
    <>
      <PageHead title="Daily mood & roles" subtitle="How the day-to-day mood looks across the organisation, and for each role such as interns or operations."
        actions={<Seg label="Time range" value={days} onChange={setDays} options={[{ value: 14, label: '14 days' }, { value: 30, label: '30 days' }, { value: 60, label: '60 days' }]} />} />
      <Notice>
        These are group figures from anonymous check-ins. A day, role or week with fewer than {K} people is left blank, because with so few
        people the numbers would describe individuals. Individual check-ins are private to each employee and cannot be opened here.
      </Notice>

      <Card title="Daily mood" subtitle={`Share of check-ins at each mood, per day, for ${title}`}
        actions={<>
          <select className="select" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">
            <option value="">All roles</option>
            {roleList.map((r) => <option key={r.role} value={r.role}>{label(ROLES, r.role)}</option>)}
          </select>
          <button className="btn" disabled={!daily.data?.length} onClick={() => downloadCsv(`daily-mood-${role || 'all'}`, (daily.data ?? []) as unknown as Record<string, unknown>[])}><Icon name="download" />CSV</button>
        </>}>
        {daily.error ? <ErrorBox message={daily.error} /> : !daily.data ? <Loading /> : (
          <>
            <div className="grid kpis" style={{ marginBottom: 16 }}>
              <Kpi label="Days with enough people" value={`${shown.length} of ${daily.data.length}`} />
              <Kpi label="Check-ins on those days" value={num(totals.all)} />
              <Kpi label="Average mood" value={totals.avg == null ? '—' : totals.avg.toFixed(2)} sub="1 struggling · 4 great" />
              <Kpi label="Low days" value={pct(totals.low)} sub="not great or struggling" />
            </div>
            {shown.length === 0 ? <Empty>No day in this range has {K} or more people checking in{role ? ` for ${label(ROLES, role)}` : ''}. Try a longer range or All roles.</Empty> : (
              <div className="grid two" style={{ alignItems: 'start' }}>
                <div style={{ minWidth: 0 }}>
                  <StackedBars caption={`Daily mood for ${title}`} series={MOOD_SERIES} data={daily.data as unknown as Record<string, number | string>[]}
                    xLabel={(r) => dayLabel(String(r.day))} emptyNote={`Fewer than ${K} people`}
                    footer={(r) => <span className="muted">{r.people} people</span>} />
                </div>
                <div>
                  <h3 style={{ marginBottom: 10 }}>Mood mix</h3>
                  <DonutChart slices={slices} caption={`Mood mix for ${title}`} centerLabel="check-ins" />
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      <Card title="By role" subtitle="Click a role to look at it in the daily chart. Roles with fewer than 5 people who checked in are hidden."
        actions={<button className="btn" disabled={!roleList.length} onClick={() => downloadCsv('mood-by-role', roleList as unknown as Record<string, unknown>[])}><Icon name="download" />CSV</button>} pad={false}>
        {roles.error ? <div className="card-body"><ErrorBox message={roles.error} /></div> : !roles.data ? <Loading /> : !roleList.length ? <Empty>No roles yet.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Role</th><th className="r">Members</th><th className="r">Checked in</th><th className="r">Check-ins</th><th className="r">Average (1–4)</th><th style={{ minWidth: 200 }}>Low days</th></tr></thead>
              <tbody>
                {roleList.map((r) => (
                  <tr key={r.role} className="clickable" tabIndex={0} aria-selected={role === r.role}
                    style={role === r.role ? { background: 'var(--brand-soft)' } : undefined}
                    onClick={() => setRole(role === r.role ? '' : r.role)} onKeyDown={(e) => { if (e.key === 'Enter') setRole(role === r.role ? '' : r.role); }}>
                    <td><b>{label(ROLES, r.role)}</b></td>
                    <td className="r num">{num(r.members)}</td>
                    <td className="r num">{num(r.people)}</td>
                    <td className="r num">{r.suppressed ? '—' : num(r.checkins)}</td>
                    <td className="r num">{r.avg == null ? '—' : r.avg.toFixed(2)}</td>
                    <td>
                      {r.suppressed ? <span className="small muted">Fewer than {K} people</span> : (
                        <div className="hbar" style={{ gridTemplateColumns: '1fr 44px', padding: 0 }}>
                          <div className="track"><div className="fill" style={{ width: `${Math.min(100, (r.low_share ?? 0) * 2)}%`, background: 'var(--mood-struggling)' }} /></div>
                          <span className="val">{pct(r.low_share)}</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selectedRow && !selectedRow.suppressed ? (
        <Card title={`${label(ROLES, selectedRow.role)}: mood mix`} subtitle={`${selectedRow.people} people, ${selectedRow.checkins} check-ins in the last ${days} days`}>
          <DonutChart caption={`Mood mix for ${label(ROLES, selectedRow.role)}`} centerLabel="check-ins"
            slices={MOODS.map((m) => ({ key: m, label: MOOD_LABEL[m], value: selectedRow[m] ?? 0, color: `var(--mood-${m})` })).filter((s) => s.value > 0)} />
        </Card>
      ) : null}

      <Card title="Role by week" subtitle="Share of low days (not great or struggling) in each role, week by week. Darker means more low days.">
        {matrix.error ? <ErrorBox message={matrix.error} /> : !matrix.data ? <Loading /> : !matrixRows.length ? <Empty>No check-ins yet.</Empty> : (
          <Heatmap caption="Low-day share by role and week" rows={matrixRows} cols={weeks.map((w) => ({ id: w, label: dayLabel(w) }))}
            cell={(r, w) => {
              const c = cells.get(`${r}|${w}`);
              if (!c || c.suppressed || c.low_share == null) return { value: null, text: '–', title: `${label(ROLES, r)}, week of ${dayLabel(w)}: fewer than ${K} people` };
              return { value: c.low_share, text: `${c.low_share}%`, title: `${label(ROLES, r)}, week of ${dayLabel(w)}: ${c.low_share}% low days, ${c.people} people, average ${c.avg?.toFixed(2)}` };
            }}
            legend={<><span><i className="ramp" />0% → 50%+ low days</span><span><i className="hatch" />Fewer than {K} people</span></>} />
        )}
      </Card>
      <Notice tone="warn">
        These figures describe groups, not people, and are not a clinical measure. Use them to shape support and workload conversations,
        never to assess individuals or to try to work out who is who.
      </Notice>
    </>
  );
}
