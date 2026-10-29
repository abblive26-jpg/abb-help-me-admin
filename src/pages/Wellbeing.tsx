import { useState } from 'react';
import { BarList, DonutChart, StackedBars } from '../components/charts/Charts';
import { Card, Empty, ErrorBox, Kpi, Loading, Notice, PageHead, Seg } from '../components/ui';
import { api, type GroupStat } from '../lib/api';
import { num, pct } from '../lib/format';
import { EXPERIENCE, EXPERIENCE_ORDER, MOODS, MOOD_LABEL, ROLES, TAGS, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

const MOOD_SERIES = MOODS.map((m) => ({ key: m, label: MOOD_LABEL[m], color: `var(--mood-${m})` }));
const weekLabel = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/**
 * Organisation-wide wellbeing. Everything here is an aggregate; groups with fewer than 5 people are
 * withheld by the database, and nobody's individual check-ins can be opened.
 */
export function Wellbeing() {
  const [days, setDays] = useState(90);
  const { data: w, error, loading } = useLoad(() => api.wellbeing(days), [days]);

  const totals = w?.moods ? MOODS.reduce((n, m) => n + (w.moods?.[m] ?? 0), 0) : 0;
  const low = w?.moods && totals ? Math.round((((w.moods.not_great ?? 0) + (w.moods.struggling ?? 0)) / totals) * 100) : null;
  const change = w?.low_share_7d != null && w?.low_share_prev_7d != null ? w.low_share_7d - w.low_share_prev_7d : null;

  const groupRows = (rows: GroupStat[] | undefined, map: Record<string, string>) =>
    (rows ?? []).map((r) => ({ label: label(map, r.group), value: r.low_share, note: `${r.people} people · average ${r.avg.toFixed(1)} of 4` }));

  return (
    <>
      <PageHead title="Wellbeing" subtitle="Anonymous, organisation-wide picture from mood check-ins."
        actions={<Seg label="Time range" value={days} onChange={setDays} options={[{ value: 30, label: '30 days' }, { value: 90, label: '90 days' }, { value: 365, label: '12 months' }]} />} />
      <Notice>
        Only totals are shown. A group appears only when at least {w?.min_group ?? 5} different people are in it, so no one can be singled out.
        Individual check-ins are private to each employee and cannot be viewed here.
      </Notice>
      {error ? <ErrorBox message={error} /> : loading && !w ? <Loading /> : !w ? null : w.suppressed ? (
        <Card><Empty>Fewer than {w.min_group} people checked in during this period ({num(w.people)} so far), so nothing can be shown yet.</Empty></Card>
      ) : (
        <>
          <div className="grid kpis">
            <Kpi label="People who checked in" value={num(w.people)} sub={w.members ? `${Math.round((w.people / w.members) * 100)}% of members` : undefined} />
            <Kpi label="Check-ins" value={num(w.checkins)} sub={w.people ? `${(w.checkins / w.people).toFixed(1)} per person` : undefined} />
            <Kpi label="Low days (not great or struggling)" value={pct(low)} sub="share of all check-ins in the period" />
            <Kpi alert={change != null && change >= 10} label="Low days this week" value={pct(w.low_share_7d)}
              sub={change == null ? 'not enough people to compare' : `${change > 0 ? '+' : ''}${change} points vs the week before`} />
          </div>

          <Card title="Mood mix" subtitle="All check-ins in the period">
            <DonutChart caption="Mood mix" centerLabel="check-ins"
              slices={MOODS.map((m) => ({ key: m, label: MOOD_LABEL[m], value: w.moods?.[m] ?? 0, color: `var(--mood-${m})` })).filter((s) => s.value > 0)} />
          </Card>

          <Card title="Mood by week" subtitle="Share of check-ins at each mood. Weeks with fewer than 5 people are left out.">
            {w.weekly?.length ? (
              <StackedBars caption="Weekly mood distribution" series={MOOD_SERIES} data={w.weekly as unknown as Record<string, number | string>[]}
                xLabel={(r) => weekLabel(String(r.week))} footer={(r) => <span className="muted">{r.people} people</span>} />
            ) : <Empty>No week has 5 or more people yet.</Empty>}
          </Card>

          <div className="grid two">
            <Card title="What people tag" subtitle="How often each factor is tagged, and the share of those check-ins that were low days">
              {w.factors?.length ? (
                <BarList caption="Factors tagged in check-ins" color="var(--series-1)" format={(v) => num(v)}
                  rows={w.factors.map((f) => ({ label: label(TAGS, f.tag), value: f.n, note: `${f.low_share}% low days` }))} />
              ) : <Empty>No factor has been tagged by 5 or more people yet.</Empty>}
            </Card>
            <Card title="Time spent on wellbeing tools" subtitle="Minutes in meditation, breathing and sleep sessions; micro-breaks count each reset">
              {w.sessions && Object.keys(w.sessions).length ? (
                <BarList caption="Wellbeing tool minutes" color="var(--series-3)" format={(v) => num(v)}
                  rows={Object.entries(w.sessions).map(([k, v]) => ({ label: k === 'microbreak' ? 'Micro-breaks' : k[0].toUpperCase() + k.slice(1), value: v }))} />
              ) : <Empty>No sessions yet.</Empty>}
            </Card>
          </div>

          <div className="grid two">
            <Card title="Low days by role" subtitle="Share of check-ins that were not great or struggling. Roles with fewer than 5 people are hidden.">
              {w.by_role?.length ? <BarList caption="Low-day share by role" color="var(--mood-struggling)" max={100} format={(v) => `${v}%`}
                rows={groupRows([...w.by_role].sort((a, b) => b.low_share - a.low_share), ROLES)} /> : <Empty>No role has 5 or more people yet.</Empty>}
            </Card>
            <Card title="Low days by experience" subtitle="Same measure by time at ABB. Bands with fewer than 5 people are hidden.">
              {w.by_experience?.length ? <BarList caption="Low-day share by experience" color="var(--mood-struggling)" max={100} format={(v) => `${v}%`}
                rows={groupRows([...w.by_experience].sort((a, b) => EXPERIENCE_ORDER.indexOf(a.group) - EXPERIENCE_ORDER.indexOf(b.group)), EXPERIENCE)} />
                : <Empty>No experience band has 5 or more people yet.</Empty>}
            </Card>
          </div>
          <Notice tone="warn">
            These figures describe groups, not people, and are not a clinical measure. Use them to shape support (resources, workload,
            team conversations), never to assess individuals.
          </Notice>
        </>
      )}
    </>
  );
}
