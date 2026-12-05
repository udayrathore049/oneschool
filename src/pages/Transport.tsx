import { useEffect, useMemo, useState } from 'react'
import { Armchair, Bus as BusIcon, MessageSquare, Navigation, Phone, School, Users } from 'lucide-react'
import { Badge, Button, Card, Kpi, Meter, PageHead } from '../components/ui'
import { ROUTES, type Bus, type Tone } from '../lib/data'
import { useStore, useToast } from '../lib/store'

const statusTone = (s: Bus['status']): Tone => (s === 'On route' ? 'accent' : s === 'Delayed' ? 'warn' : s === 'At school' ? 'good' : 'neutral')

function useRiders() {
  const { state } = useStore()
  return useMemo(() => {
    const m: Record<string, number> = {}
    ROUTES.forEach(r => { m[r] = 0 })
    state.students.forEach(s => { if (s.status === 'Active' && s.route) m[s.route]++ })
    return m
  }, [state.students])
}

/* ================= Buses & routes ================= */
export function TransportPage() {
  const { state } = useStore()
  const riders = useRiders()
  const total = Object.values(riders).reduce((a, n) => a + n, 0)
  const seats = state.buses.reduce((a, b) => a + b.capacity, 0)
  return (
    <>
      <PageHead title="Buses & routes" subtitle="Your fleet, drivers and how full each route is." />
      <div className="grid cols-4 section">
        <Kpi icon={<BusIcon size={20} />} hue="indigo" label="Buses" value={state.buses.length} hint="one per route" />
        <Kpi icon={<Navigation size={20} />} hue="sky" label="On the road now" value={state.buses.filter(b => b.status === 'On route' || b.status === 'Delayed').length} hint="morning pick-up" />
        <Kpi icon={<Users size={20} />} hue="mint" label="Students using the bus" value={total} hint="active students" />
        <Kpi icon={<Armchair size={20} />} hue="amber" label="Seats filled" value={`${Math.round((total / seats) * 100)}%`} hint={`${seats - total} seats free`} />
      </div>
      <div className="card">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Bus</th><th>Route</th><th>Driver</th><th style={{ width: 220 }}>Seats used</th><th>Status</th></tr></thead>
          <tbody>{state.buses.map(b => {
            const n = riders[b.route] ?? 0
            return (
              <tr key={b.id}>
                <td><div className="who"><span className="list-icon tone-accent"><BusIcon size={16} /></span><span className="strong num">{b.plate}</span></div></td>
                <td>{b.route}</td>
                <td>{b.driver}<div className="who-sub num">+91 {b.phone}</div></td>
                <td><div className="row"><span className="num strong" style={{ width: 54 }}>{n} / {b.capacity}</span><div className="grow"><Meter value={(n / b.capacity) * 100} thin tone={n > b.capacity ? 'danger' : n > b.capacity * 0.9 ? 'warn' : undefined} /></div></div></td>
                <td><Badge tone={statusTone(b.status)} dot>{b.status}</Badge></td>
              </tr>
            )
          })}</tbody>
        </table></div>
      </div>
    </>
  )
}

/* ================= Live tracking (simulated GPS) ================= */
const PATHS: [number, number][][] = [
  [[50, 4], [45, 20], [53, 35], [50, 50]],
  [[53, 96], [57, 79], [47, 65], [50, 50]],
  [[96, 45], [81, 52], [66, 43], [50, 50]],
  [[4, 55], [19, 46], [34, 55], [50, 50]],
  [[24, 14], [33, 27], [41, 36], [50, 50]],
  [[92, 90], [78, 81], [67, 63], [50, 50]],
]
function pointAt(path: [number, number][], t: number): [number, number] {
  const segs = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]))
  let dist = Math.max(0, Math.min(1, t)) * segs.reduce((a, n) => a + n, 0)
  for (let i = 0; i < segs.length; i++) {
    if (dist <= segs[i]) { const k = segs[i] ? dist / segs[i] : 0; return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k] }
    dist -= segs[i]
  }
  return path[path.length - 1]
}

