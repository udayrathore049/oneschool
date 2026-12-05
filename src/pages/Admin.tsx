import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Check, Download, FileSpreadsheet, Minus, RotateCcw } from 'lucide-react'
import { Badge, Button, Card, ChartTip, Field, HBars, Meter, Modal, PageHead, Segmented, Switch, Tabs, axisTick } from '../components/ui'
import {
  GRADES, LEAD_SOURCES, SCHOOL, SECTIONS, UNLIMITED, capText, classKey, downloadCSV, fmtDate, num, outstanding, overdueDays, rupees, todayISO, type Plan,
} from '../lib/data'
import { MODULES, POPULAR_PLAN, YEARLY_MONTHS, useModules, type ModuleId } from '../lib/modules'
import { useStore, useTheme, useToast, type ThemeChoice } from '../lib/store'

/* ================= Reports ================= */
export function ReportsPage() {
  const { state } = useStore()
  const toast = useToast()
  const modules = useModules()
  const today = todayISO()
  const d = useMemo(() => {
    const active = state.students.filter(s => s.status === 'Active')
    const byGrade = GRADES.map(g => {
      const list = active.filter(s => s.grade === g)
      return { label: g, students: list.length, attendance: list.length ? Math.round((list.reduce((a, s) => a + s.attendance, 0) / list.length) * 10) / 10 : 0 }
    })
    const sources = LEAD_SOURCES.map(src => ({ label: src, value: state.leads.filter(l => l.source === src).length })).sort((a, b) => b.value - a.value)
    return { active, byGrade, sources }
  }, [state.students, state.leads])

  const byId = useMemo(() => new Map(state.students.map(s => [s.id, s])), [state.students])
  const reports: { name: string; desc: string; needs?: ModuleId; rows: () => (string | number)[][] }[] = [
    { name: 'Student list', desc: 'Every student with class, parent and phone number', rows: () => [['Admission no.', 'Name', 'Class', 'Roll', 'Parent', 'Phone', 'Status'], ...state.students.map(s => [s.admissionNo, s.name, classKey(s), s.roll, s.guardian, s.phone, s.status])] },
    { name: 'Fee defaulters', needs: 'fees', desc: 'Families with overdue fees, amount and days late', rows: () => [['Name', 'Class', 'Parent', 'Phone', 'Pending', 'Days late'], ...d.active.filter(s => overdueDays(s, today) > 0).map(s => [s.name, classKey(s), s.guardian, s.phone, outstanding(s), overdueDays(s, today)])] },
    { name: 'Attendance by class', needs: 'attendance', desc: 'Average attendance for each class this term', rows: () => [['Class', 'Students', 'Average attendance %'], ...GRADES.flatMap(g => SECTIONS.map(sec => { const l = d.active.filter(s => s.grade === g && s.section === sec); return [`${g}-${sec}`, l.length, l.length ? (l.reduce((a, s) => a + s.attendance, 0) / l.length).toFixed(1) : 0] }))] },
    { name: 'Payments this month', needs: 'fees', desc: 'All receipts recorded in the current month', rows: () => [['Receipt', 'Date', 'Student', 'Mode', 'Amount'], ...state.payments.filter(p => p.date.startsWith(today.slice(0, 7))).map(p => [p.receiptNo, p.date, byId.get(p.studentId)?.name ?? '', p.mode, p.amount])] },
    { name: 'Admission enquiries', needs: 'admissions', desc: 'Every enquiry with its stage and source', rows: () => [['Child', 'Class', 'Parent', 'Phone', 'Source', 'Stage', 'Enquired on'], ...state.leads.map(l => [l.child, l.grade, l.guardian, l.phone, l.source, l.lost ? 'Not joining' : l.stage, l.createdOn])] },
  ]
  const chart = (key: 'students' | 'attendance', name: string, format: (v: number) => string, domain?: [number, number]) => (
    <div className="chart short">
      <ResponsiveContainer>
        <BarChart data={d.byGrade} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="label" tick={axisTick} axisLine={{ stroke: 'var(--axis)' }} tickLine={false} />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} domain={domain} />
          <Tooltip cursor={{ fill: 'var(--surface-3)' }} content={<ChartTip format={format} />} labelFormatter={l => `Class ${l}`} />
          <defs><linearGradient id={`rep-${key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--c1b)" /><stop offset="100%" stopColor="var(--c1)" /></linearGradient></defs>
          <Bar dataKey={key} name={name} fill={`url(#rep-${key})`} radius={[7, 7, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )

  return (
    <>
      <PageHead title="Reports" subtitle="Ready-made reports you can download and open in Excel. No setup needed." />
      <div className={`grid ${modules.on('admissions') ? 'split' : ''} section`}>
        <Card flush title="Download a report" subtitle="Each one downloads as a spreadsheet (CSV) file">
          <div className="list" style={{ borderTop: '1px solid var(--border)' }}>
            {reports.filter(r => !r.needs || modules.on(r.needs)).map(r => (
              <div className="list-row" key={r.name}>
                <span className="list-icon tone-accent"><FileSpreadsheet size={16} /></span>
                <div className="grow"><div className="list-title">{r.name}</div><div className="list-sub truncate">{r.desc}</div></div>
                <Button size="sm" icon={<Download size={14} />} onClick={() => { const rows = r.rows(); downloadCSV(`${r.name.toLowerCase().replace(/\s+/g, '-')}.csv`, rows); toast(`${r.name} downloaded (${num(rows.length - 1)} rows)`) }}>Download</Button>
              </div>
            ))}
          </div>
        </Card>
        {modules.on('admissions') && <Card title="Where enquiries come from" subtitle="All admission enquiries this season">
          <HBars rows={d.sources} />
        </Card>}
      </div>
      <div className={`grid ${modules.on('attendance') ? 'cols-2' : ''}`}>
        <Card title="Students in each class" subtitle="Active students, both sections together">{chart('students', 'Students', v => String(v))}</Card>
        {modules.on('attendance') && <Card title="Attendance in each class" subtitle="Average for this term, per cent">{chart('attendance', 'Attendance', v => `${v}%`, [0, 100])}</Card>}
      </div>
    </>
  )
}

/* ================= Settings ================= */
const ROLES = ['Owner', 'Principal', 'Teacher', 'Accountant', 'Front office']
const PERMS: [string, boolean[]][] = [
  ['See student records', [true, true, true, true, true]], ['Take attendance', [true, true, true, false, false]], ['Enter exam marks', [true, true, true, false, false]],
  ['Collect fees and print receipts', [true, false, false, true, true]], ['Send messages to parents', [true, true, true, true, true]], ['Manage admissions', [true, true, false, false, true]],
  ['Download reports', [true, true, false, true, false]], ['Change school settings and plan', [true, false, false, false, false]],
]
const ALERTS = [
  ['Tell parents when their child is absent', 'An SMS goes out as soon as attendance is saved', true],
  ['Fee reminder 3 days before the due date', 'With a link to pay online', true],
  ['Weekly progress summary for parents', 'Attendance and marks, every Saturday', false],
  ['Bus is near the stop', 'App notification 5 minutes before pick-up', true],
  ['Daily summary for the principal', 'Attendance, collections and enquiries at 4 pm', true],
] as const

export function SettingsPage() {
  const { actions } = useStore()
  const { choice, setChoice } = useTheme()
  const toast = useToast()
  const [tab, setTab] = useState<'profile' | 'roles' | 'alerts' | 'display'>('profile')
  const [alerts, setAlerts] = useState<boolean[]>(ALERTS.map(a => a[2]))
  const [confirm, setConfirm] = useState(false)
  const label = { light: 'Light', dark: 'Dark', system: 'Match my device' } as const
  const fromLabel = (v: string) => (Object.keys(label) as ThemeChoice[]).find(k => label[k] === v) ?? 'light'

  return (
    <>
      <PageHead title="Settings" subtitle="School details, who can do what, and automatic alerts." />
      <div className="card">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'profile', label: 'School profile' }, { id: 'roles', label: 'Roles & permissions' }, { id: 'alerts', label: 'Automatic alerts' }, { id: 'display', label: 'Display & demo data' }]} />
        {tab === 'profile' && (
          <div className="card-body" style={{ maxWidth: 720 }}>
            <div className="form-grid">
              <Field label="School name" span><input className="input" defaultValue={SCHOOL.name} /></Field>
              <Field label="Campus"><input className="input" defaultValue={SCHOOL.campus} /></Field>
              <Field label="City"><input className="input" defaultValue={SCHOOL.city} /></Field>
              <Field label="Board"><select className="select" defaultValue="CBSE"><option>CBSE</option><option>ICSE</option><option>State board</option><option>IB</option><option>Cambridge</option></select></Field>
              <Field label="Current session"><input className="input" defaultValue={SCHOOL.session} disabled /></Field>
              <Field label="Office phone"><input className="input" defaultValue="+91 11 4055 0100" /></Field>
              <Field label="Office email"><input className="input" defaultValue="office@dps-demo.example.com" /></Field>
            </div>
            <div style={{ marginTop: 20 }}><Button variant="primary" onClick={() => toast('School profile saved')}>Save changes</Button></div>
          </div>
        )}
        {tab === 'roles' && (
          <div className="table-wrap">
            <table className="table matrix">
              <thead><tr><th>What they can do</th>{ROLES.map(r => <th key={r}>{r}</th>)}</tr></thead>
              <tbody>{PERMS.map(([perm, allowed]) => (
                <tr key={perm}><td className="strong">{perm}</td>{allowed.map((ok, i) => <td key={i} aria-label={ok ? 'Allowed' : 'Not allowed'}>{ok ? <Check size={16} style={{ color: 'var(--good)' }} /> : <Minus size={16} className="faint" />}</td>)}</tr>
              ))}</tbody>
            </table>
            <div className="card-body small muted" style={{ borderTop: '1px solid var(--border)' }}>Each staff member only sees the parts of SchoolOS their role allows. Every change is recorded in the audit log.</div>
          </div>
        )}
        {tab === 'alerts' && (
          <div className="list">
            {ALERTS.map(([title, sub], i) => (
              <div className="list-row" key={title} style={{ paddingTop: 16, paddingBottom: 16 }}>
                <div className="grow"><div className="list-title">{title}</div><div className="list-sub">{sub}</div></div>
                <Switch label={title} checked={alerts[i]} onChange={v => { setAlerts(a => a.map((x, j) => (j === i ? v : x))); toast(`${title}: ${v ? 'turned on' : 'turned off'}`, { tone: v ? 'good' : 'warn' }) }} />
              </div>
            ))}
          </div>
        )}
        {tab === 'display' && (
          <div className="list">
            <div className="list-row" style={{ paddingTop: 16, paddingBottom: 16 }}>
              <div className="grow"><div className="list-title">Appearance</div><div className="list-sub">Dark mode is easier on the eyes in the evening</div></div>
              <Segmented label="Appearance" options={Object.values(label)} value={label[choice]} onChange={v => setChoice(fromLabel(v))} />
            </div>
            <div className="list-row" style={{ paddingTop: 16, paddingBottom: 16 }}>
              <div className="grow"><div className="list-title">Reset demo data</div><div className="list-sub">Undo everything you changed and start again with fresh sample data</div></div>
              <Button icon={<RotateCcw size={14} />} onClick={() => setConfirm(true)}>Reset</Button>
            </div>
          </div>
        )}
      </div>
      {confirm && (
        <Modal title="Reset the demo data?" description="Payments, attendance, enquiries and messages you added will be removed. This cannot be undone." onClose={() => setConfirm(false)}
          footer={<><Button onClick={() => setConfirm(false)}>Keep my changes</Button><Button variant="danger" onClick={() => { actions.resetDemo(); setConfirm(false); toast('Demo data reset to a fresh start') }}>Reset demo data</Button></>}>
          <p className="muted">This only affects the sample data stored in this browser.</p>
        </Modal>
      )}
    </>
  )
}

