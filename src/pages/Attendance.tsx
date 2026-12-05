import { useEffect, useMemo, useState } from 'react'
import { CheckCheck, CheckCircle2, ClipboardCheck, Clock3, Save, UserCheck, UserX } from 'lucide-react'
import { Avatar, Button, Card, Kpi, Meter, PageHead } from '../components/ui'
import { GRADES, SECTIONS, dayTotals, fmtLong, markFor, todayISO, type AttStatus } from '../lib/data'
import { useStore, useToast } from '../lib/store'

const ALL_KEYS = GRADES.flatMap(g => SECTIONS.map(s => `${g}-${s}`))
const LABEL: Record<AttStatus, string> = { P: 'Present', A: 'Absent', L: 'Late' }

export function AttendancePage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const today = todayISO()
  const [date, setDate] = useState(today)
  const submitted = useMemo(() => new Set(state.submitted[date] ?? []), [state.submitted, date])
  const [key, setKey] = useState(() => ALL_KEYS.find(k => !(state.submitted[today] ?? []).includes(k)) ?? ALL_KEYS[0])
  const [draft, setDraft] = useState<Record<string, AttStatus>>({})
  const [dirty, setDirty] = useState(false)

  const roster = useMemo(() => {
    const [g, sec] = key.split('-')
    return state.students.filter(s => s.status === 'Active' && s.grade === g && s.section === sec).sort((a, b) => a.roll - b.roll)
  }, [state.students, key])

  // Load the saved (or expected) marks whenever the class or date changes.
  useEffect(() => {
    const next: Record<string, AttStatus> = {}
    const isDone = (state.submitted[date] ?? []).includes(key)
    roster.forEach(s => { next[s.id] = isDone ? markFor(state, s, date) : 'P' })
    setDraft(next); setDirty(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, date])

  const school = useMemo(() => dayTotals(state, date), [state, date])
  const counts = { P: 0, A: 0, L: 0 }
  roster.forEach(s => { counts[draft[s.id] ?? 'P']++ })
  const done = submitted.has(key)
  const isFuture = date > today

  const setMark = (id: string, m: AttStatus) => { setDraft(d => ({ ...d, [id]: m })); setDirty(true) }
  const save = () => {
    actions.saveAttendance(date, key, draft)
    setDirty(false)
    const next = ALL_KEYS.find(k => k !== key && !submitted.has(k))
    toast(`Attendance saved for Class ${key}.${counts.A ? ` ${counts.A} ${counts.A === 1 ? 'parent' : 'parents'} notified of absence.` : ''}`, next ? { actionLabel: `Next: ${next}`, onAction: () => setKey(next) } : undefined)
  }

  return (
    <>
      <PageHead title="Attendance" subtitle="Pick a class, tap P, A or L for each student, then save. Everyone starts as present to save you time.">
        <input className="input" style={{ width: 170 }} type="date" value={date} max={today} onChange={e => setDate(e.target.value || today)} aria-label="Attendance date" />
      </PageHead>

      <div className="grid cols-4 section">
        <Kpi icon={<UserCheck size={20} />} hue="mint" label="In school" value={`${school.rate.toFixed(1)}%`} hint={`${school.present + school.late} of ${school.total} students`} />
        <Kpi icon={<UserX size={20} />} hue="rose" label="Absent" value={school.absent} hint="parents are notified by SMS" />
        <Kpi icon={<Clock3 size={20} />} hue="amber" label="Came late" value={school.late} hint="after the first bell" />
        <Kpi icon={<ClipboardCheck size={20} />} hue="indigo" label="Classes submitted" value={`${submitted.size} / ${ALL_KEYS.length}`} hint={submitted.size === ALL_KEYS.length ? 'all done for the day' : `${ALL_KEYS.length - submitted.size} still pending`} extra={<div style={{ width: 72 }}><Meter value={(submitted.size / ALL_KEYS.length) * 100} tone="good" thin /></div>} />
      </div>

      <Card className="section" title="Choose a class" subtitle={`${fmtLong(date)} · dashed classes have not been submitted yet`}>
        <div className="class-grid">
          {ALL_KEYS.map(k => (
            <button key={k} className={`class-chip ${submitted.has(k) ? 'done' : 'pending'}`} aria-pressed={k === key} onClick={() => setKey(k)}>
              {k}<small>{submitted.has(k) ? 'Done' : 'Pending'}</small>
            </button>
          ))}
        </div>
      </Card>

      <Card flush title={`Class ${key}`} subtitle={`${roster.length} students`}
        action={<Button size="sm" icon={<CheckCheck size={14} />} onClick={() => { const all: Record<string, AttStatus> = {}; roster.forEach(s => { all[s.id] = 'P' }); setDraft(all); setDirty(true) }}>Mark everyone present</Button>}>
        <div style={{ padding: '0 20px 14px' }}>
          {done && !dirty
            ? <div className="banner tone-good"><CheckCircle2 size={16} />Attendance for this class is saved. You can still correct a mistake and save again.</div>
            : <div className="banner tone-warn"><Clock3 size={16} />{done ? 'You have changes that are not saved yet.' : 'Not submitted yet. Change only the students who are absent or late.'}</div>}
        </div>
        <div style={{ borderTop: '1px solid var(--border)' }}>
          {roster.map(s => {
            const m = draft[s.id] ?? 'P'
            return (
              <div className="roster-row" key={s.id}>
                <span className="roll num faint">{s.roll}</span>
                <div className="who"><Avatar name={s.name} size="sm" /><div className="grow"><div className="who-name truncate">{s.name}</div><div className="who-sub">{LABEL[m]}{s.attendance < 75 ? ' · often absent' : ''}</div></div></div>
                <div className="pal" role="group" aria-label={`Attendance for ${s.name}`}>
                  {(['P', 'A', 'L'] as const).map(x => <button key={x} className={m === x ? `on-${x}` : ''} aria-pressed={m === x} title={LABEL[x]} onClick={() => setMark(s.id, x)}>{x}</button>)}
                </div>
              </div>
            )
          })}
        </div>
        <div className="savebar">
          <span className="small muted num"><b className="strong">{counts.P}</b> present · <b className="strong">{counts.A}</b> absent · <b className="strong">{counts.L}</b> late</span>
          <Button variant="primary" icon={<Save size={15} />} disabled={isFuture || (done && !dirty)} onClick={save}>{done ? 'Save changes' : 'Save attendance'}</Button>
        </div>
      </Card>
    </>
  )
}
