import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  ArrowRight, BookOpen, Briefcase, CalendarHeart, Check, CheckCircle2, ClipboardCheck, ContactRound, FileCheck2, HeartPulse, Hourglass, IndianRupee, Megaphone, MessageSquare,
  PhoneCall, School, Stamp, UserPlus, UserRound, UserRoundPlus, Users, WalletCards, X,
} from 'lucide-react'
import { Button, Card, ChartTip, HBars, Kpi, Meter, Sparkline, axisTick, type Hue } from '../components/ui'
import {
  GRADES, LEAD_STAGES, SCHOOL, SECTIONS, annualFee, dayTotals, feeSummary, fmtLong, fmtShort, greeting, monthName, monthlyCollections, num, pct, relDay,
  riskOf, rupeesShort, schoolDays, timeAgo, todayISO, type Activity, type Tone,
} from '../lib/data'
import { useModules } from '../lib/modules'
import { useStore } from '../lib/store'

const activityIcon: Record<Activity['kind'], ReactNode> = {
  student: <UserRound size={16} />, fee: <IndianRupee size={16} />, attendance: <ClipboardCheck size={16} />,
  message: <MessageSquare size={16} />, admission: <UserPlus size={16} />, exam: <FileCheck2 size={16} />, office: <Stamp size={16} />,
}
const activityTone: Record<Activity['kind'], Tone> = { student: 'accent', fee: 'good', attendance: 'accent', message: 'warn', admission: 'accent', exam: 'good', office: 'accent' }

/** Circular attendance gauge that fills in once on load. */
function Gauge({ value }: { value: number }) {
  const [shown, setShown] = useState(0)
  useEffect(() => { const t = window.setTimeout(() => setShown(value), 80); return () => window.clearTimeout(t) }, [value])
  const r = 56, c = 2 * Math.PI * r
  return (
    <div className="gauge" role="img" aria-label={`Attendance today ${value.toFixed(1)} per cent`}>
      <svg viewBox="0 0 136 136">
        <circle className="track" cx="68" cy="68" r={r} />
        <circle className="value" cx="68" cy="68" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)} />
      </svg>
      <div className="gauge-label"><strong className="num">{value.toFixed(1)}%</strong><span>in school</span></div>
    </div>
  )
}

