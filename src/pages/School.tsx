import { useMemo, useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Award, CalendarDays, CalendarHeart, CalendarPlus, ChevronLeft, ChevronRight, Copy, LifeBuoy, Pencil, Plus, RotateCcw, Send, Trophy, Users } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Avatar, Badge, Button, Card, ChartTip, Empty, Field, Kpi, Meter, Modal, PageHead, SearchInput, Tabs, axisTick } from '../components/ui'
import {
  EXTRA_SUBJECTS, GRADES, PERIODS, SCHOOL, SECTIONS, WEEKDAYS, addDays, fmtDate, fmtShort, iso, monthName, outstanding, parseISO, relDay, rupeesShort, slotId, subjectsFor,
  teacherOf, timetableOf, todayISO, type Period,
} from '../lib/data'
import { useModules } from '../lib/modules'
import { useStore, useToast } from '../lib/store'

const ALL_KEYS = GRADES.flatMap(g => SECTIONS.map(s => `${g}-${s}`))
const SUBJECT_COLORS = ['#5b4bff', '#0a8fe0', '#06966a', '#f08c0a', '#e3204d', '#d62a82', '#0c8f86', '#8b3ff0']
const subjectColor = (subject: string) => SUBJECT_COLORS[[...subject].reduce((a, ch) => a + ch.charCodeAt(0), 0) % SUBJECT_COLORS.length]

/* ================= Staff ================= */
export function StaffPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('All departments')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', role: '', department: 'Primary', classes: '', phone: '', email: '' })
  const [touched, setTouched] = useState(false)
  const depts = [...new Set(state.staff.map(s => s.department))].sort()
  const rows = state.staff.filter(s => (dept === 'All departments' || s.department === dept) && `${s.name} ${s.role} ${s.classes}`.toLowerCase().includes(q.trim().toLowerCase()))
  const digits = form.phone.replace(/\D/g, '')
  const errors = { name: form.name.trim().length < 3 ? 'Enter the full name' : '', role: form.role.trim().length < 2 ? 'Enter the role, e.g. Maths Teacher' : '', phone: digits.length !== 10 ? 'Enter a 10-digit mobile number' : '' }
  const save = () => {
    setTouched(true)
    if (Object.values(errors).some(Boolean)) return
    actions.addStaff({ ...form, name: form.name.trim(), role: form.role.trim(), classes: form.classes.trim() || 'Not assigned yet', phone: `${digits.slice(0, 5)} ${digits.slice(5)}` })
    toast(`${form.name.trim()} added to staff`)
    setAdding(false); setTouched(false); setForm({ name: '', role: '', department: 'Primary', classes: '', phone: '', email: '' })
  }
  const present = state.staff.filter(s => s.status === 'Present').length
  return (
    <>
      <PageHead title="Teachers & staff" subtitle={`${state.staff.length} people on the team · ${present} present today, ${state.staff.length - present} on leave`}>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Add staff member</Button>
      </PageHead>
      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Search by name, role or class" />
          <select className="select auto" value={dept} onChange={e => setDept(e.target.value)} aria-label="Department"><option>All departments</option>{depts.map(d => <option key={d}>{d}</option>)}</select>
        </div>
        {rows.length === 0 ? <Empty icon={<Users size={20} />} title="No staff found" body="Try a different name or department." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Name</th><th>Department</th><th className="hide-sm">Teaches / looks after</th><th className="hide-sm">Phone</th><th>Today</th></tr></thead>
            <tbody>{rows.map(s => (
              <tr key={s.id}>
                <td><div className="who"><Avatar name={s.name} /><div><div className="who-name">{s.name}</div><div className="who-sub">{s.role} · <span className="num">{s.id}</span></div></div></div></td>
                <td>{s.department}</td><td className="hide-sm">{s.classes}</td><td className="hide-sm num">+91 {s.phone}</td>
                <td><Badge tone={s.status === 'Present' ? 'good' : 'warn'} dot>{s.status}</Badge></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {adding && (
        <Modal title="Add a staff member" description="They will get an invite to sign in once you save." onClose={() => setAdding(false)} footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={save}>Add staff member</Button></>}>
          <div className="form-grid">
            <Field label="Full name" span error={touched ? errors.name : ''}><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Nisha Verma" /></Field>
            <Field label="Role" error={touched ? errors.role : ''}><input className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} placeholder="e.g. Mathematics Teacher" /></Field>
            <Field label="Department"><select className="select" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}>{['Primary', 'Mathematics', 'Science', 'Languages', 'Humanities', 'Commerce', 'Computer Science', 'Arts', 'Physical Education', 'Accounts', 'Front Office', 'Operations'].map(d => <option key={d}>{d}</option>)}</select></Field>
            <Field label="Mobile number" error={touched ? errors.phone : ''}><input className="input" inputMode="numeric" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="98765 43210" /></Field>
            <Field label="Classes (optional)"><input className="input" value={form.classes} onChange={e => setForm({ ...form, classes: e.target.value })} placeholder="e.g. VI-A, VII-B" /></Field>
          </div>
        </Modal>
      )}
    </>
  )
}

