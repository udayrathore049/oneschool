import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Search, TrendingDown, TrendingUp, X } from 'lucide-react'
import { hash01, initials, type Tone } from '../lib/data'

/* ---------- buttons ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; block?: boolean; icon?: ReactNode }
export function Button({ variant = 'secondary', size = 'md', block, icon, children, className = '', ...rest }: BtnProps) {
  const cls = ['btn', variant !== 'secondary' && `btn-${variant}`, size === 'sm' && 'btn-sm', block && 'btn-block', className].filter(Boolean).join(' ')
  return <button type="button" className={cls} {...rest}>{icon}{children}</button>
}

/* ---------- small pieces ---------- */
export function Badge({ tone = 'neutral', dot, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  return <span className={`badge tone-${tone}${dot ? ' badge-dot' : ''}`}>{children}</span>
}
export type Hue = 'indigo' | 'sky' | 'mint' | 'amber' | 'rose' | 'pink' | 'teal' | 'violet'
const HUES: Hue[] = ['indigo', 'sky', 'mint', 'amber', 'rose', 'pink', 'teal', 'violet']
export function Avatar({ name, size }: { name: string; size?: 'sm' | 'lg' }) {
  const hue = HUES[Math.floor(hash01(name) * HUES.length)]
  return <span className={`avatar hue-${hue}${size ? ` ${size}` : ''}`} aria-hidden="true">{initials(name)}</span>
}
export function Who({ name, sub, size }: { name: string; sub?: ReactNode; size?: 'sm' | 'lg' }) {
  return <div className="who"><Avatar name={name} size={size} /><div className="grow"><div className="who-name truncate">{name}</div>{sub && <div className="who-sub truncate">{sub}</div>}</div></div>
}
export function Meter({ value, tone, thin }: { value: number; tone?: 'good' | 'warn' | 'danger'; thin?: boolean }) {
  const v = Math.max(0, Math.min(100, value))
  return <div className={`meter${tone ? ` ${tone}` : ''}${thin ? ' thin' : ''}`} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${v}%` }} /></div>
}
export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label?: string }) {
  return <div className="seg" role="group" aria-label={label}>{options.map(o => <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}>{o}</button>)}</div>
}
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)} />
}
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return <div className="tabs" role="tablist">{tabs.map(t => <button key={t.id} role="tab" type="button" aria-selected={value === t.id} className="tab" onClick={() => onChange(t.id)}>{t.label}{t.count !== undefined && <span className="count">{t.count}</span>}</button>)}</div>
}
export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <div className="search"><Search size={15} /><input className="input" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>
}

/* ---------- layout ---------- */
export function PageHead({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return <div className="page-head"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{children && <div className="page-actions">{children}</div>}</div>
}
export function Card({ title, subtitle, action, children, flush, className = '' }: { title?: ReactNode; subtitle?: ReactNode; action?: ReactNode; children?: ReactNode; flush?: boolean; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && <div className="card-head" style={flush ? { paddingBottom: 14 } : undefined}><div><h3 className="card-title">{title}</h3>{subtitle && <div className="card-sub">{subtitle}</div>}</div>{action}</div>}
      {flush ? children : <div className="card-body">{children}</div>}
    </section>
  )
}
export function Kpi({ label, value, hint, delta, down, good = true, extra, icon, hue = 'indigo' }: { label: string; value: ReactNode; hint?: ReactNode; delta?: string; down?: boolean; good?: boolean; extra?: ReactNode; icon?: ReactNode; hue?: Hue }) {
  const positive = down ? !good : good
  return (
    <div className={`card kpi hue-${hue}`}>
      <div className="kpi-top">{icon && <span className="kpi-icon">{icon}</span>}<div className="kpi-label">{label}</div></div>
      <div className="kpi-value num">{value}</div>
      <div className="kpi-foot">
        <span>{delta && <span className={`delta ${positive ? 'up' : 'down'}`}>{down ? <TrendingDown size={13} /> : <TrendingUp size={13} />}{delta}</span>} {hint}</span>
        {extra}
      </div>
    </div>
  )
}
export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return <div className="empty"><div className="empty-icon">{icon}</div><h4>{title}</h4><p>{body}</p>{action}</div>
}
export function Field({ label, hint, error, children, span }: { label: string; hint?: string; error?: string; children: ReactNode; span?: boolean }) {
  return <label className={`field${error ? ' invalid' : ''}${span ? ' span-2' : ''}`}><span className="label">{label}</span>{children}{error ? <span className="error">{error}</span> : hint ? <span className="hint">{hint}</span> : null}</label>
}
export function Pager({ page, pages, total, per, onPage }: { page: number; pages: number; total: number; per: number; onPage: (p: number) => void }) {
  const from = total ? (page - 1) * per + 1 : 0
  return (
    <div className="pager">
      <span className="num">Showing {from}–{Math.min(total, page * per)} of {total}</span>
      <div className="row">
        <Button size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} icon={<ChevronLeft size={14} />}>Previous</Button>
        <Button size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next<ChevronRight size={14} /></Button>
      </div>
    </div>
  )
}

/* ---------- overlays ---------- */
function useEscape(onClose: () => void) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', fn); document.body.style.overflow = prev }
  }, [onClose])
}
export function Modal({ title, description, onClose, footer, wide, children }: { title: string; description?: string; onClose: () => void; footer?: ReactNode; wide?: boolean; children: ReactNode }) {
  useEscape(onClose)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.querySelector<HTMLElement>('input, select, textarea, button.btn-primary')?.focus() }, [])
  return (
    <div className="backdrop" onMouseDown={onClose}>
      <div ref={ref} className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head"><div><h3>{title}</h3>{description && <p>{description}</p>}</div><button className="icon-btn sm" onClick={onClose} aria-label="Close"><X size={16} /></button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}
export function Drawer({ onClose, label, children }: { onClose: () => void; label: string; children: ReactNode }) {
  useEscape(onClose)
  return <div className="backdrop drawer-backdrop" onMouseDown={onClose}><aside className="drawer" role="dialog" aria-modal="true" aria-label={label} onMouseDown={e => e.stopPropagation()}>{children}</aside></div>
}
/** Click-to-open popover anchored to its trigger. */
export function Popover({ trigger, children, align = 'right', className = '' }: { trigger: (toggle: () => void, open: boolean) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; className?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      {trigger(() => setOpen(o => !o), open)}
      {open && <div className={`popover ${className}`} style={className ? undefined : { top: 'calc(100% + 6px)', [align]: 0 }}>{children(() => setOpen(false))}</div>}
    </div>
  )
}

/* ---------- tiny charts (pure SVG / CSS) ---------- */
export function Sparkline({ data, width = 88, height = 28, color = 'var(--accent)' }: { data: number[]; width?: number; height?: number; color?: string }) {
  if (data.length < 2) return null
  const min = Math.min(...data), max = Math.max(...data)
  const span = max - min || 1
  const pts = data.map((v, i) => [3 + (i / (data.length - 1)) * (width - 6), 4 + (1 - (v - min) / span) * (height - 8)] as const)
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const [lx, ly] = pts[pts.length - 1]
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="3" fill={color} stroke="var(--surface)" strokeWidth="1.5" />
    </svg>
  )
}
export function HBars({ rows, format = String, color }: { rows: { label: string; value: number; color?: string }[]; format?: (n: number) => string; color?: string }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  return <div>{rows.map(r => <div className="hbar" key={r.label}><span className="muted truncate">{r.label}</span><div className="hbar-track"><span style={{ width: `${(r.value / max) * 100}%`, background: r.color ?? color }} /></div><span className="hbar-val">{format(r.value)}</span></div>)}</div>
}
export function SegBar({ parts }: { parts: { label: string; value: number; color: string; display?: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1
  return (
    <div>
      <div className="segbar" role="img" aria-label={parts.map(p => `${p.label} ${Math.round((p.value / total) * 100)}%`).join(', ')}>
        {parts.filter(p => p.value > 0).map(p => <span key={p.label} title={`${p.label}: ${p.display ?? p.value}`} style={{ flexBasis: `${(p.value / total) * 100}%`, background: p.color }} />)}
      </div>
      <div className="legend" style={{ marginTop: 12 }}>{parts.map(p => <span key={p.label}><i style={{ background: p.color }} />{p.label} <b>{p.display ?? p.value}</b></span>)}</div>
    </div>
  )
}
type TipPayload = { name?: string; value?: number | string; color?: string; dataKey?: string | number }
export function ChartTip({ active, payload, label, format = v => String(v) }: { active?: boolean; payload?: TipPayload[]; label?: string | number; format?: (v: number, name: string) => string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tip">
      <div className="chart-tip-title">{label}</div>
      {payload.map((p, i) => <div className="chart-tip-row" key={i}><span><i style={p.color && !p.color.startsWith('url') ? { background: p.color } : undefined} />{p.name}</span><b>{format(Number(p.value), String(p.name))}</b></div>)}
    </div>
  )
}
export const axisTick = { fontSize: 12, fill: 'var(--text-3)' }
