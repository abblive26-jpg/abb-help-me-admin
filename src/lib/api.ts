import { IMAGE_BUCKET, supabase } from './supabase';

/** Typed wrappers around the admin_* database functions (see supabase/setup.sql, "ADMIN CONSOLE"). */

export type StaffRole = 'admin' | 'viewer';

export interface Overview {
  users: number; users_7d: number; suspended: number; active_7d: number;
  posts: number; posts_7d: number; comments_7d: number; checkins_7d: number; messages_7d: number;
  conversations_active: number; reported_posts: number; hidden_posts: number; reported_people: number;
  feedback_month: number; shoutouts_30d: number; sessions_7d: number;
}
export interface ActivityDay { day: string; signups: number; posts: number; comments: number; checkins: number; messages: number }

export type Mood = 'great' | 'okay' | 'not_great' | 'struggling';
export interface GroupStat { group: string; people: number; avg: number; low_share: number }
export interface Wellbeing {
  min_group: number; people: number; members: number; checkins: number; suppressed: boolean;
  moods?: Partial<Record<Mood, number>>;
  weekly?: ({ week: string; people: number } & Record<Mood, number>)[];
  factors?: { tag: string; n: number; low_share: number }[];
  by_role?: GroupStat[];
  by_experience?: GroupStat[];
  low_share_7d?: number | null;
  low_share_prev_7d?: number | null;
  sessions?: Record<string, number>;
}

export interface MoodDay {
  day: string; people: number; checkins: number; great: number | null; okay: number | null; not_great: number | null; struggling: number | null;
  avg: number | null; low_share: number | null; suppressed: boolean;
}
export interface MoodRole {
  role: string; people: number; members: number; checkins: number; great: number | null; okay: number | null; not_great: number | null;
  struggling: number | null; avg: number | null; low_share: number | null; suppressed: boolean;
}
export interface MatrixCell { role: string; week: string; people: number; avg: number | null; low_share: number | null; suppressed: boolean }
export interface Breakdowns {
  posts_by_kind: Record<string, number>; members_by_role: Record<string, number>; members_by_experience: Record<string, number>;
  feedback_by_category: Record<string, number>; reports_by_status: { hidden: number; open: number };
}

export interface UserRow {
  id: string; email: string; display_name: string | null; username: string | null; role: string | null; experience: string | null;
  created_at: string; last_sign_in_at: string | null; suspended: boolean; staff_role: StaffRole | null;
  posts: number; comments: number; reports_against: number; chat_reports_against: number; total: number;
}
export interface PostRow {
  id: string; kind: string; category: string; title: string; body: string; created_at: string; community_id: string | null;
  attachments: string[]; show_author: boolean; author_role: string | null; author_experience: string | null;
  comments: number; score: number; reports: number; hidden: boolean; total: number;
}
export interface CommentRow { id: string; body: string; created_at: string; show_author: boolean; author_role: string | null; author_experience: string | null; accepted: boolean }
export interface ReportRow { post_id: string; kind: string; title: string; body: string; reports: number; reasons: string[]; last_reported: string; hidden: boolean }
export interface ChatReportRow {
  user_id: string; email: string; display_name: string | null; reports: number; reporters: number; reasons: string[];
  last_reported: string; suspended: boolean; discoverable: boolean;
}
export interface FeedbackRow { id: string; category: string; body: string; month: string }
export interface Resource {
  id: string; grp: string; title: string; subtitle: string; body: string; url: string | null; phone: string | null; email: string | null;
  verified: boolean; source: 'ABB' | 'External'; reviewed_at: string | null; sort: number;
}
export interface CommunityRow {
  id: string; name: string; description: string; icon: string; accent: string; sort: number; members: number; posts_7d: number;
  leaders: { user_id: string; email: string }[];
}
export interface AuditRow { id: number; actor_email: string | null; action: string; target_type: string | null; target_id: string | null; detail: Record<string, unknown>; created_at: string }