/* ================= Timetable ================= */
const SLOT_COUNT = PERIODS.length * WEEKDAYS.length
type NewKind = 'empty' | 'copy' | 'suggested'

export function TimetablePage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const [key, setKey] = useState('VII-A')
  const [editing, setEditing] = useState<{ p: number; d: number } | null>(null)
  const [creating, setCreating] = useState(false)
  const rows = useMemo(() => timetableOf(state, key), [state.timetables, key])
  const todayIdx = (new Date().getDay() + 6) % 7
  const filled = rows.reduce((a, r) => a + r.cells.filter(Boolean).length, 0)
  const edited = Boolean(state.timetables[key])

  return (
    <>
      <PageHead title="Timetable" subtitle="Click any period to change its subject or teacher. Today’s column is highlighted.">
        <select className="select auto" value={key} onChange={e => setKey(e.target.value)} aria-label="Class">{ALL_KEYS.map(k => <option key={k} value={k}>Class {k}</option>)}</select>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setCreating(true)}>New timetable</Button>
      </PageHead>

      <div className="row wrap section" style={{ gap: 8 }}>
        <Badge tone="accent">Class {key}</Badge>
        <Badge tone={filled === SLOT_COUNT ? 'good' : 'warn'} dot>{filled} of {SLOT_COUNT} periods filled</Badge>
        <Badge tone="neutral">{edited ? 'Edited by your school' : 'Suggested timetable'}</Badge>
        {filled < SLOT_COUNT && <span className="small muted">Click an empty box to add a period.</span>}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <div className="tt">
            <div className="tt-head">Time</div>
            {WEEKDAYS.map((d, i) => <div key={d} className={`tt-head${i === todayIdx ? ' today' : ''}`}>{d}</div>)}
            {rows.flatMap((r, p) => [
              ...(p === 3 ? [<div key="break" className="tt-break">Break · 10:30 – 10:50</div>] : []),
              <div key={`t${p}`} className="tt-time">{r.time}</div>,
              ...r.cells.map((cell, dI) => (
                <div key={`${p}-${dI}`}>
                  {cell ? (
                    <button type="button" className={`tt-cell${dI === todayIdx ? ' today' : ''}`} style={{ '--sub': subjectColor(cell.subject) } as CSSProperties}
                      onClick={() => setEditing({ p, d: dI })} aria-label={`${WEEKDAYS[dI]} ${r.time}: ${cell.subject}${cell.teacher ? ` with ${cell.teacher}` : ''}. Click to change`}>
                      <strong>{cell.subject}</strong><span>{cell.teacher || 'No teacher needed'}</span>
                      <Pencil size={12} className="tt-edit" />
                    </button>
                  ) : (
                    <button type="button" className="tt-cell free" onClick={() => setEditing({ p, d: dI })} aria-label={`${WEEKDAYS[dI]} ${r.time}: free period. Click to add`}>
                      <Plus size={14} /><span>Add period</span>
                    </button>
                  )}
                </div>
              )),
            ])}
          </div>
        </div>
      </div>

      {editing && (
        <PeriodModal classKey={key} p={editing.p} d={editing.d} current={rows[editing.p].cells[editing.d]} onClose={() => setEditing(null)} />
      )}
      {creating && (
        <NewTimetableModal current={key} onClose={() => setCreating(false)} onCreate={(target, kind, source) => {
          const table: Record<string, Period> = {}
          if (kind === 'empty') PERIODS.forEach((_, p) => WEEKDAYS.forEach((_d, d) => { table[slotId(p, d)] = null }))
          if (kind === 'copy') timetableOf(state, source).forEach((r, p) => r.cells.forEach((c, d) => { table[slotId(p, d)] = c ? { ...c } : null }))
          actions.replaceTimetable(target, kind === 'suggested' ? null : table, kind === 'empty' ? 'started empty' : kind === 'copy' ? `copied from Class ${source}` : 'suggested timetable')
          setKey(target); setCreating(false)
          toast(kind === 'empty' ? `Empty timetable ready for Class ${target}. Click a box to add a period.` : kind === 'copy' ? `Class ${target} now follows the timetable of Class ${source}` : `Suggested timetable restored for Class ${target}`)
        }} />
      )}
    </>
  )
}

