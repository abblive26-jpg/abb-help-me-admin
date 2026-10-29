import { useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ago, date } from '../lib/format';
import { EXPERIENCE, KINDS, ROLES, label } from '../lib/labels';
import { useLoad } from '../lib/useLoad';
import { Icon } from './icons';
import { Badge, Drawer, ErrorBox, Loading, Notice, useConfirm } from './ui';

export interface PostSummary {
  id: string; kind: string; title: string; body: string; created_at?: string; reports?: number; hidden?: boolean;
  category?: string; attachments?: string[]; show_author?: boolean; author_role?: string | null; author_experience?: string | null;
}

/** A post with its comments. Admins can delete either, clear reports, and (audited) reveal who wrote it. */
export function PostDrawer({ post, onClose, onChanged }: { post: PostSummary; onClose: () => void; onChanged: () => void }) {
  const { isAdmin } = useAuth();
  const { ask, dialog } = useConfirm();
  const [author, setAuthor] = useState<Record<string, { email: string; display_name: string | null }>>({});
  const comments = useLoad(() => api.comments(post.id), [post.id]);
  const photos = useLoad(() => api.imageUrls(post.attachments ?? []), [post.id]);

  const reveal = (type: 'post' | 'comment', id: string) => ask({
    title: 'Reveal who wrote this?',
    message: 'Posts are anonymous to colleagues. Revealing the author is recorded in the audit log with your name and reason. Only do this to act on abuse or a safety concern.',
    confirm: 'Reveal', needReason: true,
    run: async (reason) => {
      const who = await api.revealAuthor(type, id, reason);
      if (who) setAuthor((a) => ({ ...a, [id]: { email: who.email, display_name: who.display_name } }));
    },
  });

  const authorLine = (show?: boolean, role?: string | null, exp?: string | null) =>
    show ? [label(ROLES, role), label(EXPERIENCE, exp)].filter((x) => x !== '—').join(' · ') || 'Role shown' : 'Anonymous';

  return (
    <Drawer title={post.title || 'Personal support post'} subtitle={<>{label(KINDS, post.kind)}{post.category ? ` · ${post.category}` : ''}{post.created_at ? ` · ${date(post.created_at, true)}` : ''}</>} onClose={onClose}>
      <div className="toolbar">
        {post.reports ? <Badge tone="critical">{post.reports} report{post.reports === 1 ? '' : 's'}</Badge> : null}
        {post.hidden ? <Badge tone="warn">Hidden from the community</Badge> : null}
        <Badge>{authorLine(post.show_author, post.author_role, post.author_experience)}</Badge>
      </div>
      <div className="quote">{post.body}</div>
      {post.attachments?.length ? (
        <div className="photos">
          {photos.data ? post.attachments.map((p) => photos.data![p] ? <a key={p} href={photos.data![p]} target="_blank" rel="noreferrer"><img src={photos.data![p]} alt="Attached to the post" /></a> : null) : <span className="small muted">Loading photos…</span>}
        </div>
      ) : null}

      <div>
        {author[post.id] ? (
          <Notice>Written by <b>{author[post.id].display_name && author[post.id].display_name !== 'there' ? `${author[post.id].display_name} · ` : ''}{author[post.id].email}</b>. This reveal was logged.</Notice>
        ) : <button className="btn sm" onClick={() => reveal('post', post.id)}><Icon name="eye" />Reveal author</button>}
      </div>

      {isAdmin ? (
        <div className="toolbar">
          {post.reports ? (
            <button className="btn" onClick={() => ask({
              title: 'Clear the reports?', message: 'The post stays up and becomes visible again if it was hidden.', confirm: 'Clear reports', needReason: true,
              run: async (r) => { await api.dismissReports(post.id, r); onChanged(); onClose(); },
            })}><Icon name="check" />Keep post, clear reports</button>
          ) : null}
          <button className="btn danger" onClick={() => ask({
            title: 'Delete this post?', message: 'The post, its answers, votes and photos are removed for everyone. This cannot be undone.', confirm: 'Delete post', danger: true, needReason: true,
            run: async (r) => { await api.deletePost(post.id, r); onChanged(); onClose(); },
          })}><Icon name="trash" />Delete post</button>
        </div>
      ) : <Notice>You have read-only access.</Notice>}

      <div>
        <h3 style={{ marginBottom: 8 }}>Answers and comments ({comments.data?.length ?? 0})</h3>
        {comments.error ? <ErrorBox message={comments.error} /> : !comments.data ? <Loading /> : comments.data.length === 0 ? <p className="muted small">None yet.</p> : (
          <div className="grid" style={{ gap: 10 }}>
            {comments.data.map((c) => (
              <div key={c.id} className="card" style={{ padding: 12 }}>
                <div className="toolbar small muted" style={{ marginBottom: 6 }}>
                  <span>{authorLine(c.show_author, c.author_role, c.author_experience)}</span><span>· {ago(c.created_at)}</span>
                  {c.accepted ? <Badge tone="good">Accepted answer</Badge> : null}
                </div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{c.body}</div>
                <div className="toolbar" style={{ marginTop: 8 }}>
                  {author[c.id] ? <span className="small">By <b>{author[c.id].email}</b> (logged)</span>
                    : <button className="btn sm ghost" onClick={() => reveal('comment', c.id)}><Icon name="eye" />Reveal author</button>}
                  {isAdmin ? <button className="btn sm danger" onClick={() => ask({
                    title: 'Delete this comment?', message: 'It is removed for everyone. This cannot be undone.', confirm: 'Delete comment', danger: true, needReason: true,
                    run: async (r) => { await api.deleteComment(c.id, r); comments.reload(); onChanged(); },
                  })}><Icon name="trash" />Delete</button> : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {dialog}
    </Drawer>
  );
}
