import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Small SVG charts. Rules followed: one y-axis, thin marks (2px lines, rounded bar ends), recessive grid,
 * a legend whenever there are 2+ series plus direct end labels, a hover tooltip on every chart, and a
 * table view under each chart so nothing depends on colour alone.
 */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(640);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.floor(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Round axis: a 1/2/5 step and a maximum that is a whole number of steps (e.g. 0, 10, 20 … 50). */
function niceScale(v: number) {
  const raw = Math.max(1, v) / 4;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / p;
  const step = Math.max(1, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p);
  const max = Math.ceil(Math.max(1, v) / step) * step;
  return { max, ticks: Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step) };
}

export interface Series { key: string; label: string; color: string }

export function Legend({ series }: { series: Series[] }) {
  return (
    <div className="legend" aria-hidden>
      {series.map((s) => <span key={s.key}><i className="swatch" style={{ background: s.color }} />{s.label}</span>)}
    </div>
  );
}

function TableView({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="table-view">
      <summary>View as table</summary>
      <div className="table-wrap" style={{ marginTop: 8 }}>
        <table className="table">
          <caption className="small muted" style={{ textAlign: 'left', padding: '0 0 6px' }}>{caption}</caption>
          <thead><tr>{head.map((h, i) => <th key={h} className={i ? 'r' : undefined}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? 'r num' : undefined}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ line chart (crosshair) */
export function LineChart({ data, series, height = 240, caption, xLabel }: {
  data: Record<string, number | string>[]; series: Series[]; height?: number; caption: string; xLabel: (row: Record<string, number | string>) => string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 36, r: series.length <= 4 ? 84 : 12, t: 10, b: 24 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const { max, ticks } = niceScale(Math.max(...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)), 0));
  const x = (i: number) => pad.l + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(iw / 70))));

  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left) / r.width) * (data.length - 1));
    setHover(Math.min(data.length - 1, Math.max(0, i)));
  };

  // End labels, nudged apart so they never overlap.
  const ends = series.map((s) => ({ s, y: y(Number(data[data.length - 1]?.[s.key]) || 0) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;

  return (
    <div className="chart" ref={ref}>
      {series.length > 1 ? <div style={{ marginBottom: 8 }}><Legend series={series} /></div> : null}
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={caption}>
        {ticks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? 'baseline' : 'gridline'} x1={pad.l} x2={pad.l + iw} y1={y(t)} y2={y(t)} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end">{Math.round(t)}</text>
          </g>
        ))}
        {data.map((d, i) => (i % every === 0 || i === data.length - 1) ? (
          <text key={i} x={x(i)} y={height - 6} textAnchor="middle">{xLabel(d)}</text>
        ) : null)}
        {series.map((s) => (
          <polyline key={s.key} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
            points={data.map((d, i) => `${x(i)},${y(Number(d[s.key]) || 0)}`).join(' ')} />
        ))}
        {series.length <= 4 ? ends.map(({ s, y: ly }) => (
          <text key={s.key} x={pad.l + iw + 8} y={ly + 4} style={{ fill: 'var(--text-2)' }}>{s.label}</text>
        )) : null}
        {hover != null ? (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="var(--axis)" strokeDasharray="3 3" />
            {series.map((s) => (
              <circle key={s.key} cx={x(hover)} cy={y(Number(data[hover][s.key]) || 0)} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
            ))}
          </g>
        ) : null}
        <rect x={pad.l} y={pad.t} width={iw} height={ih} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
      </svg>
      {hover != null ? (
        <div className="tooltip" style={{ left: x(hover), top: pad.t + (series.length > 1 ? 30 : 0) }}>
          <b>{xLabel(data[hover])}</b>
          {series.map((s) => (
            <div className="row" key={s.key}><i className="swatch" style={{ background: s.color }} /><span>{s.label}</span><span>{data[hover][s.key]}</span></div>
          ))}
        </div>
      ) : null}
      <TableView caption={caption} head={['Date', ...series.map((s) => s.label)]}
        rows={data.map((d) => [xLabel(d), ...series.map((s) => Number(d[s.key]) || 0)])} />
    </div>
  );
}