function PeriodModal({ classKey: key, p, d, current, onClose }: { classKey: string; p: number; d: number; current: Period; onClose: () => void }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const subjects = useMemo(() => {
    const list = [...subjectsFor(key.split('-')[0]), ...EXTRA_SUBJECTS]
    return current && !list.includes(current.subject) ? [current.subject, ...list] : list
  }, [key, current])
  const teachers = useMemo(() => {
    const names = state.staff.map(s => s.name)
    if (current?.teacher && !names.includes(current.teacher)) names.unshift(current.teacher)
    return names
  }, [state.staff, current])
  const usual = (subject: string) => { const t = teacherOf(subject); return teachers.includes(t) ? t : '' }
  const [subject, setSubject] = useState(current?.subject ?? subjects[0])
  const [teacher, setTeacher] = useState(current ? current.teacher : usual(subjects[0]))
  const [allWeek, setAllWeek] = useState(false)
  const slots = allWeek ? WEEKDAYS.map((_, day) => slotId(p, day)) : [slotId(p, d)]
  const when = allWeek ? `every day at ${PERIODS[p]}` : `${WEEKDAYS[d]} at ${PERIODS[p]}`

  return (
    <Modal title={current ? 'Change this period' : 'Add a period'} description={`Class ${key} · ${WEEKDAYS[d]} · ${PERIODS[p]}`} onClose={onClose}
      footer={(
        <>
          {current && <Button variant="ghost" style={{ marginRight: 'auto' }} onClick={() => { actions.setPeriods(key, slots, null); toast(`Free period set for ${when}`, { tone: 'accent' }); onClose() }}>Make it a free period</Button>}
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => { actions.setPeriods(key, slots, { subject, teacher }); toast(`${subject} set for ${when}`); onClose() }}>Save period</Button>
        </>
      )}>
      <div className="form-grid">
        <Field label="Subject"><select className="select" value={subject} onChange={e => { setSubject(e.target.value); setTeacher(usual(e.target.value)) }}>{subjects.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Teacher" hint="The usual teacher is picked for you. Change it for a substitute.">
          <select className="select" value={teacher} onChange={e => setTeacher(e.target.value)}><option value="">No teacher needed</option>{teachers.map(t => <option key={t}>{t}</option>)}</select>
        </Field>
        <label className="check-row span-2">
          <input type="checkbox" className="check" checked={allWeek} onChange={e => setAllWeek(e.target.checked)} />
          <span><strong>Use this for every day at {PERIODS[p]}</strong><span>Fills Monday to Saturday in one go.</span></span>
        </label>
      </div>
    </Modal>
  )
}