function client() {
  if (!supabase) throw new Error('The dashboard is not connected to Supabase. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  return supabase;
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await client().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const api = {
  myRole: () => rpc<StaffRole | null>('my_staff_role'),
  overview: () => rpc<Overview>('admin_overview'),
  activity: (days: number) => rpc<ActivityDay[]>('admin_activity', { p_days: days }),
  wellbeing: (days: number) => rpc<Wellbeing>('admin_wellbeing', { p_days: days }),
  moodDaily: async (days: number, role: string) =>
    (await rpc<MoodDay[]>('admin_mood_daily', { p_days: days, p_role: role })).map((d) => ({ ...d, avg: d.avg == null ? null : Number(d.avg) })),
  moodRoles: async (days: number) =>
    (await rpc<MoodRole[]>('admin_mood_roles', { p_days: days })).map((d) => ({ ...d, avg: d.avg == null ? null : Number(d.avg) })),
  moodMatrix: async (weeks: number) =>
    (await rpc<MatrixCell[]>('admin_mood_matrix', { p_weeks: weeks })).map((d) => ({ ...d, avg: d.avg == null ? null : Number(d.avg) })),
  breakdowns: (days: number) => rpc<Breakdowns>('admin_breakdowns', { p_days: days }),
  users: (search: string, limit: number, offset: number) =>
    rpc<UserRow[]>('admin_users', { p_search: search, p_limit: limit, p_offset: offset }),
  posts: (search: string, kind: string, reportedOnly: boolean, limit: number, offset: number) =>
    rpc<PostRow[]>('admin_posts', { p_search: search, p_kind: kind, p_reported_only: reportedOnly, p_limit: limit, p_offset: offset }),
  comments: (postId: string) => rpc<CommentRow[]>('admin_post_comments', { p_post: postId }),
  reports: () => rpc<ReportRow[]>('admin_reports'),
  revealAuthor: async (type: 'post' | 'comment', id: string, reason: string) =>
    (await rpc<{ user_id: string; email: string; display_name: string | null }[]>('admin_reveal_author', { p_type: type, p_id: id, p_reason: reason }))[0] ?? null,
  chatReports: () => rpc<ChatReportRow[]>('admin_chat_reports'),
  feedback: (month: string) => rpc<FeedbackRow[]>('admin_feedback', { p_month: month }),
  resources: () => rpc<Resource[]>('admin_list_resources'),
  communities: () => rpc<CommunityRow[]>('admin_communities'),
  audit: (limit = 300) => rpc<AuditRow[]>('admin_audit_log', { p_limit: limit }),

  // admin only (the database refuses these for viewers)
  deletePost: async (id: string, reason: string) => {
    const files = await rpc<string[]>('admin_delete_post', { p_id: id, p_reason: reason });
    if (files?.length) await client().storage.from(IMAGE_BUCKET).remove(files); // photos are separate files
  },
  deleteComment: (id: string, reason: string) => rpc<void>('admin_delete_comment', { p_id: id, p_reason: reason }),
  dismissReports: (postId: string, reason: string) => rpc<void>('admin_dismiss_reports', { p_post: postId, p_reason: reason }),
  dismissChatReports: (userId: string, reason: string) => rpc<void>('admin_dismiss_chat_reports', { p_user: userId, p_reason: reason }),
  setSuspended: (userId: string, suspended: boolean, reason: string) =>
    rpc<void>('admin_set_suspended', { p_user: userId, p_suspended: suspended, p_reason: reason }),
  updateUser: (userId: string, displayName: string, role: string, experience: string) =>
    rpc<void>('admin_update_user', { p_user: userId, p_display_name: displayName, p_role: role, p_experience: experience }),
  resetPassword: (userId: string, password: string, reason: string) =>
    rpc<void>('admin_reset_password', { p_user: userId, p_password: password, p_reason: reason }),
  deleteUser: async (userId: string, reason: string) => {
    // Remove the person's photos first; the account can no longer be matched to them afterwards.
    try {
      const { data } = await client().storage.from(IMAGE_BUCKET).list(userId, { limit: 1000 });
      if (data?.length) await client().storage.from(IMAGE_BUCKET).remove(data.map((f) => `${userId}/${f.name}`));
    } catch { /* the account is still deleted */ }
    await rpc<void>('admin_delete_user', { p_user: userId, p_reason: reason });
  },
  saveResource: (r: Resource) => rpc<void>('admin_save_resource', {
    p_id: r.id, p_grp: r.grp, p_title: r.title, p_subtitle: r.subtitle, p_body: r.body, p_url: r.url ?? '', p_phone: r.phone ?? '',
    p_email: r.email ?? '', p_verified: r.verified, p_source: r.source, p_reviewed_at: r.reviewed_at || null, p_sort: r.sort,
  }),
  deleteResource: (id: string) => rpc<void>('admin_delete_resource', { p_id: id }),
  setLeader: (communityId: string, email: string, on: boolean) => rpc<void>('admin_set_leader', { p_community: communityId, p_email: email, p_on: on }),
  imageUrls: async (paths: string[]) => {
    if (!paths.length) return {} as Record<string, string>;
    const { data, error } = await client().storage.from(IMAGE_BUCKET).createSignedUrls(paths, 600);
    if (error) throw new Error(error.message);
    return Object.fromEntries((data ?? []).filter((d) => d.path && d.signedUrl).map((d) => [d.path!, d.signedUrl]));
  },
};