/* ------------------------------------------------------------------ 100% stacked bars */
export function StackedBars({ data, series, height = 220, caption, xLabel, footer, emptyNote }: {
  data: Record<string, number | string>[]; series: Series[]; height?: number; caption: string;
  xLabel: (row: Record<string, number | string>) => string; footer?: (row: Record<string, number | string>) => ReactNode;
  /** Shown for a bar with no data, e.g. a day withheld because too few people took part. */
  emptyNote?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 36, r: 8, t: 8, b: 24 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const slot = iw / Math.max(1, data.length);
  const bw = Math.min(42, slot * 0.62);
  const totals = data.map((d) => series.reduce((n, s) => n + (Number(d[s.key]) || 0), 0));
  const labelEvery = Math.max(1, Math.ceil(52 / slot)); // keep about 52px between date labels

  return (
    <div className="chart" ref={ref}>
      <div style={{ marginBottom: 8 }}><Legend series={series} /></div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={caption}>
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line className={t === 0 ? 'baseline' : 'gridline'} x1={pad.l} x2={pad.l + iw} y1={pad.t + ih - (t / 100) * ih} y2={pad.t + ih - (t / 100) * ih} />
            <text x={pad.l - 8} y={pad.t + ih - (t / 100) * ih + 4} textAnchor="end">{t}%</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.l + slot * i + slot / 2;
          let acc = 0;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.l + slot * i} y={pad.t} width={slot} height={ih} fill="transparent" />
              {!totals[i] ? <rect x={cx - bw / 2} y={pad.t + ih - 5} width={bw} height={5} rx={2} fill="var(--border-strong)" /> : null}
              {series.map((s, si) => {
                const v = Number(d[s.key]) || 0;
                if (!totals[i] || !v) return null;
                const h = (v / totals[i]) * ih;
                const y0 = pad.t + ih - acc - h;
                acc += h;
                const top = si === series.length - 1 || series.slice(si + 1).every((n) => !(Number(d[n.key]) || 0));
                return <rect key={s.key} x={cx - bw / 2} y={y0 + (top ? 0 : 1)} width={bw} height={Math.max(0, h - (top ? 0 : 2))}
                  rx={top ? 4 : 0} fill={s.color} opacity={hover == null || hover === i ? 1 : 0.55} />;
              })}
              {i % labelEvery === 0 ? <text x={cx} y={height - 6} textAnchor="middle">{xLabel(d)}</text> : null}
            </g>
          );
        })}
      </svg>
      {hover != null ? (
        <div className="tooltip" style={{ left: pad.l + slot * hover + slot / 2, top: 36 }}>
          <b>{xLabel(data[hover])}</b>
          {!totals[hover] && emptyNote ? <div className="row"><span>{emptyNote}</span></div> : null}
          {totals[hover] ? series.map((s) => {
            const v = Number(data[hover][s.key]) || 0;
            return <div className="row" key={s.key}><i className="swatch" style={{ background: s.color }} /><span>{s.label}</span>
              <span>{totals[hover] ? Math.round((v / totals[hover]) * 100) : 0}% ({v})</span></div>;
          }) : null}
          {footer ? <div className="row" style={{ marginTop: 4 }}>{footer(data[hover])}</div> : null}
        </div>
      ) : null}
      <TableView caption={caption} head={['Week', ...series.map((s) => s.label), 'Check-ins']}
        rows={data.map((d, i) => [xLabel(d), ...series.map((s) => Number(d[s.key]) || 0), totals[i]])} />
    </div>
  );
}

