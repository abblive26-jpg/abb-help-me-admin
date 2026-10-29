import { useEffect, useState, type ReactNode } from 'react';
import { Icon, type IconName } from './icons';

export function Card({ title, subtitle, actions, children, pad = true }: {
  title?: string; subtitle?: string; actions?: ReactNode; children: ReactNode; pad?: boolean;
}) {
  return (
    <section className="card">
      {title ? (
        <div className="card-head">
          <div><h2>{title}</h2>{subtitle ? <p>{subtitle}</p> : null}</div>
          {actions ? <div className="toolbar">{actions}</div> : null}
        </div>
      ) : null}
      {pad ? <div className="card-body">{children}</div> : children}
    </section>
  );
}

export function Kpi({ label, value, sub, alert }: { label: string; value: ReactNode; sub?: ReactNode; alert?: boolean }) {
  return (
    <div className={`card kpi${alert ? ' alert' : ''}`}>
      <span className="k-label">{label}</span>
      <span className="k-value">{value}</span>
      {sub ? <span className="k-sub">{sub}</span> : null}
    </div>
  );
}

const STATUS_ICON: Record<string, IconName> = { good: 'check', warn: 'alert', critical: 'ban' };
export function Badge({ children, tone }: { children: ReactNode; tone?: 'good' | 'warn' | 'critical' | 'brand' }) {
  return (
    <span className={`badge${tone ? ` ${tone}` : ''}`}>
      {tone && STATUS_ICON[tone] ? <Icon name={STATUS_ICON[tone]} /> : null}
      {children}
    </span>
  );
}

export function Notice({ children, tone }: { children: ReactNode; tone?: 'warn' }) {
  return <div className={`notice${tone ? ` ${tone}` : ''}`}><Icon name={tone ? 'alert' : 'info'} /><div>{children}</div></div>;
}

export const ErrorBox = ({ message }: { message: string }) => <div className="error" role="alert">{message}</div>;
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
export const Loading = () => <div className="empty" aria-busy="true">Loading…</div>;

export function PageHead({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{subtitle ? <p>{subtitle}</p> : null}</div>
      {actions ? <div className="toolbar">{actions}</div> : null}
    </div>
  );
}

export function Seg<T extends string | number>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Drawer({ title, subtitle, onClose, children }: { title: string; subtitle?: ReactNode; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="drawer-head">
          <div><h2>{title}</h2>{subtitle ? <div className="small muted" style={{ marginTop: 2 }}>{subtitle}</div> : null}</div>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

/**
 * Confirmation for anything that changes data. A short reason is required for destructive actions:
 * it is stored in the audit log next to who did it and when.
 */
export function useConfirm() {
  const [state, setState] = useState<null | {
    title: string; message: string; confirm: string; danger?: boolean; needReason?: boolean;
    run: (reason: string) => Promise<void>;
  }>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = (s: NonNullable<typeof state>) => { setReason(''); setError(null); setState(s); };
  const close = () => { if (!busy) setState(null); };
  const go = async () => {
    if (!state) return;
    if (state.needReason && !reason.trim()) { setError('Please give a short reason. It is saved in the audit log.'); return; }
    setBusy(true); setError(null);
    try { await state.run(reason.trim()); setState(null); } catch (e) { setError(e instanceof Error ? e.message : 'That did not work.'); }
    setBusy(false);
  };

  const dialog = state ? (
    <div className="dialog-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t">
        <h2 id="dlg-t">{state.title}</h2>
        <p>{state.message}</p>
        {state.needReason ? (
          <div className="field">
            <label htmlFor="dlg-r">Reason (saved in the audit log)</label>
            <textarea id="dlg-r" className="input" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          </div>
        ) : null}
        {error ? <ErrorBox message={error} /> : null}
        <div className="toolbar" style={{ justifyContent: 'flex-end' }}>
          <button className="btn" onClick={close} disabled={busy}>Cancel</button>
          <button className={`btn ${state.danger ? 'danger' : 'primary'}`} onClick={go} disabled={busy}>{busy ? 'Working…' : state.confirm}</button>
        </div>
      </div>
    </div>
  ) : null;
  return { ask, dialog };
}

export function Pager({ offset, limit, total, onChange }: { offset: number; limit: number; total: number; onChange: (o: number) => void }) {
  if (total <= limit && offset === 0) return null;
  return (
    <div className="pager">
      <span className="num">{total ? `${offset + 1}–${Math.min(offset + limit, total)} of ${total}` : 'No results'}</span>
      <div className="toolbar">
        <button className="btn sm" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>Previous</button>
        <button className="btn sm" disabled={offset + limit >= total} onClick={() => onChange(offset + limit)}>Next</button>
      </div>
    </div>
  );
}