export function HomePage() {
  const { state, actions } = useStore()
  const modules = useModules()
  const navigate = useNavigate()
  const today = todayISO()
  const has = { attendance: modules.on('attendance'), fees: modules.on('fees'), admissions: modules.on('admissions'), messages: modules.on('communication'), insights: modules.on('insights') }

  const d = useMemo(() => {
    const active = state.students.filter(s => s.status === 'Active')
    const totals = dayTotals(state, today, active)
    const fees = feeSummary(state, today)
    const months = monthlyCollections(state, 6)
    const monthTarget = active.reduce((a, s) => a + annualFee(s.grade), 0) / 12
    const trend = schoolDays(12, today).map(day => ({ label: fmtShort(day), rate: Number(dayTotals(state, day, active).rate.toFixed(1)) }))
    const allKeys = GRADES.flatMap(g => SECTIONS.map(s => `${g}-${s}`))
    const done = new Set(state.submitted[today] ?? [])
    const pending = allKeys.filter(k => !done.has(k))
    const atRisk = active.filter(s => riskOf(s, today).level === 'High').length
    const open = state.leads.filter(l => !l.lost)
    const followUps = open.filter(l => l.followUp && l.followUp <= today).length
    const funnel = LEAD_STAGES.map(stage => ({ label: stage, value: open.filter(l => l.stage === stage).length }))
    const upcoming = state.holidays.filter(h => h.endDate >= today).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 3)
    const staffPresent = state.staff.filter(s => s.status === 'Present').length
    return { active, totals, fees, months, monthTarget, trend, pending, atRisk, followUps, funnel, upcoming, staffPresent, openLeads: open.filter(l => l.stage !== 'Enrolled').length }
  }, [state, today])

  const thisMonth = d.months[d.months.length - 1]
  const yMax = Math.max(1e6, Math.ceil(Math.max(d.monthTarget, ...d.months.map(m => m.collected)) / 1e6) * 1e6)
  const attention: { tone: Tone; icon: ReactNode; title: string; sub: string; cta: string; to: string }[] = []
  if (has.attendance && d.pending.length) attention.push({ tone: 'warn', icon: <ClipboardCheck size={17} />, title: `${d.pending.length} ${d.pending.length === 1 ? 'class has' : 'classes have'} not taken attendance`, sub: d.pending.slice(0, 6).join(', ') + (d.pending.length > 6 ? ` and ${d.pending.length - 6} more` : ''), cta: 'Take attendance', to: '/attendance' })
  if (has.fees && d.fees.overdueCount) attention.push({ tone: 'danger', icon: <IndianRupee size={17} />, title: `${d.fees.overdueCount} families have overdue fees`, sub: `${rupeesShort(d.fees.overdue)} is past its due date. Send a reminder with a payment link.`, cta: 'Send reminders', to: '/fees' })
  if (has.insights && d.atRisk) attention.push({ tone: 'accent', icon: <HeartPulse size={17} />, title: `${d.atRisk} students need extra support`, sub: 'Low attendance, falling marks or long-overdue fees.', cta: 'Review students', to: '/insights' })
  const leaveWaiting = state.leaves.filter(l => l.status === 'Pending').length
  const booksLate = state.issues.filter(i => !i.returnedOn && i.dueOn < today).length
  if (modules.on('hr') && leaveWaiting) attention.push({ tone: 'warn', icon: <Briefcase size={17} />, title: `${leaveWaiting} leave ${leaveWaiting === 1 ? 'request is' : 'requests are'} waiting for your reply`, sub: 'Staff who have asked for leave. Approve or reject in one click.', cta: 'Review leave', to: '/staff-hr' })
  if (modules.on('library') && booksLate) attention.push({ tone: 'accent', icon: <BookOpen size={17} />, title: `${booksLate} library ${booksLate === 1 ? 'book is' : 'books are'} overdue`, sub: 'Past the return date. Send the parents a reminder.', cta: 'Open library', to: '/library' })
  if (has.admissions && d.followUps) attention.push({ tone: 'good', icon: <PhoneCall size={17} />, title: `${d.followUps} admission ${d.followUps === 1 ? 'enquiry needs' : 'enquiries need'} a call back`, sub: 'Parents who are waiting to hear from the school.', cta: 'Open admissions', to: '/admissions' })

  const steps = [
    { label: 'Add your school profile', done: true, to: '/settings' },
    { label: 'Import students and classes', done: true, to: '/students' },
    { label: 'Set up the fee structure', done: true, to: '/fees' },
    { label: 'Take attendance for one class', done: state.setup.attendance, to: '/attendance' },
    { label: 'Record a fee payment', done: state.setup.payment, to: '/fees?collect=1' },
    { label: 'Send a message to parents', done: state.setup.message, to: '/messages' },
    { label: 'Add an admission enquiry', done: state.setup.enquiry, to: '/admissions?new=1' },
  ].filter(step => modules.pathOn(step.to))
  const stepsDone = steps.filter(s => s.done).length
  const showSetup = !state.setup.dismissed && stepsDone < steps.length
  const quick: { icon: ReactNode; title: string; sub: string; to: string; hue: Hue }[] = [
    { icon: <ClipboardCheck size={20} />, title: 'Take attendance', sub: d.pending.length ? `${d.pending.length} classes pending` : 'All classes done', to: '/attendance', hue: 'indigo' },
    { icon: <IndianRupee size={20} />, title: 'Collect a fee', sub: 'Payment and receipt', to: '/fees?collect=1', hue: 'mint' },
    { icon: <UserPlus size={20} />, title: 'New enquiry', sub: `${d.openLeads} in the pipeline`, to: '/admissions?new=1', hue: 'amber' },
    { icon: <MessageSquare size={20} />, title: 'Message parents', sub: 'WhatsApp, SMS or app', to: '/messages', hue: 'pink' },
    { icon: <UserRoundPlus size={20} />, title: 'Add a student', sub: 'New admission form', to: '/students?new=1', hue: 'sky' },
    { icon: <ContactRound size={20} />, title: 'Teachers & staff', sub: `${d.staffPresent} present today`, to: '/teachers', hue: 'violet' },
    { icon: <Users size={20} />, title: 'All students', sub: `${num(d.active.length)} enrolled`, to: '/students', hue: 'teal' },
    { icon: <School size={20} />, title: 'Classes & subjects', sub: `${GRADES.length * SECTIONS.length} classes`, to: '/classes', hue: 'rose' },
  ].filter(q => modules.pathOn(q.to)).slice(0, 4) as { icon: ReactNode; title: string; sub: string; to: string; hue: Hue }[]
  const statTiles = Number(has.fees) * 2 + Number(has.admissions)

  return (
    <>
      <div className="page-head">
        <div><h1>{greeting()}, <span className="grad-text">Administrator</span></h1><p>{fmtLong(today)} · {SCHOOL.name}, {SCHOOL.campus}</p></div>
      </div>

      <section className="brief section" aria-label="Today at a glance">
        <div className="brief-main">
          {has.attendance ? (
            <>
              <Gauge value={d.totals.rate} />
              <div>
                <div className="eyebrow">Today at a glance</div>
                <div className="brief-title">{num(d.totals.present + d.totals.late)} of {num(d.totals.total)} students are in school</div>
                <p className="brief-note"><b>{d.totals.absent}</b> absent and <b>{d.totals.late}</b> came late. {d.pending.length ? <><b>{d.pending.length} classes</b> still have to submit.</> : 'Every class has submitted.'}</p>
              </div>
            </>
          ) : (
            <div>
              <div className="eyebrow">Your school today</div>
              <div className="brief-title">{num(d.active.length)} students across {GRADES.length * SECTIONS.length} classes</div>
              <p className="brief-note"><b>{d.staffPresent}</b> of {state.staff.length} staff are present. Session {SCHOOL.session}.</p>
            </div>
          )}
        </div>
        {statTiles > 0 && <div className="brief-stats" style={{ '--tiles': statTiles } as CSSProperties}>
          {has.fees && <div className="brief-stat">
            <div className="eyebrow">Collected in {monthName(new Date().getMonth())}</div>
            <div className="brief-stat-value num">{rupeesShort(thisMonth.collected)}</div>
            <Meter value={(thisMonth.collected / d.monthTarget) * 100} />
            <p>{pct((thisMonth.collected / d.monthTarget) * 100, 0)} of {rupeesShort(d.monthTarget)} target</p>
            <button className="brief-link" onClick={() => navigate('/fees?collect=1')}>Collect a fee <ArrowRight size={13} /></button>
          </div>}
          {has.fees && <div className="brief-stat">
            <div className="eyebrow">Overdue fees</div>
            <div className="brief-stat-value num">{rupeesShort(d.fees.overdue)}</div>
            <p>From {d.fees.overdueCount} families, past the due date</p>
            <button className="brief-link" onClick={() => navigate('/fees')}>Send reminders <ArrowRight size={13} /></button>
          </div>}
          {has.admissions && <div className="brief-stat">
            <div className="eyebrow">Calls to make</div>
            <div className="brief-stat-value num">{d.followUps}</div>
            <p>Admission enquiries waiting for a call back</p>
            <button className="brief-link" onClick={() => navigate('/admissions')}>Open pipeline <ArrowRight size={13} /></button>
          </div>}
        </div>}
      </section>

      <div className="quick section">
        {quick.map(q => (
          <button key={q.title} className={`quick-item hue-${q.hue}`} onClick={() => navigate(q.to)}>
            <span className="quick-icon">{q.icon}</span>
            <span><strong>{q.title}</strong><span>{q.sub}</span></span>
            <ArrowRight size={16} className="quick-arrow" />
          </button>
        ))}
      </div>

      <div className={`grid section ${showSetup ? 'split' : ''}`}>
        <Card title="Needs your attention" subtitle="The few things worth doing first today" flush>
          {attention.length === 0 ? (
            <div className="empty"><div className="empty-icon"><CheckCircle2 size={22} /></div><h4>You are all caught up</h4><p>Attendance is in, fees are on track and every enquiry has a next step.</p></div>
          ) : (
            <div className="list">
              {attention.map(a => (
                <div className="list-row" key={a.title}>
                  <span className={`list-icon tone-${a.tone}`}>{a.icon}</span>
                  <div className="grow"><div className="list-title">{a.title}</div><div className="list-sub truncate">{a.sub}</div></div>
                  <Button size="sm" onClick={() => navigate(a.to)}>{a.cta}<ArrowRight size={13} /></Button>
                </div>
              ))}
            </div>
          )}
        </Card>
        {showSetup && (
          <Card flush title="Getting started" subtitle={`${stepsDone} of ${steps.length} steps done`} action={<button className="icon-btn sm" onClick={actions.dismissSetup} aria-label="Hide getting started"><X size={15} /></button>}>
            <div style={{ padding: '0 22px 12px' }}><Meter value={(stepsDone / steps.length) * 100} tone="good" thin /></div>
            {steps.filter(s => !s.done).map(s => (
              <button key={s.label} className="check-item" onClick={() => navigate(s.to)}>
                <span className="check-mark"><Check size={12} strokeWidth={3} /></span>
                <span className="list-title grow">{s.label}</span><ArrowRight size={14} className="faint" />
              </button>
            ))}
            <div className="check-item done"><span className="check-mark"><Check size={12} strokeWidth={3} /></span><span className="list-sub">{stepsDone} steps already completed</span></div>
          </Card>
        )}
      </div>

      <div className={`grid ${has.fees ? 'cols-4' : 'cols-2'} section`}>
        <Kpi icon={<Users size={20} />} hue="indigo" label="Students enrolled" value={num(d.active.length)} hint={`of ${num(modules.plan.students)} seats on your ${modules.plan.name} plan`} />
        <Kpi icon={<ContactRound size={20} />} hue="sky" label="Staff present today" value={`${d.staffPresent} / ${state.staff.length}`} hint={`${state.staff.length - d.staffPresent} on leave`} />
        {has.fees && <Kpi icon={<WalletCards size={20} />} hue="mint" label="Fees collected this session" value={rupeesShort(d.fees.paid)} hint={`${pct(d.fees.rate, 0)} of billed`} extra={<Sparkline data={d.months.slice(0, -1).map(m => m.collected)} color="var(--good-solid)" />} />}
        {has.fees && <Kpi icon={<Hourglass size={20} />} hue="amber" label="Fees still pending" value={rupeesShort(d.fees.pending)} hint={`${rupeesShort(d.fees.dueSoon)} not yet due`} />}
      </div>

      {(has.attendance || has.fees) && <div className={`grid ${has.attendance && has.fees ? 'split' : ''} section`}>
        {has.attendance && <Card title="Attendance, last 12 school days" subtitle="Share of enrolled students present or late">
          <div className="chart">
            <ResponsiveContainer>
              <AreaChart data={d.trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs><linearGradient id="home-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--c1)" stopOpacity={0.32} /><stop offset="100%" stopColor="var(--c1)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="label" tick={axisTick} axisLine={{ stroke: 'var(--axis)' }} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis domain={[80, 100]} ticks={[80, 85, 90, 95, 100]} tick={axisTick} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip cursor={{ stroke: 'var(--axis)' }} content={<ChartTip format={v => `${v}%`} />} />
                <Area type="monotone" dataKey="rate" name="Attendance" stroke="var(--c1)" strokeWidth={3} fill="url(#home-area)" dot={false} activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>}
        {has.fees && <Card title="Fee collection by month" subtitle="Payments received, with the monthly target">
          <div className="chart">
            <ResponsiveContainer>
              <BarChart data={d.months} margin={{ top: 8, right: 46, left: -6, bottom: 0 }}>
                <defs><linearGradient id="home-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--c1b)" /><stop offset="100%" stopColor="var(--c1)" /></linearGradient></defs>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="label" tick={axisTick} axisLine={{ stroke: 'var(--axis)' }} tickLine={false} />
                <YAxis domain={[0, yMax]} ticks={[0, yMax / 4, yMax / 2, (yMax * 3) / 4, yMax]} tick={axisTick} axisLine={false} tickLine={false} tickFormatter={v => (v === 0 ? '0' : `${Math.round(Number(v) / 1e5)}L`)} />
                <Tooltip cursor={{ fill: 'var(--surface-3)' }} content={<ChartTip format={v => rupeesShort(v)} />} />
                <ReferenceLine y={d.monthTarget} stroke="var(--c4)" strokeWidth={2} label={{ value: 'Target', position: 'right', fontSize: 12, fill: 'var(--text-3)' }} />
                <Bar dataKey="collected" name="Collected" fill="url(#home-bar)" radius={[7, 7, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>}
      </div>}

      <div className={`grid ${['', 'cols-2', 'cols-3'][Number(has.admissions) + Number(has.messages)]}`}>
        {has.admissions && <Card title="Admissions pipeline" subtitle="Open enquiries by stage" action={<button className="link" onClick={() => navigate('/admissions')}>Open <ArrowRight size={13} /></button>}>
          <HBars rows={d.funnel} />
        </Card>}
        {has.messages && <Card title="Coming up" subtitle="Holidays and notices" flush>
          <div className="list">
            {d.upcoming.map(h => (
              <div className="list-row" key={h.id}>
                <span className="list-icon tone-warn"><CalendarHeart size={16} /></span>
                <div className="grow"><div className="list-title truncate">{h.name}</div><div className="list-sub">{fmtShort(h.date)}{h.endDate !== h.date ? ` – ${fmtShort(h.endDate)}` : ''} · {relDay(h.date, today)}</div></div>
              </div>
            ))}
            {state.announcements.filter(a => a.status === 'Published').slice(0, 2).map(a => (
              <div className="list-row" key={a.id}>
                <span className="list-icon tone-accent"><Megaphone size={16} /></span>
                <div className="grow"><div className="list-title truncate">{a.title}</div><div className="list-sub truncate">{a.audience} · {relDay(a.date, today)}</div></div>
              </div>
            ))}
          </div>
        </Card>}
        <Card title="Recent activity" subtitle="What your team did lately" flush>
          <div className="list">
            {state.activity.slice(0, 5).map(a => (
              <div className="list-row" key={a.id}>
                <span className={`list-icon tone-${activityTone[a.kind]}`}>{activityIcon[a.kind]}</span>
                <div className="grow"><div className="list-title truncate">{a.title}</div><div className="list-sub truncate">{a.detail} · {timeAgo(a.time)}</div></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}
