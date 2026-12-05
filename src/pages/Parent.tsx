/* Parent app: what a parent sees on their phone.
   The school previews it at /parent-app. /parent shows the same app on its own, the way a parent opens it. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, Award, BookOpen, Bus, CalendarCheck, CalendarHeart, Check, ChevronRight, CircleCheck, Clock, ExternalLink, House, IndianRupee, Megaphone, Moon, NotebookPen, Phone, Receipt,
  Send, Smartphone, Sun, UserRoundCheck, UserRoundX, Users, Wallet, X,
} from 'lucide-react'
import { Badge, Button, Card, Empty, Kpi, Meter, PageHead, type Hue } from '../components/ui'
import {
  SCHOOL, classKey, diffDays, fmtDate, fmtShort, hash01, initials, markFor, num, outstanding, overdueDays, parseISO, relDay, rupees, schoolDays, todayISO,
  type AppState, type AttStatus, type Homework, type Payment, type Student, type Tone,
} from '../lib/data'
import { MODULES, useModules, type ModuleId } from '../lib/modules'
import { useStore, useTheme, useToast } from '../lib/store'
import { StudentPick } from './Office'

type TabId = 'home' | 'homework' | 'fees' | 'attendance' | 'notices'
/** Marks a payment as made by a parent, so the school can see how much comes in through the app. */
const APP_PAYMENT = 'Paid from the parent app'
const ONLINE_MODES = [{ mode: 'UPI', label: 'UPI' }, { mode: 'Card', label: 'Card' }, { mode: 'Bank transfer', label: 'Net banking' }] as const
const LEAVE_REASONS = ['Not feeling well', 'Family function', 'Travelling', 'Other'] as const
const MARK_WORD: Record<AttStatus, string> = { P: 'Present', A: 'Absent', L: 'Late' }
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const HUES: Hue[] = ['indigo', 'sky', 'mint', 'amber', 'rose', 'pink', 'teal', 'violet']
const subjectHue = (subject: string) => HUES[Math.floor(hash01(subject) * HUES.length)]
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
const shortDay = (date: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(parseISO(date))
function dueLabel(date: string, today: string) {
  const n = diffDays(date, today)
  return n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : n > 1 ? `Due ${fmtShort(date)}` : `Was due ${fmtShort(date)}`
}
/** Demo figure: about three in four families have opened the app. */
const usesApp = (s: Student) => hash01(s.id + 'parent-app') < 0.78

/** A child whose family has something to see in every part of the app: homework, a fee due, a bus. */
export function demoChildId(state: AppState, today = todayISO()) {
  const open = new Map<string, number>()
  for (const h of state.homework) if (h.dueOn >= today) open.set(h.classKey, (open.get(h.classKey) ?? 0) + 1)
  const withBook = new Set(state.issues.filter(i => !i.returnedOn).map(i => i.studentId))
  const marked = new Set(state.submitted[today] ?? [])
  let best = state.students[0]?.id ?? '', top = -1
  for (const s of state.students) {
    if (s.status !== 'Active') continue
    const key = classKey(s)
    const score = Math.min(open.get(key) ?? 0, 3) * 2 + (outstanding(s) > 0 ? 5 : 0) + (s.route ? 2 : 0) + (withBook.has(s.id) ? 1 : 0) + (marked.has(key) ? 1 : 0)
    if (score > top) { best = s.id; top = score }
  }
  return best
}

function PhoneFrame({ children }: { children: ReactNode }) {
  return <div className="phone"><div className="phone-screen">{children}</div></div>
}

/* ================= the app a parent uses ================= */
export function ParentApp({ studentId }: { studentId: string }) {
  const { state } = useStore()
  const modules = useModules()
  const today = todayISO()
  const [tab, setTab] = useState<TabId>('home')
  const [sheet, setSheet] = useState<'pay' | 'leave' | null>(null)
  const [snack, setSnack] = useState('')
  const body = useRef<HTMLDivElement>(null)
  const s = state.students.find(x => x.id === studentId)

  useEffect(() => { body.current?.scrollTo({ top: 0 }) }, [tab])
  useEffect(() => {
    if (!snack) return
    const t = window.setTimeout(() => setSnack(''), 3200)
    return () => window.clearTimeout(t)
  }, [snack])

  if (!s) return <div className="papp"><div className="papp-body"><p className="psub">This student is no longer in the school records.</p></div></div>

  const has = modules.on
  const key = classKey(s)
  const first = s.name.split(' ')[0]
  const due = outstanding(s)
  const late = overdueDays(s, today)
  const paidPct = s.feeTotal ? (s.feePaid / s.feeTotal) * 100 : 100

  /* today */
  const holidayToday = state.holidays.find(h => h.date <= today && h.endDate >= today)
  const taken = state.submitted[today]?.includes(key) ?? false
  const mark = markFor(state, s, today)
  const todayInfo: { tone: Tone; icon: ReactNode; title: string; sub: string } =
    parseISO(today).getDay() === 0 ? { tone: 'neutral', icon: <CalendarHeart size={18} />, title: 'No school today', sub: 'It is Sunday.' }
    : holidayToday ? { tone: 'neutral', icon: <CalendarHeart size={18} />, title: 'Holiday today', sub: holidayToday.name }
    : !taken ? { tone: 'neutral', icon: <Clock size={18} />, title: 'Attendance not taken yet', sub: 'You will see it here once the teacher marks the class.' }
    : mark === 'P' ? { tone: 'good', icon: <UserRoundCheck size={18} />, title: `${first} is in school`, sub: 'Marked present this morning.' }
    : mark === 'L' ? { tone: 'warn', icon: <Clock size={18} />, title: `${first} came late today`, sub: 'Marked late by the class teacher.' }
    : { tone: 'danger', icon: <UserRoundX size={18} />, title: `${first} is absent today`, sub: 'If this is wrong, please call the school.' }

  /* lists */
  const homework = state.homework.filter(h => h.classKey === key).sort((a, b) => a.dueOn.localeCompare(b.dueOn))
  const openHw = homework.filter(h => h.dueOn >= today)
  const pastHw = homework.filter(h => h.dueOn < today).reverse()
  const payments = state.payments.filter(p => p.studentId === s.id)
  const notices = state.announcements.filter(a => a.status === 'Published').sort((a, b) => b.date.localeCompare(a.date))
  const holidays = state.holidays.filter(h => h.endDate >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
  const bus = s.route ? state.buses.find(b => b.route === s.route) : undefined
  const books = state.issues.filter(i => i.studentId === s.id && !i.returnedOn).map(i => ({ issue: i, book: state.books.find(b => b.id === i.bookId) }))
  const scoreDiff = Math.round(s.score) - Math.round(s.prevScore)

  /* attendance: the last three school weeks, Monday to Saturday */
  const shown = schoolDays(19, today).filter(d => d !== today || taken).slice(-18).map(d => ({ d, m: markFor(state, s, d) }))
  const lead = (parseISO(shown[0].d).getDay() + 6) % 7
  const count = (m: AttStatus) => shown.filter(x => x.m === m).length

  const tabs: { id: TabId; label: string; icon: ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <House size={19} /> },
    ...(has('homework') ? [{ id: 'homework' as const, label: 'Homework', icon: <NotebookPen size={19} /> }] : []),
    ...(has('fees') ? [{ id: 'fees' as const, label: 'Fees', icon: <IndianRupee size={19} /> }] : []),
    ...(has('attendance') ? [{ id: 'attendance' as const, label: 'Attendance', icon: <CalendarCheck size={19} /> }] : []),
    ...(has('communication') ? [{ id: 'notices' as const, label: 'Notices', icon: <Megaphone size={19} /> }] : []),
  ]
  const active = tabs.some(t => t.id === tab) ? tab : 'home'

  return (
    <div className="papp">
      <header className="papp-top">
        <div className="papp-school"><span>{SCHOOL.name}</span><span>{shortDay(today)}</span></div>
        <div className="papp-child">
          <span className="papp-avatar">{initials(s.name)}</span>
          <div className="grow"><h2>{s.name}</h2><p>Class {key} · Roll {s.roll}</p></div>
        </div>
        {active === 'home' && has('attendance') && (
          <div className="papp-today">
            <span className={`pico tone-${todayInfo.tone}`}>{todayInfo.icon}</span>
            <div className="grow"><strong>{todayInfo.title}</strong><span>{todayInfo.sub}</span></div>
          </div>
        )}
      </header>

      <div className="papp-body" ref={body}>
        {active === 'home' && (
          <>
            {has('fees') && (due > 0 ? (
              <section className="pcard">
                <div className="pcard-head"><h3>School fee</h3><Badge tone={late > 0 ? 'danger' : 'warn'}>{late > 0 ? `Late by ${days(late)}` : `Due ${fmtShort(s.dueDate)}`}</Badge></div>
                <div className="pbig num">{rupees(due)}</div>
                <p className="psub">left to pay for {SCHOOL.session}</p>
                <div className="pactions">
                  <button className="pbtn primary" onClick={() => setSheet('pay')}>Pay now</button>
                  <button className="pbtn" onClick={() => setTab('fees')}>See details</button>
                </div>
              </section>
            ) : (
              <section className="pcard"><Line tone="good" icon={<CircleCheck size={18} />} title="Fees are fully paid" sub="Thank you. Your receipts are in the Fees tab." /></section>
            ))}

            {has('homework') && (
              <section className="pcard">
                <div className="pcard-head"><h3>Homework</h3>{homework.length > 0 && <button className="plink" onClick={() => setTab('homework')}>See all<ChevronRight size={14} /></button>}</div>
                {openHw.length === 0 ? <p className="psub">No homework to do right now.</p> : openHw.slice(0, 2).map(h => <HomeworkItem key={h.id} h={h} today={today} />)}
              </section>
            )}

            {has('transport') && bus && (
              <section className="pcard">
                <div className="pcard-head">
                  <h3>School bus</h3>
                  <Badge tone={bus.status === 'On route' || bus.status === 'At school' ? 'good' : bus.status === 'Delayed' ? 'warn' : 'neutral'} dot>
                    {bus.status === 'On route' ? 'On the way' : bus.status === 'Delayed' ? 'Running late' : bus.status}
                  </Badge>
                </div>
                <Line tone="warn" icon={<Bus size={18} />} sub={`${bus.route} · ${bus.plate}`}
                  title={bus.status === 'At school' ? 'The bus has reached school' : bus.status === 'No signal' ? 'We cannot see the bus right now' : `Arrives in ${bus.eta}`} />
                {bus.status !== 'No signal' && <Meter value={bus.progress * 100} thin tone={bus.status === 'Delayed' ? 'warn' : 'good'} />}
                <div className="pmeta-row"><span>Driver: {bus.driver}</span><a className="plink" href={`tel:+91${bus.phone.replace(/\s/g, '')}`}><Phone size={13} />Call</a></div>
              </section>
            )}

            {has('communication') && notices[0] && (
              <section className="pcard">
                <div className="pcard-head"><h3>From the school</h3><button className="plink" onClick={() => setTab('notices')}>All notices<ChevronRight size={14} /></button></div>
                <strong className="ptitle">{notices[0].title}</strong>
                <p className="psub">{notices[0].body}</p>
                <span className="pmeta">{relDay(notices[0].date, today)}</span>
              </section>
            )}

            {has('exams') && s.score > 0 && (
              <section className="pcard">
                <div className="pcard-head"><h3>Last exam</h3><Badge tone={scoreDiff >= 0 ? 'good' : 'warn'}>{scoreDiff === 0 ? 'Same as last time' : scoreDiff > 0 ? 'Better than last time' : 'Lower than last time'}</Badge></div>
                <Line tone="accent" icon={<Award size={18} />} title={<span className="num">{Math.round(s.score)}% overall</span>} sub={`Unit Test 2 · the test before was ${Math.round(s.prevScore)}%`} />
              </section>
            )}

            {has('library') && books.length > 0 && (
              <section className="pcard">
                <div className="pcard-head"><h3>Library books with {first}</h3></div>
                {books.map(({ issue, book }) => (
                  <Line key={issue.id} tone="accent" icon={<BookOpen size={18} />} title={book?.title ?? 'Library book'}
                    sub={issue.dueOn < today ? `Late by ${days(diffDays(today, issue.dueOn))}. Please return it.` : `Return by ${fmtShort(issue.dueOn)}`} />
                ))}
              </section>
            )}

            {has('communication') && holidays[0] && (
              <section className="pcard">
                <Line tone="accent" icon={<CalendarHeart size={18} />} title={`Next holiday: ${holidays[0].name}`}
                  sub={holidays[0].date <= today ? 'Going on now' : `${fmtShort(holidays[0].date)}${holidays[0].endDate !== holidays[0].date ? ` to ${fmtShort(holidays[0].endDate)}` : ''} · ${relDay(holidays[0].date, today).toLowerCase()}`} />
              </section>
            )}
          </>
        )}

        {active === 'homework' && (
          <>
            <h4 className="phead">To do</h4>
            {openHw.length === 0
              ? <section className="pcard"><Line tone="good" icon={<CircleCheck size={18} />} title="Nothing to do right now" sub={`New homework for Class ${key} will show here.`} /></section>
              : openHw.map(h => <section className="pcard" key={h.id}><HomeworkItem h={h} today={today} full /></section>)}
            {pastHw.length > 0 && <h4 className="phead">Earlier</h4>}
            {pastHw.map(h => <section className="pcard past" key={h.id}><HomeworkItem h={h} today={today} full /></section>)}
          </>
        )}

        {active === 'fees' && (
          <>
            <section className="pcard">
              <div className="pcard-head"><h3>Fee for {SCHOOL.session}</h3><Badge tone={due <= 0 ? 'good' : late > 0 ? 'danger' : 'warn'}>{due <= 0 ? 'Paid' : late > 0 ? `Late by ${days(late)}` : `Due ${fmtShort(s.dueDate)}`}</Badge></div>
              <div className="pbig num">{due > 0 ? rupees(due) : 'All paid'}</div>
              <p className="psub">{due > 0 ? 'left to pay' : 'Nothing is due. Thank you.'}</p>
              <Meter value={paidPct} tone="good" />
              <div className="pmeta-row"><span className="num">Paid {rupees(s.feePaid)}</span><span className="num">Total {rupees(s.feeTotal)}</span></div>
              {due > 0 && <button className="pbtn primary block" onClick={() => setSheet('pay')}>Pay now</button>}
            </section>
            <h4 className="phead">Receipts</h4>
            {payments.length === 0 ? <p className="psub pad">No payments yet. Receipts will show here.</p> : (
              <section className="pcard">
                {payments.map(p => <Line key={p.id} tone="good" icon={<Receipt size={18} />} title={<span className="num">{rupees(p.amount)}</span>} sub={`${fmtDate(p.date)} · ${p.mode}`} end={<span className="pmeta num">{p.receiptNo}</span>} />)}
              </section>
            )}
          </>
        )}

        {active === 'attendance' && (
          <>
            <section className="pcard">
              <div className="pcard-head"><h3>This school year</h3></div>
              <div className="pbig num">{Math.round(s.attendance)}%</div>
              <p className="psub">of school days attended</p>
              <Meter value={s.attendance} tone={s.attendance >= 85 ? 'good' : s.attendance >= 75 ? 'warn' : 'danger'} />
            </section>
            <section className="pcard">
              <div className="pcard-head"><h3>Last three weeks</h3></div>
              <div className="pdays" role="list">
                {WEEK.map(w => <span key={w} className="pdays-head">{w}</span>)}
                {Array.from({ length: lead }, (_, i) => <span key={`gap${i}`} />)}
                {shown.map(({ d, m }) => <span key={d} role="listitem" className={`pday ${m}`} aria-label={`${fmtShort(d)}: ${MARK_WORD[m]}`}><b>{parseISO(d).getDate()}</b><i>{MARK_WORD[m]}</i></span>)}
              </div>
              <div className="plegend num"><span className="P">Present {count('P')}</span><span className="A">Absent {count('A')}</span><span className="L">Late {count('L')}</span></div>
            </section>
            <button className="pbtn block" onClick={() => setSheet('leave')}><Send size={15} />Tell the school about a leave</button>
          </>
        )}

        {active === 'notices' && (
          <>
            {notices.length === 0 && <p className="psub pad">No notices from the school yet.</p>}
            {notices.map(a => (
              <section className="pcard" key={a.id}>
                {a.priority === 'High' && <div style={{ marginBottom: 8 }}><Badge tone="danger">Important</Badge></div>}
                <strong className="ptitle">{a.title}</strong>
                <p className="psub">{a.body}</p>
                <span className="pmeta">{fmtDate(a.date)}</span>
              </section>
            ))}
            {holidays.length > 0 && <h4 className="phead">Coming holidays</h4>}
            {holidays.length > 0 && (
              <section className="pcard">
                {holidays.map(h => <Line key={h.id} tone="accent" icon={<CalendarHeart size={18} />} title={h.name} sub={`${fmtShort(h.date)}${h.endDate !== h.date ? ` to ${fmtShort(h.endDate)}` : ''}`} end={<span className="pmeta">{h.date <= today ? 'Now' : relDay(h.date, today)}</span>} />)}
              </section>
            )}
          </>
        )}
      </div>

      <nav className="papp-tabs" aria-label="Parent app sections">
        {tabs.map(t => <button key={t.id} className="papp-tab" aria-current={active === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>{t.icon}<span>{t.label}</span></button>)}
      </nav>

      {snack && <div className="papp-snack" role="status"><Check size={15} />{snack}</div>}
      {sheet === 'pay' && <PaySheet student={s} onClose={() => setSheet(null)} />}
      {sheet === 'leave' && <LeaveSheet student={s} onClose={() => setSheet(null)} onSent={message => { setSheet(null); setSnack(message) }} />}
    </div>
  )
}

function Line({ icon, tone, title, sub, end }: { icon: ReactNode; tone: Tone; title: ReactNode; sub?: ReactNode; end?: ReactNode }) {
  return (
    <div className="pline">
      <span className={`pico tone-${tone}`}>{icon}</span>
      <div className="grow"><strong>{title}</strong>{sub && <span>{sub}</span>}</div>
      {end}
    </div>
  )
}

function HomeworkItem({ h, today, full }: { h: Homework; today: string; full?: boolean }) {
  const left = diffDays(h.dueOn, today)
  return (
    <div className="pitem">
      <div className="row-between">
        <span className={`pchip hue-${subjectHue(h.subject)}`}>{h.subject}</span>
        <span className={`pdue ${left >= 0 && left <= 1 ? 'soon' : ''}`}>{dueLabel(h.dueOn, today)}</span>
      </div>
      <strong>{h.title}</strong>
      {full && <p>{h.details}</p>}
      {full && <span className="pmeta">Given by {h.teacher} · {relDay(h.assignedOn, today).toLowerCase()}</span>}
    </div>
  )
}

/** A panel that slides up inside the phone. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="papp-sheet" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="papp-sheet-body" role="dialog" aria-label={title}>
        <div className="row-between" style={{ marginBottom: 14 }}><h3>{title}</h3><button className="icon-btn sm" onClick={onClose} aria-label="Close"><X size={16} /></button></div>
        {children}
      </div>
    </div>
  )
}

function PaySheet({ student: s, onClose }: { student: Student; onClose: () => void }) {
  const { actions } = useStore()
  const [due] = useState(() => outstanding(s))
  const [amount, setAmount] = useState(String(due))
  const [mode, setMode] = useState<string>('UPI')
  const [paid, setPaid] = useState<Payment | null>(null)
  const value = Math.round(Number(amount))
  const half = Math.round(due / 2)
  const error = amount.trim() === '' || !Number.isFinite(value) || value <= 0 ? 'Enter the amount you want to pay.' : value > due ? `Only ${rupees(due)} is left to pay.` : ''

  if (paid) {
    return (
      <Sheet title="Payment done" onClose={onClose}>
        <div className="psuccess">
          <span className="psuccess-icon"><Check size={30} strokeWidth={3} /></span>
          <div className="pbig num">{rupees(paid.amount)}</div>
          <p>Paid to {SCHOOL.name} by {ONLINE_MODES.find(m => m.mode === paid.mode)?.label ?? paid.mode}</p>
        </div>
        <dl className="pkv"><dt>Receipt no.</dt><dd className="num">{paid.receiptNo}</dd><dt>Date</dt><dd>{fmtDate(paid.date)}</dd><dt>Student</dt><dd>{s.name}</dd></dl>
        <button className="pbtn primary block" onClick={onClose}>Done</button>
      </Sheet>
    )
  }
  return (
    <Sheet title="Pay school fee" onClose={onClose}>
      <label className="plabel" htmlFor="parent-pay-amount">Amount</label>
      <div className="pamount"><span>₹</span><input id="parent-pay-amount" inputMode="numeric" autoComplete="off" value={amount} onChange={e => setAmount(e.target.value.replace(/[^\d]/g, ''))} aria-invalid={!!error} /></div>
      <div className="pchoices">
        <button type="button" className="pchoice" aria-pressed={value === due} onClick={() => setAmount(String(due))}>Full amount</button>
        {due >= 2000 && <button type="button" className="pchoice" aria-pressed={value === half} onClick={() => setAmount(String(half))}>Half now</button>}
      </div>
      {error && <p className="perror" role="alert">{error}</p>}
      <span className="plabel">Pay with</span>
      <div className="pchoices">
        {ONLINE_MODES.map(m => <button type="button" key={m.mode} className="pchoice" aria-pressed={mode === m.mode} onClick={() => setMode(m.mode)}>{m.label}</button>)}
      </div>
      <button className="pbtn primary block" disabled={!!error} onClick={() => setPaid(actions.recordPayment(s.id, value, mode, APP_PAYMENT))}>{error ? 'Pay' : `Pay ${rupees(value)}`}</button>
      <p className="pdemo">Demo only. No real money is taken.</p>
    </Sheet>
  )
}

function LeaveSheet({ student: s, onClose, onSent }: { student: Student; onClose: () => void; onSent: (message: string) => void }) {
  const { actions } = useStore()
  const [day, setDay] = useState<'Today' | 'Tomorrow'>('Today')
  const [reason, setReason] = useState<string>(LEAVE_REASONS[0])
  const send = () => {
    actions.logActivity({ title: 'Leave note from a parent', detail: `${s.name}, Class ${classKey(s)} · ${day.toLowerCase()} · ${reason.toLowerCase()}`, kind: 'attendance' })
    onSent('Sent. The class teacher will see it.')
  }
  return (
    <Sheet title={`${s.name.split(' ')[0]} will not come`} onClose={onClose}>
      <span className="plabel">Which day?</span>
      <div className="pchoices">
        {(['Today', 'Tomorrow'] as const).map(d => <button type="button" key={d} className="pchoice" aria-pressed={day === d} onClick={() => setDay(d)}>{d}</button>)}
      </div>
      <span className="plabel">Reason</span>
      <div className="pchoices wrap">
        {LEAVE_REASONS.map(r => <button type="button" key={r} className="pchoice" aria-pressed={reason === r} onClick={() => setReason(r)}>{r}</button>)}
      </div>
      <button className="pbtn primary block" onClick={send}><Send size={15} />Send to the school</button>
    </Sheet>
  )
}

/* ================= school side: preview and who is using it ================= */
const SHOWS: { id: ModuleId; text: string }[] = [
  { id: 'attendance', text: 'Whether their child reached school today, and the last three weeks' },
  { id: 'homework', text: 'Homework for the class, with due dates' },
  { id: 'fees', text: 'The fee that is due, a Pay now button and every receipt' },
  { id: 'communication', text: 'School notices and coming holidays' },
  { id: 'transport', text: 'Where the school bus is and when it arrives' },
  { id: 'exams', text: 'The latest exam result' },
  { id: 'library', text: 'Library books that must be returned' },
]

export function ParentAppPage() {
  const { state, actions } = useStore()
  const modules = useModules()
  const toast = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [fallback] = useState(() => demoChildId(state))
  const [picking, setPicking] = useState(false)
  const [invited, setInvited] = useState(false)
  const wanted = params.get('student')
  const id = wanted && state.students.some(s => s.id === wanted) ? wanted : fallback

  const active = useMemo(() => state.students.filter(s => s.status === 'Active'), [state.students])
  const joined = useMemo(() => active.filter(usesApp).length, [active])
  const waiting = active.length - joined
  const appPayments = state.payments.filter(p => p.note === APP_PAYMENT)
  const appTotal = appPayments.reduce((n, p) => n + p.amount, 0)
  /* One child from each of the first few classes that have homework, for quick switching. */
  const samples = useMemo(() => {
    const seen = new Set<string>(), out: Student[] = []
    for (const h of state.homework) {
      if (seen.has(h.classKey) || out.length === 4) continue
      seen.add(h.classKey)
      const st = state.students.find(x => x.status === 'Active' && classKey(x) === h.classKey)
      if (st) out.push(st)
    }
    return out
  }, [state.homework, state.students])

  const current = state.students.find(x => x.id === id)
  const show = (studentId: string) => { setParams({ student: studentId }, { replace: true }); setPicking(false) }
  const invite = () => {
    setInvited(true)
    actions.logActivity({ title: 'Parent app invites sent', detail: `${num(waiting)} parents · WhatsApp and SMS`, kind: 'message' })
    toast(`Invite sent to ${num(waiting)} parents on WhatsApp and SMS.`)
  }

  if (!id) return <Empty icon={<Smartphone size={22} />} title="Add a student first" body="The parent app shows what a family sees about their child." action={<Button variant="primary" onClick={() => navigate('/students')}>Go to Students</Button>} />

  return (
    <>
      <PageHead title="Parent app" subtitle="What parents see on their phone. It shows what your staff already enter in SchoolOS, so there is nothing extra to fill in.">
        <Button icon={<ExternalLink size={15} />} onClick={() => navigate(`/parent?student=${id}`)}>Open full screen</Button>
        <Button variant="primary" icon={<Send size={15} />} disabled={invited || waiting === 0} onClick={invite}>{invited ? 'Invite sent' : `Invite ${num(waiting)} parents`}</Button>
      </PageHead>

      <div className="parent-grid">
        <div className="stack parent-a">
          <div className="grid cols-3">
            <Kpi hue="mint" icon={<UserRoundCheck size={19} />} label="Parents on the app" value={num(joined)} hint={`${active.length ? Math.round((joined / active.length) * 100) : 0}% of ${num(active.length)} families`} />
            <Kpi hue="amber" icon={<Users size={19} />} label="Not joined yet" value={num(waiting)} hint={invited ? 'Invite sent just now' : 'Send them the link again'} />
            <Kpi hue="indigo" icon={<Wallet size={19} />} label="Paid from the app" value={rupees(appTotal)} hint={appPayments.length ? `${appPayments.length} ${appPayments.length === 1 ? 'payment' : 'payments'}` : 'Try Pay now in the phone'} />
          </div>
          <Card title="See it as a parent" subtitle="Pick any student. The phone shows exactly what that family sees.">
            <StudentPick id={picking ? undefined : id} onPick={pid => (pid ? show(pid) : setPicking(true))} />
            <div className="row wrap" style={{ marginTop: 12 }}>
              <span className="small faint">Or try:</span>
              {samples.filter(x => !current || classKey(x) !== classKey(current)).slice(0, 3).map(x => <button key={x.id} className="chip" onClick={() => show(x.id)}>{x.name.split(' ')[0]} · Class {classKey(x)}</button>)}
            </div>
          </Card>
        </div>

        <div className="parent-phone">
          <PhoneFrame><ParentApp key={id} studentId={id} /></PhoneFrame>
          <p className="small faint" style={{ textAlign: 'center', marginTop: 12 }}>Tap around. It works like the real app.</p>
        </div>

        <div className="stack parent-b">
          <Card title="What parents can see" subtitle="A part shows in the app only when your plan has that module." flush>
            {SHOWS.map(row => {
              const m = MODULES.find(x => x.id === row.id)!
              const Icon = m.icon
              return (
                <div className="list-row" key={row.id}>
                  <span className={`mod-icon sm hue-${m.hue}`}><Icon size={15} /></span>
                  <span className="grow"><span className="list-title" style={{ display: 'block' }}>{m.name}</span><span className="list-sub">{row.text}</span></span>
                  {modules.on(row.id) ? <Badge tone="good" dot>Showing</Badge> : <button className="link" onClick={() => navigate('/billing')}>Not in your plan</button>}
                </div>
              )
            })}
          </Card>

          <div className="banner tone-accent"><Smartphone size={16} /><span>Parents open the app from a link you send on WhatsApp or SMS. There is nothing to install.</span></div>
        </div>
      </div>
    </>
  )
}

/* ================= the app on its own page ================= */
export function ParentPage() {
  const { state } = useStore()
  const modules = useModules()
  const { resolved, setChoice } = useTheme()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [fallback] = useState(() => demoChildId(state))
  useEffect(() => { document.title = 'Parent app · SchoolOS' }, [])

  const wanted = params.get('student')
  const id = wanted && state.students.some(s => s.id === wanted) ? wanted : fallback
  const child = state.students.find(s => s.id === id)
  if (!modules.on('parentapp') || !child) return <Navigate to="/parent-app" replace />

  return (
    <div className="console parent-page">
      <header className="console-top">
        <span className="brand-mark"><Smartphone size={17} /></span>
        <div className="grow"><div className="brand-name">Parent app</div><div className="brand-sub">This is what {child.guardian} sees on the phone.</div></div>
        <button className="btn" onClick={() => setChoice(resolved === 'dark' ? 'light' : 'dark')} aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>{resolved === 'dark' ? <Sun size={15} /> : <Moon size={15} />}</button>
        <button className="btn" onClick={() => navigate(`/parent-app?student=${id}`)}><ArrowLeft size={15} /><span className="hide-sm">Back to school dashboard</span></button>
      </header>
      <main className="parent-stage"><PhoneFrame><ParentApp key={id} studentId={id} /></PhoneFrame></main>
    </div>
  )
}
