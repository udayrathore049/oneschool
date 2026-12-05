import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronRight, Download, IndianRupee, MessageSquare, Phone, Plus, Smartphone, Users, X } from 'lucide-react'
import { Avatar, Badge, Button, Drawer, Empty, Field, HBars, Meter, Modal, PageHead, Pager, SearchInput, Sparkline, Tabs } from '../components/ui'
import {
  GRADES, SECTIONS, classKey, downloadCSV, feeStatus, feeTone, fmtDate, hash01, markFor, outstanding, overdueDays, riskOf, riskTone, rupees,
  schoolDays, subjectsFor, todayISO, type Student,
} from '../lib/data'
import { useModules } from '../lib/modules'
import { useStore, useToast, type NewStudent } from '../lib/store'

const PER = 12

export function StudentsPage() {
  const { state } = useStore()
  const [params, setParams] = useSearchParams()
  const today = todayISO()
  const [q, setQ] = useState('')
  const [grade, setGrade] = useState('All classes')
  const [section, setSection] = useState('All sections')
  const [fee, setFee] = useState('Any fee status')
  const [flag, setFlag] = useState('Everyone')
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const modules = useModules()
  const has = { attendance: modules.on('attendance'), fees: modules.on('fees'), insights: modules.on('insights') }

  useEffect(() => { if (params.get('new')) { setAdding(true); setParams({}, { replace: true }) } }, [params, setParams])
  const selected = state.students.find(s => s.id === params.get('id'))

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return state.students.filter(s => {
      if (grade !== 'All classes' && s.grade !== grade) return false
      if (section !== 'All sections' && s.section !== section) return false
      if (fee !== 'Any fee status' && feeStatus(s, today) !== fee) return false
      if (flag === 'Needs support' && riskOf(s, today).level === 'Low') return false
      if (flag === 'Inactive' && s.status !== 'Inactive') return false
      if (needle && !`${s.name} ${s.admissionNo} ${s.guardian} ${s.phone}`.toLowerCase().includes(needle)) return false
      return true
    })
  }, [state.students, q, grade, section, fee, flag, today])
  useEffect(() => { setPage(1) }, [q, grade, section, fee, flag])

  const pages = Math.max(1, Math.ceil(rows.length / PER))
  const visible = rows.slice((page - 1) * PER, page * PER)
  const filtered = q || grade !== 'All classes' || section !== 'All sections' || fee !== 'Any fee status' || flag !== 'Everyone'
  const clear = () => { setQ(''); setGrade('All classes'); setSection('All sections'); setFee('Any fee status'); setFlag('Everyone') }
  const exportCsv = () => downloadCSV('students.csv', [
    ['Admission no.', 'Name', 'Class', 'Roll', 'Parent', 'Phone', 'Attendance %', 'Fee pending', 'Status'],
    ...rows.map(s => [s.admissionNo, s.name, classKey(s), s.roll, s.guardian, s.phone, s.attendance, outstanding(s), s.status]),
  ])

  return (
    <>
      <PageHead title="Students" subtitle={`${state.students.filter(s => s.status === 'Active').length} enrolled across ${GRADES.length * SECTIONS.length} classes. Click a student to see everything about them.`}>
        <Button icon={<Download size={15} />} onClick={exportCsv}>Export</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Add student</Button>
      </PageHead>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Search by name, admission no. or parent" />
          <select className="select auto" value={grade} onChange={e => setGrade(e.target.value)} aria-label="Class"><option>All classes</option>{GRADES.map(g => <option key={g} value={g}>Class {g}</option>)}</select>
          <select className="select auto" value={section} onChange={e => setSection(e.target.value)} aria-label="Section"><option>All sections</option>{SECTIONS.map(s => <option key={s}>{s}</option>)}</select>
          {has.fees && <select className="select auto" value={fee} onChange={e => setFee(e.target.value)} aria-label="Fee status"><option>Any fee status</option><option>Paid</option><option>Due soon</option><option>Overdue</option></select>}
          <select className="select auto" value={flag} onChange={e => setFlag(e.target.value)} aria-label="Show"><option>Everyone</option>{has.insights && <option>Needs support</option>}<option>Inactive</option></select>
          {filtered && <Button variant="ghost" size="sm" icon={<X size={14} />} onClick={clear}>Clear filters</Button>}
        </div>
        {visible.length === 0 ? (
          <Empty icon={<Users size={20} />} title="No students match these filters" body="Try a different name or remove a filter to see more students." action={<Button onClick={clear}>Clear filters</Button>} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Student</th><th>Class</th><th className="hide-sm">Parent</th>{has.attendance && <th>Attendance</th>}{has.fees && <th>Fees</th>}{has.insights && <th className="hide-sm">Support</th>}<th aria-label="Open" /></tr></thead>
              <tbody>
                {visible.map(s => {
                  const fs = feeStatus(s, today)
                  const risk = riskOf(s, today)
                  return (
                    <tr key={s.id} className="clickable" onClick={() => setParams({ id: s.id })}>
                      <td><div className="who"><Avatar name={s.name} /><div><div className="who-name">{s.name}</div><div className="who-sub num">{s.admissionNo}</div></div></div></td>
                      <td><span className="strong">{classKey(s)}</span> <span className="faint num">· Roll {s.roll}</span></td>
                      <td className="hide-sm"><div>{s.guardian}</div><div className="who-sub num">{s.phone}</div></td>
                      {has.attendance && <td style={{ minWidth: 120 }}><div className="row"><span className="num strong" style={{ width: 38 }}>{Math.round(s.attendance)}%</span><div className="grow"><Meter value={s.attendance} thin tone={s.attendance < 75 ? 'danger' : s.attendance < 85 ? 'warn' : 'good'} /></div></div></td>}
                      {has.fees && <td><Badge tone={feeTone(fs)} dot>{fs === 'Paid' ? 'Paid' : `${rupees(outstanding(s))} ${fs === 'Overdue' ? 'overdue' : 'due'}`}</Badge></td>}
                      {has.insights && <td className="hide-sm">{risk.level === 'Low' ? <span className="faint">—</span> : <Badge tone={riskTone(risk.level)}>{risk.level === 'High' ? 'Needs support' : 'Watch'}</Badge>}</td>}
                      <td style={{ width: 36 }}><ChevronRight size={16} className="faint" /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <Pager page={page} pages={pages} total={rows.length} per={PER} onPage={setPage} />}
      </div>

      {selected && <StudentDrawer student={selected} onClose={() => setParams({})} />}
      {adding && <AddStudentModal onClose={() => setAdding(false)} onCreated={id => { setAdding(false); setParams({ id }) }} />}
    </>
  )
}

function StudentDrawer({ student: s, onClose }: { student: Student; onClose: () => void }) {
  const { state } = useStore()
  const modules = useModules()
  const navigate = useNavigate()
  const today = todayISO()
  const [tab, setTab] = useState<'overview' | 'fees' | 'attendance' | 'marks'>('overview')
  const tabs = [
    { id: 'overview' as const, label: 'Overview' },
    ...(modules.on('fees') ? [{ id: 'fees' as const, label: 'Fees' }] : []),
    ...(modules.on('attendance') ? [{ id: 'attendance' as const, label: 'Attendance' }] : []),
    ...(modules.on('exams') ? [{ id: 'marks' as const, label: 'Marks' }] : []),
  ]
  const fs = feeStatus(s, today)
  const risk = riskOf(s, today)
  const due = outstanding(s)
  const payments = state.payments.filter(p => p.studentId === s.id)
  const days = schoolDays(30, today)
  const subjects = subjectsFor(s.grade).slice(0, 5).map(sub => ({ label: sub, value: s.score ? Math.max(20, Math.min(100, Math.round(s.score + (hash01(s.id + sub) - 0.5) * 22))) : 0 }))

  return (
    <Drawer onClose={onClose} label={`${s.name} profile`}>
      <div className="drawer-head">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div className="who">
            <Avatar name={s.name} size="lg" />
            <div><h3 style={{ fontSize: 18, fontWeight: 650, letterSpacing: '-.01em' }}>{s.name}</h3><div className="who-sub">Class {classKey(s)} · Roll {s.roll} · <span className="num">{s.admissionNo}</span></div></div>
          </div>
          <button className="icon-btn sm" onClick={onClose} aria-label="Close profile"><X size={16} /></button>
        </div>
        <div className="row wrap" style={{ marginTop: 14 }}>
          <Badge tone={s.status === 'Active' ? 'good' : 'neutral'} dot>{s.status}</Badge>
          {modules.on('fees') && <Badge tone={feeTone(fs)}>{fs === 'Paid' ? 'Fees paid' : `${rupees(due)} ${fs === 'Overdue' ? `overdue ${overdueDays(s, today)} days` : `due ${fmtDate(s.dueDate)}`}`}</Badge>}
          {modules.on('insights') && risk.level !== 'Low' && <Badge tone={riskTone(risk.level)}>{risk.level === 'High' ? 'Needs support' : 'Watch'}</Badge>}
        </div>
        <div className="row wrap" style={{ marginTop: 14 }}>
          {modules.on('fees') && due > 0 && <Button variant="primary" size="sm" icon={<IndianRupee size={14} />} onClick={() => navigate(`/fees?collect=${s.id}`)}>Collect fee</Button>}
          {modules.on('communication') && <Button size="sm" icon={<MessageSquare size={14} />} onClick={() => navigate(`/messages?student=${s.id}`)}>Message parent</Button>}
          <a className="btn btn-sm" href={`tel:+91${s.phone.replace(/\s/g, '')}`}><Phone size={14} />Call {s.relation.toLowerCase()}</a>
          {modules.on('parentapp') && s.status === 'Active' && <Button size="sm" icon={<Smartphone size={14} />} onClick={() => navigate(`/parent-app?student=${s.id}`)}>See parent app</Button>}
        </div>
      </div>
      {tabs.length > 1 && <Tabs value={tab} onChange={setTab} tabs={tabs} />}
      <div className="drawer-body">
        {tab === 'overview' && (
          <div className="card-body stack">
            {modules.on('insights') && risk.reasons.length > 0 && (
              <div className={`banner tone-${riskTone(risk.level)}`} style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 4 }}>
                <strong>Why this student is flagged</strong>
                {risk.reasons.map(r => <span key={r}>• {r}</span>)}
              </div>
            )}
            <dl className="kv">
              <dt>{s.relation}</dt><dd>{s.guardian}</dd>
              <dt>Phone</dt><dd className="num">+91 {s.phone}</dd>
              <dt>Email</dt><dd>{s.email || 'Not added yet'}</dd>
              <dt>Date of birth</dt><dd>{fmtDate(s.dob)}</dd>
              <dt>Blood group</dt><dd>{s.bloodGroup}</dd>
              <dt>Address</dt><dd>{s.address}</dd>
              {modules.on('transport') && <><dt>School bus</dt><dd>{s.route ?? 'Does not use the bus'}</dd></>}
              <dt>Joined</dt><dd>{fmtDate(s.joinedOn)}</dd>
            </dl>
          </div>
        )}
        {tab === 'fees' && (
          <>
            <div className="card-body stack">
              <div className="row-between"><div><div className="small faint">Paid so far</div><div className="kpi-value num">{rupees(Math.min(s.feePaid, s.feeTotal))}</div></div><div style={{ textAlign: 'right' }}><div className="small faint">Billed this session</div><div className="strong num">{rupees(s.feeTotal)}</div></div></div>
              <Meter value={(s.feePaid / Math.max(1, s.feeTotal)) * 100} tone={fs === 'Overdue' ? 'danger' : fs === 'Paid' ? 'good' : undefined} />
              <div className="small muted">{due > 0 ? <>Pending <b className="strong num">{rupees(due)}</b>, due on {fmtDate(s.dueDate)}.</> : 'Nothing pending. All installments are paid.'}</div>
            </div>
            <hr className="divider" />
            {payments.length === 0 ? <Empty icon={<IndianRupee size={20} />} title="No payments yet" body="Payments you record for this student will show up here with their receipts." /> : (
              <table className="table">
                <thead><tr><th>Receipt</th><th>Date</th><th>Mode</th><th className="num">Amount</th></tr></thead>
                <tbody>{payments.map(p => <tr key={p.id}><td><span className="num strong">{p.receiptNo}</span></td><td>{fmtDate(p.date)}</td><td>{p.mode}</td><td className="num">{rupees(p.amount)}</td></tr>)}</tbody>
              </table>
            )}
          </>
        )}
        {tab === 'attendance' && (
          <div className="card-body stack">
            <div className="row-between"><div><div className="small faint">This term</div><div className="kpi-value num">{Math.round(s.attendance)}%</div></div><div style={{ textAlign: 'right' }}><div className="small faint" style={{ marginBottom: 4 }}>Last 8 weeks</div><Sparkline data={s.attendanceTrend} width={130} height={34} color={s.attendance < 75 ? 'var(--danger-solid)' : 'var(--accent)'} /></div></div>
            <div>
              <div className="small strong" style={{ marginBottom: 8 }}>Last 30 school days</div>
              <div className="heat">{days.map(d => { const m = markFor(state, s, d); return <i key={d} className={m} title={`${fmtDate(d)}: ${m === 'P' ? 'Present' : m === 'A' ? 'Absent' : 'Late'}`} /> })}</div>
              <div className="legend" style={{ marginTop: 12 }}><span><i style={{ background: 'var(--good-solid)' }} />Present</span><span><i style={{ background: 'var(--warn-solid)' }} />Late</span><span><i style={{ background: 'var(--danger-solid)' }} />Absent</span></div>
            </div>
            <div className="small muted">The school minimum is 75%. Parents get an automatic alert when a child drops below it.</div>
          </div>
        )}
        {tab === 'marks' && (
          <div className="card-body stack">
            {s.score === 0 ? <Empty icon={<Users size={20} />} title="No exam results yet" body="Marks will appear here after the first exam is published." /> : (
              <>
                <div className="row-between">
                  <div><div className="small faint">Last exam</div><div className="kpi-value num">{s.score}%</div></div>
                  <Badge tone={s.score - s.prevScore >= 0 ? 'good' : s.prevScore - s.score >= 10 ? 'danger' : 'warn'}>{s.score - s.prevScore >= 0 ? '+' : '−'}{Math.abs(s.score - s.prevScore)} points vs previous exam</Badge>
                </div>
                <div><div className="small strong" style={{ marginBottom: 4 }}>By subject</div><HBars rows={subjects} format={v => `${v}%`} /></div>
              </>
            )}
          </div>
        )}
      </div>
    </Drawer>
  )
}

function AddStudentModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { actions } = useStore()
  const toast = useToast()
  const [form, setForm] = useState<NewStudent>({ name: '', gender: 'F', grade: 'I', section: 'A', guardian: '', relation: 'Father', phone: '', email: '', dob: '' })
  const [touched, setTouched] = useState(false)
  const set = <K extends keyof NewStudent>(k: K, v: NewStudent[K]) => setForm(f => ({ ...f, [k]: v }))
  const digits = form.phone.replace(/\D/g, '')
  const errors = {
    name: form.name.trim().length < 3 ? 'Enter the student’s full name' : '',
    guardian: form.guardian.trim().length < 3 ? 'Enter the parent or guardian’s name' : '',
    phone: digits.length !== 10 ? 'Enter a 10-digit mobile number' : '',
    dob: !form.dob ? 'Choose the date of birth' : '',
  }
  const invalid = Object.values(errors).some(Boolean)
  const submit = () => {
    setTouched(true)
    if (invalid) return
    const s = actions.addStudent({ ...form, name: form.name.trim(), guardian: form.guardian.trim(), phone: `${digits.slice(0, 5)} ${digits.slice(5)}` })
    toast(`${s.name} added to Class ${classKey(s)}`)
    onCreated(s.id)
  }
  const err = (k: keyof typeof errors) => (touched ? errors[k] : '')

  return (
    <Modal title="Add a student" description="Only the basics are needed now. You can fill in the rest later." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Add student</Button></>}>
      <div className="form-grid">
        <Field label="Student’s full name" error={err('name')} span><input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Ananya Sharma" /></Field>
        <Field label="Class"><select className="select" value={form.grade} onChange={e => set('grade', e.target.value)}>{GRADES.map(g => <option key={g} value={g}>Class {g}</option>)}</select></Field>
        <Field label="Section"><select className="select" value={form.section} onChange={e => set('section', e.target.value)}>{SECTIONS.map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Gender"><select className="select" value={form.gender} onChange={e => set('gender', e.target.value as 'M' | 'F')}><option value="F">Girl</option><option value="M">Boy</option></select></Field>
        <Field label="Date of birth" error={err('dob')}><input className="input" type="date" value={form.dob} max={todayISO()} onChange={e => set('dob', e.target.value)} /></Field>
        <Field label="Parent or guardian" error={err('guardian')}><input className="input" value={form.guardian} onChange={e => set('guardian', e.target.value)} placeholder="e.g. Rajesh Sharma" /></Field>
        <Field label="Relation"><select className="select" value={form.relation} onChange={e => set('relation', e.target.value)}><option>Father</option><option>Mother</option><option>Guardian</option></select></Field>
        <Field label="Mobile number" error={err('phone')} hint="Fee reminders and alerts go to this number"><input className="input" inputMode="numeric" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="98765 43210" /></Field>
        <Field label="Email (optional)"><input className="input" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="parent@example.com" /></Field>
      </div>
    </Modal>
  )
}