function NewTimetableModal({ current, onClose, onCreate }: { current: string; onClose: () => void; onCreate: (target: string, kind: NewKind, source: string) => void }) {
  const [target, setTarget] = useState(current)
  const [kind, setKind] = useState<NewKind>('empty')
  const [source, setSource] = useState(ALL_KEYS.find(k => k !== current && k.split('-')[0] === current.split('-')[0]) ?? ALL_KEYS[0])
  const choices: { id: NewKind; icon: ReactNode; title: string; body: string }[] = [
    { id: 'empty', icon: <CalendarPlus size={18} />, title: 'Start with an empty timetable', body: 'Every period becomes free. Then click each box to fill it in.' },
    { id: 'copy', icon: <Copy size={18} />, title: 'Copy from another class', body: 'Fastest when two sections follow the same schedule.' },
    { id: 'suggested', icon: <RotateCcw size={18} />, title: 'Use the suggested timetable', body: 'SchoolOS fills every period for you. You can still change any of them.' },
  ]
  const sameClass = kind === 'copy' && source === target
  return (
    <Modal title="New timetable" description="Make a fresh weekly timetable for a class." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={sameClass} onClick={() => onCreate(target, kind, source)}>Create timetable</Button></>}>
      <div className="stack" style={{ gap: 16 }}>
        <Field label="Which class is this for?"><select className="select" value={target} onChange={e => setTarget(e.target.value)}>{ALL_KEYS.map(k => <option key={k} value={k}>Class {k}</option>)}</select></Field>
        <div className="choice-list" role="radiogroup" aria-label="How to start">
          {choices.map(c => (
            <button key={c.id} type="button" role="radio" aria-checked={kind === c.id} className="choice" onClick={() => setKind(c.id)}>
              <span className="choice-icon">{c.icon}</span>
              <span className="grow"><strong>{c.title}</strong><span>{c.body}</span></span>
              <span className="choice-dot" />
            </button>
          ))}
        </div>
        {kind === 'copy' && (
          <Field label="Copy the timetable of" error={sameClass ? 'Pick a different class to copy from' : ''}>
            <select className="select" value={source} onChange={e => setSource(e.target.value)}>{ALL_KEYS.map(k => <option key={k} value={k}>Class {k}</option>)}</select>
          </Field>
        )}
        <div className="banner tone-warn"><span>This replaces the timetable Class {target} has now.</span></div>
      </div>
    </Modal>
  )
}