export function TrackingPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const riders = useRiders()
  const [progress, setProgress] = useState(() => state.buses.map(b => b.progress))
  const [sel, setSel] = useState(0)
  const [told, setTold] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const t = window.setInterval(() => {
      setProgress(list => list.map((p, i) => {
        const st = state.buses[i].status
        if (st === 'At school' || st === 'No signal') return p
        const next = p + (st === 'Delayed' ? 0.006 : 0.012)
        return next >= 0.97 ? 0.05 : next
      }))
    }, 1600)
    return () => window.clearInterval(t)
  }, [state.buses])

  const eta = (i: number) => {
    const b = state.buses[i]
    if (b.status === 'At school') return 'At school'
    if (b.status === 'No signal') return 'No GPS signal'
    return `${Math.max(1, Math.round((1 - progress[i]) * 38) + (b.status === 'Delayed' ? 12 : 0))} min away`
  }
  const b = state.buses[sel]
  const onBoard = riders[b.route] ?? 0

  return (
    <>
      <PageHead title="Live tracking" subtitle="Where every school bus is right now. This demo uses simulated GPS positions." />
      <div className="grid split-rail">
        <div className="card" style={{ padding: 8 }}>
          <div className="map" role="img" aria-label="Map of school buses">
            <svg className="roads" viewBox="0 0 100 100" preserveAspectRatio="none">
              {PATHS.map((p, i) => <polyline key={i} points={p.map(pt => pt.join(',')).join(' ')} fill="none" stroke="var(--surface)" strokeWidth={i === sel ? 12 : 9} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
              <polyline points={PATHS[sel].map(pt => pt.join(',')).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity=".55" />
            </svg>
            <div className="school-pin"><School size={14} />School</div>
            {state.buses.map((bus, i) => {
              const [x, y] = bus.status === 'At school' ? [56, 58] : pointAt(PATHS[i], progress[i])
              const cls = bus.status === 'Delayed' ? ' late' : bus.status === 'No signal' ? ' off' : bus.status === 'At school' ? ' home' : ''
              return <button key={bus.id} className={`pin${cls}${i === sel ? ' sel' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} onClick={() => setSel(i)} aria-label={`${bus.route}, ${bus.status}`} title={`${bus.route} · ${eta(i)}`}><BusIcon size={15} /></button>
            })}
          </div>
        </div>

        <div className="stack" style={{ alignContent: 'start' }}>
          <Card title={b.route} subtitle={<span className="num">{b.plate}</span>} action={<Badge tone={statusTone(b.status)} dot>{b.status}</Badge>}>
            <dl className="kv">
              <dt>Reaches school</dt><dd>{eta(sel)}</dd>
              <dt>Driver</dt><dd>{b.driver}</dd>
              <dt>Students</dt><dd className="num">{onBoard} of {b.capacity} seats</dd>
            </dl>
            <div className="row wrap" style={{ marginTop: 16 }}>
              <a className="btn btn-sm" href={`tel:+91${b.phone.replace(/\s/g, '')}`}><Phone size={14} />Call driver</a>
              {(b.status === 'Delayed' || b.status === 'No signal') && (
                <Button size="sm" variant="primary" icon={<MessageSquare size={14} />} disabled={told[b.id]} onClick={() => {
                  setTold(t => ({ ...t, [b.id]: true }))
                  actions.sendBroadcast({ title: 'School bus running late', body: `Dear parent, the bus on ${b.route} is running late this morning. You can follow it live in the parent app.`, audience: `${b.route} parents`, channels: ['WhatsApp', 'App notification'], recipients: onBoard })
                  toast(`${onBoard} parents on ${b.route} have been told about the delay`)
                }}>{told[b.id] ? 'Parents informed' : 'Tell parents'}</Button>
              )}
            </div>
          </Card>
          <Card flush title="All buses" subtitle="Tap a bus to see it on the map">
            <div className="list" style={{ borderTop: '1px solid var(--border)' }}>
              {state.buses.map((bus, i) => (
                <button key={bus.id} className="list-row" onClick={() => setSel(i)} style={i === sel ? { background: 'var(--accent-soft)' } : undefined}>
                  <span className={`list-icon tone-${statusTone(bus.status)}`}><BusIcon size={15} /></span>
                  <span className="grow"><span className="list-title truncate" style={{ display: 'block' }}>{bus.route}</span><span className="list-sub">{bus.driver}</span></span>
                  <span className="small num muted" style={{ whiteSpace: 'nowrap' }}>{eta(i)}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
