import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DonutChart, LineChart, SERIES_COLORS, foldSlices } from '../components/charts/Charts';
import { Card, ErrorBox, Kpi, Loading, PageHead, Seg } from '../components/ui';
import { api } from '../lib/api';
import { num } from '../lib/format';
import { KINDS, ROLES, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';

const shortDay = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function Overview() {
  const [days, setDays] = useState(30);
  const o = useLoad(() => api.overview());
  const a = useLoad(() => api.activity(days), [days]);
  const b = useLoad(() => api.breakdowns(days), [days]);
  const v = o.data;

  return (
    <>
      <PageHead title="Overview" subtitle="How the app is being used, and what needs attention." />
      {o.error ? <ErrorBox message={o.error} /> : null}
      {!v ? <Loading /> : (
        <>
          <div className="grid kpis">
            <Kpi label="Members" value={num(v.users)} sub={`+${num(v.users_7d)} this week`} />
            <Kpi label="Active this week" value={num(v.active_7d)} sub={v.users ? `${Math.round((v.active_7d / v.users) * 100)}% of members` : undefined} />
            <Kpi label="Posts this week" value={num(v.posts_7d)} sub={`${num(v.posts)} in total`} />
            <Kpi label="Answers and comments" value={num(v.comments_7d)} sub="this week" />
            <Kpi label="Mood check-ins" value={num(v.checkins_7d)} sub="this week" />
            <Kpi label="Private messages" value={num(v.messages_7d)} sub={`${num(v.conversations_active)} open conversations`} />
            <Kpi label="Meditation minutes" value={num(Math.round(v.sessions_7d))} sub="this week" />
            <Kpi label="Feedback this month" value={num(v.feedback_month)} sub={`${num(v.shoutouts_30d)} shout-outs in 30 days`} />
          </div>
          <div className="grid kpis">
            <Kpi alert={v.reported_posts > 0} label="Reported posts" value={num(v.reported_posts)}
              sub={<>{num(v.hidden_posts)} hidden automatically · <Link to="/reports">Review</Link></>} />
            <Kpi alert={v.reported_people > 0} label="People reported in chats" value={num(v.reported_people)} sub={<Link to="/safety">Review</Link>} />
            <Kpi label="Suspended accounts" value={num(v.suspended)} sub={<Link to="/users">Manage users</Link>} />
          </div>
        </>
      )}

      <Card title="Activity" subtitle="New posts, answers and comments, and mood check-ins per day"
        actions={<Seg label="Time range" value={days} onChange={setDays} options={[{ value: 14, label: '14 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }]} />}>
        {a.error ? <ErrorBox message={a.error} /> : !a.data ? <Loading /> : (
          <LineChart caption={`Daily activity over the last ${days} days`} data={a.data as unknown as Record<string, number | string>[]}
            xLabel={(r) => shortDay(String(r.day))}
            series={[
              { key: 'posts', label: 'Posts', color: 'var(--series-1)' },
              { key: 'comments', label: 'Comments', color: 'var(--series-2)' },
              { key: 'checkins', label: 'Check-ins', color: 'var(--series-3)' },
              { key: 'signups', label: 'Sign-ups', color: 'var(--series-4)' },
            ]} />
        )}
      </Card>
      <div className="grid two">
        <Card title="Posts by type" subtitle={`New posts in the last ${days} days`}>
          {b.error ? <ErrorBox message={b.error} /> : !b.data ? <Loading /> : (
            <DonutChart caption="Posts by type" centerLabel="posts"
              slices={foldSlices(Object.entries(b.data.posts_by_kind).map(([k, v]) => ({ key: k, label: label(KINDS, k), value: v })), SERIES_COLORS)} />
          )}
        </Card>
        <Card title="Members by role" subtitle="Everyone with an account">
          {b.error ? <ErrorBox message={b.error} /> : !b.data ? <Loading /> : (
            <DonutChart caption="Members by role" centerLabel="members"
              slices={foldSlices(Object.entries(b.data.members_by_role).map(([k, v]) => ({ key: k, label: label(ROLES, k), value: v })), SERIES_COLORS)} />
          )}
        </Card>
      </div>
    </>
  );
}