/* ================= Exams ================= */
export function ExamsPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const today = todayISO()
  const [published, setPublished] = useState(false)
  const exams = [
    { name: 'Unit Test 3', classes: 'VI – X', date: addDays(today, -9), status: published ? 'Published' : 'Ready to publish' },
    { name: 'Mid-Term Examination', classes: 'I – XII', date: addDays(today, 15), status: 'Scheduled' },
    { name: 'Pre-Board 1', classes: 'X, XII', date: addDays(today, 34), status: 'Scheduled' },
    { name: 'Unit Test 2', classes: 'VI – X', date: addDays(today, -58), status: 'Published' },
  ]
  const d = useMemo(() => {
    const active = state.students.filter(s => s.status === 'Active' && s.score > 0)
    const byGrade = GRADES.map(g => { const list = active.filter(s => s.grade === g); return { label: g, avg: list.length ? Math.round(list.reduce((a, s) => a + s.score, 0) / list.length) : 0 } })
    const avg = active.length ? active.reduce((a, s) => a + s.score, 0) / active.length : 0
    return { byGrade, avg, below: active.filter(s => s.score < 40).length, above: active.filter(s => s.score >= 80).length }
  }, [state.students])
  return (
    <>
      <PageHead title="Exams & results" subtitle="Schedule exams, check results, and publish report cards to parents." />
      <div className="grid cols-4 section">
        <Kpi icon={<Award size={20} />} hue="indigo" label="School average, last exam" value={`${d.avg.toFixed(1)}%`} hint="all classes" />
        <Kpi icon={<Trophy size={20} />} hue="amber" label="Scored 80% or more" value={d.above} hint="students" />
        <Kpi icon={<LifeBuoy size={20} />} hue="rose" label="Scored below 40%" value={d.below} hint="need extra help" />
        <Kpi icon={<CalendarDays size={20} />} hue="sky" label="Next exam" value={fmtShort(exams[1].date)} hint="Mid-Term Examination" />
      </div>
      <div className="grid split">
        <Card flush title="Exam schedule" subtitle="Upcoming and recent exams">
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Exam</th><th>Classes</th><th>Date</th><th>Status</th><th /></tr></thead>
            <tbody>{exams.map(e => (
              <tr key={e.name}>
                <td className="strong">{e.name}</td><td>{e.classes}</td><td>{fmtDate(e.date)}<div className="who-sub">{relDay(e.date, today)}</div></td>
                <td><Badge tone={e.status === 'Published' ? 'good' : e.status === 'Scheduled' ? 'accent' : 'warn'} dot>{e.status}</Badge></td>
                <td style={{ textAlign: 'right' }}>{e.status === 'Ready to publish' && <Button size="sm" variant="primary" icon={<Send size={14} />} onClick={() => {
                  setPublished(true)
                  actions.logActivity({ title: 'Results published', detail: 'Unit Test 3 · Classes VI – X', kind: 'exam' })
                  toast('Unit Test 3 results published. Parents can see report cards now.')
                }}>Publish results</Button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </Card>
        <Card title="Average marks by class" subtitle="Last exam, per cent">
          <div className="chart">
            <ResponsiveContainer>
              <BarChart data={d.byGrade} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="label" tick={axisTick} axisLine={{ stroke: 'var(--axis)' }} tickLine={false} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'var(--surface-3)' }} content={<ChartTip format={v => `${v}%`} />} labelFormatter={l => `Class ${l}`} />
                <defs><linearGradient id="exam-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--c1b)" /><stop offset="100%" stopColor="var(--c1)" /></linearGradient></defs>
                <Bar dataKey="avg" name="Average" fill="url(#exam-bar)" radius={[7, 7, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  )
}

/* ================= Classes & subjects ================= */
export function ClassesPage() {
  const { state } = useStore()
  const modules = useModules()
  const has = { attendance: modules.on('attendance'), exams: modules.on('exams'), fees: modules.on('fees') }
  const [tab, setTab] = useState<'classes' | 'subjects'>('classes')
  const rows = useMemo(() => ALL_KEYS.map((k, i) => {
    const [g, sec] = k.split('-')
    const list = state.students.filter(s => s.status === 'Active' && s.grade === g && s.section === sec)
    const n = Math.max(1, list.length)
    const teachers = state.staff.filter(s => /Teacher/.test(s.role))
    return {
      key: k, count: list.length, teacher: teachers[i % teachers.length]?.name ?? '—',
      attendance: list.reduce((a, s) => a + s.attendance, 0) / n, score: list.reduce((a, s) => a + s.score, 0) / n, pending: list.reduce((a, s) => a + outstanding(s), 0),
    }
  }), [state.students, state.staff])
  const bands = [{ name: 'Primary (I – V)', grade: 'I' }, { name: 'Middle (VI – X)', grade: 'VI' }, { name: 'Senior (XI – XII)', grade: 'XI' }]
  return (
    <>
      <PageHead title="Classes & subjects" subtitle={`${ALL_KEYS.length} classes across ${GRADES.length} grades · Session ${SCHOOL.session}`} />
      <div className="card">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'classes', label: 'Classes', count: ALL_KEYS.length }, { id: 'subjects', label: 'Subjects' }]} />
        {tab === 'classes' ? (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Class</th><th className="num">Students</th><th>Class teacher</th>{has.attendance && <th style={{ width: 190 }}>Attendance</th>}{has.exams && <th className="num">Avg marks</th>}{has.fees && <th className="num hide-sm">Fees pending</th>}</tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.key}>
                <td className="strong">Class {r.key}</td><td className="num">{r.count}</td><td>{r.teacher}</td>
                {has.attendance && <td><div className="row"><span className="num strong" style={{ width: 44 }}>{r.attendance.toFixed(1)}%</span><div className="grow"><Meter value={r.attendance} thin tone={r.attendance < 88 ? 'warn' : 'good'} /></div></div></td>}
                {has.exams && <td className="num">{Math.round(r.score)}%</td>}{has.fees && <td className="num hide-sm">{r.pending ? rupeesShort(r.pending) : '—'}</td>}
              </tr>
            ))}</tbody>
          </table></div>
        ) : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Subject</th><th>Taught in</th><th>Teacher in charge</th></tr></thead>
            <tbody>{bands.flatMap(b => subjectsFor(b.grade).map(sub => <tr key={`${b.name}-${sub}`}><td className="strong">{sub}</td><td>{b.name}</td><td>{teacherOf(sub)}</td></tr>))}</tbody>
          </table></div>
        )}
      </div>
    </>
  )
}

/* ================= Academic sessions ================= */
export function SessionsPage() {
  const toast = useToast()
  const year = Number(SCHOOL.session.slice(0, 4))
  const rows = [-1, 0, 1].map(o => ({ name: `${year + o}–${String(year + o + 1).slice(2)}`, start: `${year + o}-04-01`, end: `${year + o + 1}-03-31`, status: o < 0 ? 'Closed' : o === 0 ? 'Current' : 'Upcoming' }))
  return (
    <>
      <PageHead title="Academic sessions" subtitle="A session is one school year. Students are promoted when you start the next one." />
      <div className="card">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Session</th><th>Starts</th><th>Ends</th><th>Status</th><th /></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.name}>
              <td className="strong num">{r.name}</td><td>{fmtDate(r.start)}</td><td>{fmtDate(r.end)}</td>
              <td><Badge tone={r.status === 'Current' ? 'good' : r.status === 'Upcoming' ? 'accent' : 'neutral'} dot>{r.status}</Badge></td>
              <td style={{ textAlign: 'right' }}>{r.status === 'Upcoming' && <Button size="sm" onClick={() => toast('We will guide you through promotions when the session starts on 1 April', { tone: 'accent' })}>Prepare promotions</Button>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
    </>
  )
}