/* ------------------------------------------------------------------ labelled bars (one series) */
export function BarList({ rows, color, format = (v) => String(v), max, caption }: {
  rows: { label: string; value: number; note?: string }[]; color: string; format?: (v: number) => string; max?: number; caption: string;
}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div role="list" aria-label={caption}>
      {rows.map((r) => (
        <div className="hbar" role="listitem" key={r.label} title={r.note ? `${r.label}: ${format(r.value)} · ${r.note}` : `${r.label}: ${format(r.value)}`}>
          <span>{r.label}{r.note ? <span className="small muted"> · {r.note}</span> : null}</span>
          <div className="track"><div className="fill" style={{ width: `${(r.value / top) * 100}%`, background: color }} /></div>
          <span className="val">{format(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ donut (pie) */
export interface Slice { key: string; label: string; value: number; color: string }

/** Keeps the largest slices and folds the rest into "Other", so a pie never has more slices than can be told apart. */
export function foldSlices(items: { key: string; label: string; value: number }[], colors: string[], max = 6): Slice[] {
  const sorted = [...items].filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  const head = sorted.slice(0, sorted.length > max ? max - 1 : max);
  const rest = sorted.slice(head.length);
  const out: Slice[] = head.map((i, n) => ({ ...i, color: colors[n % colors.length] }));
  if (rest.length) out.push({ key: 'other', label: 'Other', value: rest.reduce((n, r) => n + r.value, 0), color: 'var(--axis)' });
  return out;
}

export const SERIES_COLORS = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-5)', 'var(--series-6)', 'var(--series-7)', 'var(--series-8)'];

export function DonutChart({ slices, caption, centerLabel = 'Total', size = 190 }: { slices: Slice[]; caption: string; centerLabel?: string; size?: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const total = slices.reduce((n, s) => n + s.value, 0);
  if (!total) return <div className="empty">Nothing to show yet.</div>;
  const r = size / 2 - 20;
  const c = 2 * Math.PI * r;
  const gap = slices.length > 1 ? 2 : 0;
  let acc = 0;
  const active = slices.find((s) => s.key === hover);
  return (
    <div className="donut">
      <div className="donut-plot" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={caption}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={26} />
          {slices.map((s) => {
            const len = (s.value / total) * c;
            const shown = Math.max(0, len - gap);
            const el = (
              <circle key={s.key} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={hover === s.key ? 30 : 26}
                strokeDasharray={`${shown} ${c - shown}`} strokeDashoffset={-acc}
                transform={`rotate(-90 ${size / 2} ${size / 2})`} opacity={hover && hover !== s.key ? 0.45 : 1}
                onMouseEnter={() => setHover(s.key)} onMouseLeave={() => setHover(null)} />
            );
            acc += len;
            return el;
          })}
        </svg>
        <div className="donut-center" aria-hidden>
          <b>{(active ? active.value : total).toLocaleString('en-GB')}</b>
          <span>{active ? `${active.label} · ${Math.round((active.value / total) * 100)}%` : centerLabel}</span>
        </div>
      </div>
      <ul className="donut-legend">
        {slices.map((s) => (
          <li key={s.key} onMouseEnter={() => setHover(s.key)} onMouseLeave={() => setHover(null)} className={hover === s.key ? 'on' : undefined}>
            <i className="swatch" style={{ background: s.color }} /><span>{s.label}</span>
            <span className="num">{s.value.toLocaleString('en-GB')}<span className="muted"> · {Math.round((s.value / total) * 100)}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ heatmap */
export function Heatmap({ rows, cols, cell, caption, legend }: {
  rows: { id: string; label: string }[]; cols: { id: string; label: string }[];
  cell: (row: string, col: string) => { value: number | null; text: string; title: string };
  caption: string; legend: ReactNode;
}) {
  return (
    <div>
      <div className="heat" role="table" aria-label={caption} style={{ gridTemplateColumns: `minmax(120px, 170px) repeat(${cols.length}, minmax(44px, 1fr))` }}>
        <div role="row" style={{ display: 'contents' }}>
          <div />
          {cols.map((c) => <div key={c.id} className="heat-col" role="columnheader">{c.label}</div>)}
        </div>
        {rows.map((r) => (
          <div key={r.id} role="row" style={{ display: 'contents' }}>
            <div className="heat-row" role="rowheader">{r.label}</div>
            {cols.map((c) => {
              const x = cell(r.id, c.id);
              const pct = x.value == null ? 0 : Math.min(100, Math.round((x.value / 50) * 100));
              return (
                <div key={c.id} role="cell" title={x.title} className={`heat-cell${x.value == null ? ' none' : ''}`}
                  style={x.value == null ? undefined : { background: `color-mix(in srgb, var(--mood-struggling) ${Math.min(80, pct)}%, var(--surface))`, color: pct > 50 ? '#fff' : 'var(--text)' }}>
                  {x.text}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="legend" style={{ marginTop: 10 }}>{legend}</div>
    </div>
  );
}