/* ================= Plan & billing: one fixed price per school, by plan ================= */
export function BillingPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const modules = useModules()
  const { plan, client, plans } = modules
  const [cycle, setCycle] = useState<'Monthly' | 'Yearly'>('Monthly')
  const active = state.students.filter(s => s.status === 'Active').length
  const price = plan.custom ? client.price ?? 0 : plan.monthly
  const wants = client.requestedPlan ? plans.find(p => p.id === client.requestedPlan) : undefined
  const usage = [
    { label: 'Students', used: active, limit: plan.students },
    { label: 'Staff logins', used: state.staff.length, limit: plan.staff },
    { label: 'SMS and WhatsApp credits this month', used: 3412 + state.broadcasts.length * 40, limit: plan.credits },
  ]
  const ask = (p: Plan) => {
    modules.requestPlan(p.id)
    toast(p.custom ? 'Thank you. The SchoolOS team will call you about the Enterprise plan.' : `Request sent. The SchoolOS team will move your school to the ${p.name} plan.`)
  }
  const cell = (ok: boolean) => (ok ? <Check size={16} style={{ color: 'var(--good)' }} aria-label="Included" /> : <Minus size={16} className="faint" aria-label="Not included" />)

  return (
    <>
      <PageHead title="Plan & billing" subtitle="One fixed price for the whole school. You are never charged per student.">
        <Segmented label="Pay" options={['Monthly', 'Yearly'] as const} value={cycle} onChange={setCycle} />
      </PageHead>
      {wants && (
        <div className="banner tone-accent section" style={{ flexWrap: 'wrap' }}>
          <span className="grow">You asked to move to the <b>{wants.name}</b> plan. The SchoolOS team will confirm it soon.</span>
          <Button size="sm" onClick={() => { actions.updateClient(client.id, { requestedPlan: undefined }); toast('Request cancelled', { tone: 'warn' }) }}>Cancel request</Button>
        </div>
      )}

      <div className="grid cols-4 section">
        {plans.map((p, i) => {
          const current = p.id === plan.id
          const popular = p.id === POPULAR_PLAN
          const prev = plans[i - 1]
          const added = MODULES.filter(m => p.modules.includes(m.id) && !(prev && prev.modules.includes(m.id)))
          const asked = client.requestedPlan === p.id
          const tooSmall = active > p.students
          return (
            <div key={p.id} className={`card plan${current ? ' current' : ''}${popular ? ' best' : ''}`}>
              <span className={`ribbon inline${current || popular ? '' : ' ghost'}`}>{current ? 'Your plan' : popular ? 'Most popular' : 'Plan'}</span>
              <div><h3 className="card-title" style={{ fontSize: 18 }}>{p.name}</h3><div className="small faint" style={{ marginTop: 3 }}>{p.tagline}</div></div>
              <div>
                {p.custom
                  ? <><span className="plan-price">Custom price</span><div className="small faint">Made for your group of schools</div></>
                  : <><span className="plan-price num">{rupees(cycle === 'Yearly' ? p.monthly * YEARLY_MONTHS : p.monthly)}</span> <small className="faint">{cycle === 'Yearly' ? 'a year' : 'a month'}</small>
                    <div className="small faint">{cycle === 'Yearly' ? `2 months free. You save ${rupees(p.monthly * (12 - YEARLY_MONTHS))}.` : 'For the whole school'}</div></>}
              </div>
              <ul>
                <li><Check size={14} />{p.students >= UNLIMITED ? 'Unlimited students' : `Up to ${num(p.students)} students`}</li>
                <li><Check size={14} />{p.staff >= UNLIMITED ? 'Unlimited staff logins' : `${num(p.staff)} staff logins`}</li>
                <li><Check size={14} />{p.credits >= UNLIMITED ? 'Unlimited SMS and WhatsApp' : `${num(p.credits)} SMS and WhatsApp credits`}</li>
                <li className="plan-sub">{prev ? `Everything in ${prev.name}${added.length || p.extras.length ? ', plus:' : ''}` : 'School basics, plus:'}</li>
                {added.map(m => <li key={m.id}><Check size={14} />{m.name}</li>)}
                {p.extras.map(x => <li key={x}><Check size={14} />{x}</li>)}
              </ul>
              <Button variant={popular ? 'primary' : 'secondary'} block disabled={current || asked || tooSmall} onClick={() => ask(p)}>
                {current ? 'Your current plan' : asked ? 'Request sent' : tooSmall ? `Too small for ${num(active)} students` : p.custom ? 'Talk to us' : `Move to ${p.name}`}
              </Button>
            </div>
          )
        })}
      </div>

      <div className="grid split">
        <Card flush title="Compare the plans" subtitle="What each plan includes">
          <div className="table-wrap" style={{ borderTop: '1px solid var(--border)' }}>
            <table className="table matrix">
              <thead><tr><th>What you get</th>{plans.map(p => <th key={p.id}>{p.name}{p.id === plan.id && <div className="grad-text" style={{ fontSize: 10 }}>Your plan</div>}</th>)}</tr></thead>
              <tbody>
                <tr><td className="strong">Price per month</td>{plans.map(p => <td key={p.id}><b className="num strong">{p.custom ? 'Custom' : rupees(p.monthly)}</b></td>)}</tr>
                <tr><td className="strong">Students</td>{plans.map(p => <td key={p.id}><span className="num">{capText(p.students)}</span></td>)}</tr>
                <tr><td className="strong">Staff logins</td>{plans.map(p => <td key={p.id}><span className="num">{capText(p.staff)}</span></td>)}</tr>
                <tr><td className="strong">SMS and WhatsApp credits</td>{plans.map(p => <td key={p.id}><span className="num">{capText(p.credits)}</span></td>)}</tr>
                <tr><td className="strong">School basics<div className="small faint" style={{ fontWeight: 400 }}>Students, staff, classes, settings</div></td>{plans.map(p => <td key={p.id}>{cell(true)}</td>)}</tr>
                {MODULES.map(m => <tr key={m.id}><td className="strong">{m.name}</td>{plans.map(p => <td key={p.id}>{cell(p.modules.includes(m.id))}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="stack" style={{ alignContent: 'start' }}>
          <Card title="Your bill" subtitle={`${plan.name} plan · next bill on ${fmtDate(client.renewsOn)}`}>
            <div><span className="kpi-value num" style={{ fontSize: 34 }}>{rupees(price)}</span> <span className="muted">a month</span></div>
            <p className="small muted" style={{ marginTop: 6 }}>The same amount every month. New students and staff cost nothing extra while you stay inside your plan.</p>
            <hr className="divider" style={{ margin: '16px 0' }} />
            <div className="small strong" style={{ marginBottom: 8 }}>Recent invoices</div>
            {[1, 2, 3].map(m => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - m); return (
              <div className="row-between small" key={m} style={{ padding: '6px 0' }}>
                <span>{new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(d)}</span>
                <span className="row"><span className="num strong">{rupees(price)}</span><Badge tone="good">Paid</Badge></span>
              </div>
            ) })}
          </Card>
          <Card title="What you are using" subtitle={`Against the limits of the ${plan.name} plan`}>
            <div className="stack">
              {usage.map(u => { const p = u.limit >= UNLIMITED ? 0 : (u.used / u.limit) * 100; return (
                <div key={u.label}>
                  <div className="row-between small" style={{ marginBottom: 6 }}><span className="strong">{u.label}</span><span className="num muted">{num(u.used)} of {capText(u.limit).toLowerCase()}</span></div>
                  <Meter value={u.limit >= UNLIMITED ? 4 : p} tone={p >= 100 ? 'danger' : p >= 85 ? 'warn' : undefined} />
                </div>
              ) })}
            </div>
            {usage.some(u => u.used > u.limit) && <div className="banner tone-warn" style={{ marginTop: 16 }}>You have gone past a limit of your plan. Move to a bigger plan so nothing gets blocked.</div>}
          </Card>
        </div>
      </div>
    </>
  )
}