/* ================= Holidays ================= */
export function HolidaysPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const today = todayISO()
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', date: today, endDate: today, category: 'School holiday' })
  const [touched, setTouched] = useState(false)

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const lead = (first.getDay() + 6) % 7
    const start = addDays(iso(first), -lead)
    const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()
    const total = Math.ceil((lead + days) / 7) * 7
    return Array.from({ length: total }, (_, i) => addDays(start, i))
  }, [cursor])
  const eventsOn = (day: string) => state.holidays.filter(h => h.date <= day && h.endDate >= day)
  const upcoming = state.holidays.filter(h => h.endDate >= today).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 6)
  const shift = (n: number) => setCursor(c => new Date(c.getFullYear(), c.getMonth() + n, 1))
  const save = () => {
    setTouched(true)
    if (form.name.trim().length < 2 || form.endDate < form.date) return
    actions.addHoliday({ ...form, name: form.name.trim() })
    toast(`${form.name.trim()} added to the calendar`)
    setCursor(new Date(parseISO(form.date).getFullYear(), parseISO(form.date).getMonth(), 1))
    setAdding(false); setTouched(false); setForm({ name: '', date: today, endDate: today, category: 'School holiday' })
  }

  return (
    <>
      <PageHead title="Holidays" subtitle="The school calendar. Parents see these dates in the parent app.">
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Add holiday</Button>
      </PageHead>
      <div className="grid split-rail">
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="row-between" style={{ padding: '16px 20px' }}>
            <h3 className="card-title" style={{ fontSize: 16 }}>{monthName(cursor.getMonth())} {cursor.getFullYear()}</h3>
            <div className="row">
              <Button size="sm" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)) }}>Today</Button>
              <button className="icon-btn sm" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={16} /></button>
              <button className="icon-btn sm" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={16} /></button>
            </div>
          </div>
          <div className="cal">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div key={d} className="cal-head">{d}</div>)}
            {cells.map(day => {
              const dt = parseISO(day)
              const out = dt.getMonth() !== cursor.getMonth()
              return (
                <div key={day} className={`cal-day${out ? ' out' : ''}${day === today ? ' today' : ''}${dt.getDay() === 0 ? ' sun' : ''}`}>
                  <span className="cal-num">{dt.getDate()}</span>
                  {eventsOn(day).map(h => <div key={h.id} className="cal-event" title={h.name}>{h.name}</div>)}
                </div>
              )
            })}
          </div>
        </div>
        <Card flush title="Coming up" subtitle="Next holidays and breaks">
          <div className="list" style={{ borderTop: '1px solid var(--border)' }}>
            {upcoming.map(h => (
              <div className="list-row" key={h.id}>
                <span className="list-icon tone-warn"><CalendarHeart size={15} /></span>
                <div className="grow"><div className="list-title truncate">{h.name}</div><div className="list-sub">{fmtShort(h.date)}{h.endDate !== h.date ? ` – ${fmtShort(h.endDate)}` : ''} · {h.category}</div></div>
                <span className="small faint" style={{ whiteSpace: 'nowrap' }}>{relDay(h.date, today)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {adding && (
        <Modal title="Add a holiday" onClose={() => setAdding(false)} footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={save}>Add to calendar</Button></>}>
          <div className="form-grid">
            <Field label="Holiday name" span error={touched && form.name.trim().length < 2 ? 'Give the holiday a name' : ''}><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Founder’s Day" /></Field>
            <Field label="From"><input className="input" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value, endDate: e.target.value > form.endDate ? e.target.value : form.endDate })} /></Field>
            <Field label="To" error={touched && form.endDate < form.date ? 'End date is before the start date' : ''}><input className="input" type="date" value={form.endDate} min={form.date} onChange={e => setForm({ ...form, endDate: e.target.value })} /></Field>
            <Field label="Type" span><select className="select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option>School holiday</option><option>National holiday</option><option>Festival</option><option>School break</option></select></Field>
          </div>
        </Modal>
      )}
    </>
  )
}
