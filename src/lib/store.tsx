import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  DEMO_CLIENT, STATE_VERSION, addDays, annualFee, buildSeed, classKey, monthLabel, rupees, salaryOf, todayISO,
  type Activity, type Announcement, type AppState, type AttStatus, type Book, type Broadcast, type Certificate, type Client, type Expense, type GatePass, type Holiday, type Homework,
  type Lead, type LeaveRequest, type Payment, type Period, type Plan, type Staff, type Student, type Tone, type Visitor,
} from './data'

const KEY = 'schoolos:demo-state'
const THEME_KEY = 'schoolos:theme'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const parsed = JSON.parse(raw) as AppState; if (parsed.version === STATE_VERSION) return parsed }
  } catch { /* fall through to a fresh seed */ }
  return buildSeed()
}

export type NewStudent = Pick<Student, 'name' | 'gender' | 'grade' | 'section' | 'guardian' | 'relation' | 'phone' | 'email' | 'dob'>
export type NewLead = Pick<Lead, 'child' | 'guardian' | 'phone' | 'grade' | 'source' | 'note' | 'followUp'>

type Actions = {
  addStudent: (s: NewStudent) => Student
  recordPayment: (studentId: string, amount: number, mode: string, note: string) => Payment
  sendReminders: (studentIds: string[], channel: string) => void
  saveAttendance: (date: string, key: string, marks: Record<string, AttStatus>) => void
  addLead: (l: NewLead) => void
  moveLead: (id: string, stage: string) => void
  markLeadLost: (id: string) => void
  sendBroadcast: (b: Omit<Broadcast, 'id' | 'sentOn' | 'delivered' | 'read'>) => void
  addAnnouncement: (a: Omit<Announcement, 'id' | 'date'>) => void
  addHoliday: (h: Omit<Holiday, 'id'>) => void
  addStaff: (s: Omit<Staff, 'id' | 'status' | 'joinedOn'>) => void
  setPeriods: (key: string, slots: string[], value: Period) => void
  replaceTimetable: (key: string, table: Record<string, Period> | null, note: string) => void
  addBook: (b: Omit<Book, 'id'>) => void
  issueBook: (bookId: string, studentId: string, days: number) => void
  returnBook: (issueId: string) => void
  addHomework: (h: Omit<Homework, 'id' | 'assignedOn'>) => void
  issueCertificate: (studentId: string, kind: string, purpose: string) => Certificate
  addLeave: (l: Omit<LeaveRequest, 'id' | 'status'>) => void
  decideLeave: (id: string, status: 'Approved' | 'Rejected') => void
  /** Marks salaries as paid and records them as one entry in Expenses. */
  paySalaries: (month: string, staffIds: string[]) => void
  addVisitor: (v: Omit<Visitor, 'id' | 'inTime' | 'outTime'>) => void
  checkoutVisitor: (id: string) => void
  addGatePass: (g: Omit<GatePass, 'id' | 'passNo' | 'time'>) => GatePass
  addExpense: (e: Omit<Expense, 'id'>) => void
  /** SchoolOS admin panel: change a client school (plan, status, module switches, price). */
  updateClient: (id: string, patch: Partial<Client>) => void
  addClient: (c: Omit<Client, 'id' | 'since' | 'renewsOn' | 'modules'>) => void
  /** SchoolOS admin panel: change what a plan costs and includes. */
  updatePlan: (id: string, patch: Partial<Plan>) => void
  /** School side: ask the SchoolOS team to move this school to another plan. */
  requestPlan: (plan: string) => void
  readNotifications: () => void
  dismissSetup: () => void
  logActivity: (a: Omit<Activity, 'id' | 'time'>) => void
  resetDemo: () => void
}

const StoreCtx = createContext<{ state: AppState; actions: Actions } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  const ref = useRef(state)
  ref.current = state

  useEffect(() => {
    const t = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked */ } }, 250)
    return () => window.clearTimeout(t)
  }, [state])

  const actions = useMemo<Actions>(() => {
    const now = () => new Date().toISOString()
    const act = (a: Omit<Activity, 'id' | 'time'>): Activity => ({ ...a, id: `a_${Date.now()}_${Math.round(Math.random() * 1e5)}`, time: now() })
    const enrol = (s: AppState, data: NewStudent): [AppState, Student] => {
      const seq = s.seq.student + 1
      const inst = Math.round(annualFee(data.grade) / 4)
      const roll = s.students.filter(x => x.grade === data.grade && x.section === data.section).length + 1
      const student: Student = {
        ...data, id: `stu_${seq}`, admissionNo: `ADM-${new Date().getFullYear()}-${seq}`, roll, bloodGroup: '—', address: 'Not added yet',
        status: 'Active', joinedOn: todayISO(), attendance: 100, attendanceTrend: [100, 100, 100, 100, 100, 100, 100, 100],
        score: 0, prevScore: 0, feeTotal: inst, feePaid: 0, dueDate: todayISO().slice(0, 8) + '28', route: null,
      }
      return [{ ...s, students: [student, ...s.students], seq: { ...s.seq, student: seq } }, student]
    }

    return {
      addStudent(data) {
        const [next, student] = enrol(ref.current, data)
        const final = { ...next, activity: [act({ title: 'New student added', detail: `${student.name} joined ${classKey(student)}`, kind: 'student' }), ...next.activity] }
        ref.current = final; setState(final)
        return student
      },
      recordPayment(studentId, amount, mode, note) {
        const s = ref.current
        const receipt = s.seq.receipt + 1
        const student = s.students.find(x => x.id === studentId)!
        const payment: Payment = { id: `pay_${receipt}`, receiptNo: `RCP-${receipt}`, studentId, amount, mode, date: todayISO(), note }
        const final: AppState = {
          ...s,
          students: s.students.map(x => (x.id === studentId ? { ...x, feePaid: x.feePaid + amount } : x)),
          payments: [payment, ...s.payments], seq: { ...s.seq, receipt }, setup: { ...s.setup, payment: true },
          activity: [act({ title: 'Fee payment received', detail: `${rupees(amount)} from ${student.name} · ${mode}`, kind: 'fee' }), ...s.activity],
        }
        ref.current = final; setState(final)
        return payment
      },
      sendReminders(ids, channel) {
        setState(s => {
          const reminders = { ...s.reminders }
          ids.forEach(id => { reminders[id] = now() })
          return { ...s, reminders, activity: [act({ title: 'Fee reminders sent', detail: `${ids.length} ${ids.length === 1 ? 'family' : 'families'} via ${channel}`, kind: 'message' }), ...s.activity] }
        })
      },
      saveAttendance(date, key, marks) {
        setState(s => {
          const done = new Set(s.submitted[date] ?? [])
          done.add(key)
          const absent = Object.values(marks).filter(m => m === 'A').length
          return {
            ...s, marks: { ...s.marks, [date]: { ...(s.marks[date] ?? {}), ...marks } }, submitted: { ...s.submitted, [date]: [...done] },
            setup: { ...s.setup, attendance: true },
            activity: [act({ title: 'Attendance submitted', detail: `${key} · ${absent} absent`, kind: 'attendance' }), ...s.activity],
          }
        })
      },
      addLead(l) {
        setState(s => {
          const seq = s.seq.lead + 1
          const lead: Lead = { ...l, id: `lead_${seq}`, stage: 'Enquiry', createdOn: todayISO(), owner: 'Anita Kapoor' }
          return {
            ...s, leads: [lead, ...s.leads], seq: { ...s.seq, lead: seq }, setup: { ...s.setup, enquiry: true },
            activity: [act({ title: 'New enquiry added', detail: `${lead.child} for Class ${lead.grade} · ${lead.source}`, kind: 'admission' }), ...s.activity],
          }
        })
      },
      moveLead(id, stage) {
        setState(s => {
          const lead = s.leads.find(l => l.id === id)
          if (!lead || (lead.stage === stage && !lead.lost)) return s
          let next: AppState = { ...s, leads: s.leads.map(l => (l.id === id ? { ...l, stage, lost: false, followUp: stage === 'Enrolled' ? null : l.followUp } : l)) }
          if (stage === 'Enrolled' && lead.stage !== 'Enrolled') {
            const [withStudent, student] = enrol(next, {
              name: lead.child, gender: 'F', grade: lead.grade, section: 'A', guardian: lead.guardian, relation: 'Parent', phone: lead.phone,
              email: '', dob: `${new Date().getFullYear() - 6}-06-15`,
            })
            next = { ...withStudent, activity: [act({ title: 'Admission confirmed', detail: `${student.name} enrolled in ${classKey(student)}`, kind: 'admission' }), ...withStudent.activity] }
          }
          return next
        })
      },
      markLeadLost(id) { setState(s => ({ ...s, leads: s.leads.map(l => (l.id === id ? { ...l, lost: true, followUp: null } : l)) })) },
      sendBroadcast(b) {
        setState(s => {
          const item: Broadcast = { ...b, id: `bc_${Date.now()}`, sentOn: now(), delivered: Math.round(b.recipients * 0.985), read: 0 }
          return {
            ...s, broadcasts: [item, ...s.broadcasts], setup: { ...s.setup, message: true },
            activity: [act({ title: 'Message sent', detail: `${b.title} · ${b.recipients} recipients`, kind: 'message' }), ...s.activity],
          }
        })
      },
      addAnnouncement(a) { setState(s => ({ ...s, announcements: [{ ...a, id: `an_${Date.now()}`, date: todayISO() }, ...s.announcements] })) },
      addHoliday(h) { setState(s => ({ ...s, holidays: [...s.holidays, { ...h, id: `hol_${Date.now()}` }] })) },
      addStaff(st) {
        setState(s => ({ ...s, staff: [...s.staff, { ...st, id: `EMP-${s.staff.length + 11}`, status: 'Present', joinedOn: todayISO() }] }))
      },
      setPeriods(key, slots, value) {
        setState(s => {
          const table = { ...(s.timetables[key] ?? {}) }
          slots.forEach(id => { table[id] = value })
          return {
            ...s, timetables: { ...s.timetables, [key]: table },
            activity: [act({ title: 'Timetable updated', detail: `Class ${key} · ${value ? value.subject : 'Free period'}`, kind: 'exam' }), ...s.activity],
          }
        })
      },
      replaceTimetable(key, table, note) {
        setState(s => {
          const timetables = { ...s.timetables }
          if (table) timetables[key] = table; else delete timetables[key]
          return { ...s, timetables, activity: [act({ title: 'New timetable created', detail: `Class ${key} · ${note}`, kind: 'exam' }), ...s.activity] }
        })
      },
      addBook(b) { setState(s => ({ ...s, books: [{ ...b, id: `book_${Date.now()}` }, ...s.books] })) },
      issueBook(bookId, studentId, days) {
        setState(s => {
          const book = s.books.find(b => b.id === bookId), student = s.students.find(x => x.id === studentId)
          if (!book || !student) return s
          const today = todayISO()
          return {
            ...s, issues: [{ id: `iss_${Date.now()}`, bookId, studentId, issuedOn: today, dueOn: addDays(today, days), returnedOn: null }, ...s.issues],
            activity: [act({ title: 'Library book issued', detail: `${book.title} to ${student.name}, ${classKey(student)}`, kind: 'office' }), ...s.activity],
          }
        })
      },
      returnBook(issueId) { setState(s => ({ ...s, issues: s.issues.map(i => (i.id === issueId ? { ...i, returnedOn: todayISO() } : i)) })) },
      addHomework(h) {
        setState(s => ({
          ...s, homework: [{ ...h, id: `hw_${Date.now()}`, assignedOn: todayISO() }, ...s.homework],
          activity: [act({ title: 'Homework posted', detail: `${h.classKey} · ${h.subject}: ${h.title}`, kind: 'exam' }), ...s.activity],
        }))
      },
      issueCertificate(studentId, kind, purpose) {
        const s = ref.current
        const seq = s.seq.cert + 1
        const student = s.students.find(x => x.id === studentId)!
        const cert: Certificate = { id: `cert_${seq}`, serial: `CERT-${seq}`, studentId, kind, purpose, issuedOn: todayISO() }
        const final: AppState = {
          ...s, certificates: [cert, ...s.certificates], seq: { ...s.seq, cert: seq },
          activity: [act({ title: `${kind} issued`, detail: `${student.name}, ${classKey(student)} · ${cert.serial}`, kind: 'office' }), ...s.activity],
        }
        ref.current = final; setState(final)
        return cert
      },
      addLeave(l) { setState(s => ({ ...s, leaves: [{ ...l, id: `lv_${Date.now()}`, status: 'Pending' }, ...s.leaves] })) },
      decideLeave(id, status) {
        setState(s => {
          const leave = s.leaves.find(l => l.id === id)
          if (!leave) return s
          const today = todayISO()
          const onLeaveNow = status === 'Approved' && leave.from <= today && leave.to >= today
          const person = s.staff.find(x => x.id === leave.staffId)
          return {
            ...s, leaves: s.leaves.map(l => (l.id === id ? { ...l, status } : l)),
            staff: onLeaveNow ? s.staff.map(x => (x.id === leave.staffId ? { ...x, status: 'On leave' } : x)) : s.staff,
            activity: [act({ title: `Leave ${status.toLowerCase()}`, detail: `${person?.name ?? 'Staff'} · ${leave.kind}`, kind: 'office' }), ...s.activity],
          }
        })
      },
      paySalaries(month, staffIds) {
        setState(s => {
          const already = new Set(s.salaryPaid[month] ?? [])
          const paying = s.staff.filter(x => staffIds.includes(x.id) && !already.has(x.id))
          if (paying.length === 0) return s
          const total = paying.reduce((a, x) => a + salaryOf(x), 0)
          const title = paying.length === 1 ? `Salary of ${paying[0].name} for ${monthLabel(month)}` : `Staff salaries for ${monthLabel(month)}`
          const expense: Expense = { id: `exp_${Date.now()}`, date: todayISO(), category: 'Salaries', title, paidTo: paying.length === 1 ? paying[0].name : `${paying.length} staff members`, amount: total, mode: 'Bank transfer' }
          return {
            ...s, salaryPaid: { ...s.salaryPaid, [month]: [...already, ...paying.map(x => x.id)] }, expenses: [expense, ...s.expenses],
            activity: [act({ title: 'Salaries paid', detail: `${rupees(total)} to ${paying.length} staff · ${monthLabel(month)}`, kind: 'fee' }), ...s.activity],
          }
        })
      },
      addVisitor(v) { setState(s => ({ ...s, visitors: [{ ...v, id: `vis_${Date.now()}`, inTime: now(), outTime: null }, ...s.visitors] })) },
      checkoutVisitor(id) { setState(s => ({ ...s, visitors: s.visitors.map(v => (v.id === id ? { ...v, outTime: now() } : v)) })) },
      addGatePass(g) {
        const s = ref.current
        const seq = s.seq.pass + 1
        const student = s.students.find(x => x.id === g.studentId)!
        const pass: GatePass = { ...g, id: `gp_${seq}`, passNo: `GP-${seq}`, time: now() }
        const final: AppState = {
          ...s, gatePasses: [pass, ...s.gatePasses], seq: { ...s.seq, pass: seq },
          activity: [act({ title: 'Gate pass issued', detail: `${student.name}, ${classKey(student)} · ${g.reason}`, kind: 'office' }), ...s.activity],
        }
        ref.current = final; setState(final)
        return pass
      },
      addExpense(e) {
        setState(s => ({
          ...s, expenses: [{ ...e, id: `exp_${Date.now()}` }, ...s.expenses],
          activity: [act({ title: 'Expense recorded', detail: `${rupees(e.amount)} · ${e.title}`, kind: 'fee' }), ...s.activity],
        }))
      },
      updateClient(id, patch) { setState(s => ({ ...s, clients: s.clients.map(c => (c.id === id ? { ...c, ...patch } : c)) })) },
      addClient(c) {
        setState(s => ({ ...s, clients: [...s.clients, { ...c, id: `c_${Date.now()}`, since: todayISO(), renewsOn: todayISO().slice(0, 8) + '28', modules: {} }] }))
      },
      updatePlan(id, patch) { setState(s => ({ ...s, plans: s.plans.map(p => (p.id === id ? { ...p, ...patch } : p)) })) },
      requestPlan(plan) { setState(s => ({ ...s, clients: s.clients.map(c => (c.id === DEMO_CLIENT ? { ...c, requestedPlan: plan } : c)) })) },
      readNotifications() { setState(s => ({ ...s, notifications: s.notifications.map(n => ({ ...n, read: true })) })) },
      dismissSetup() { setState(s => ({ ...s, setup: { ...s.setup, dismissed: true } })) },
      logActivity(a) { setState(s => ({ ...s, activity: [act(a), ...s.activity] })) },
      resetDemo() { try { localStorage.removeItem(KEY) } catch { /* ignore */ } const fresh = buildSeed(); ref.current = fresh; setState(fresh) },
    }
  }, [])

  const value = useMemo(() => ({ state, actions }), [state, actions])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

/* ---------- toasts ---------- */
type ToastItem = { id: number; message: string; tone: Tone; actionLabel?: string; onAction?: () => void }
const ToastCtx = createContext<(message: string, opts?: { tone?: Tone; actionLabel?: string; onAction?: () => void }) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const push = useCallback((message: string, opts?: { tone?: Tone; actionLabel?: string; onAction?: () => void }) => {
    const id = Date.now() + Math.random()
    setItems(list => [...list.slice(-2), { id, message, tone: opts?.tone ?? 'good', actionLabel: opts?.actionLabel, onAction: opts?.onAction }])
    window.setTimeout(() => setItems(list => list.filter(t => t.id !== id)), 4200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {items.map(t => (
          <div key={t.id} className={`toast tone-${t.tone}`}>
            <span className="toast-dot" />
            <span>{t.message}</span>
            {t.actionLabel && <button className="toast-action" onClick={() => { t.onAction?.(); setItems(l => l.filter(x => x.id !== t.id)) }}>{t.actionLabel}</button>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- theme ---------- */
export type ThemeChoice = 'light' | 'dark' | 'system'
const ThemeCtx = createContext<{ choice: ThemeChoice; resolved: 'light' | 'dark'; setChoice: (c: ThemeChoice) => void }>({ choice: 'system', resolved: 'light', setChoice: () => {} })
export const useTheme = () => useContext(ThemeCtx)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>(() => (localStorage.getItem(THEME_KEY) as ThemeChoice) || 'light')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  const resolved = choice === 'system' ? (systemDark ? 'dark' : 'light') : choice
  useEffect(() => { document.documentElement.dataset.theme = resolved }, [resolved])
  const setChoice = useCallback((c: ThemeChoice) => { setChoiceState(c); try { localStorage.setItem(THEME_KEY, c) } catch { /* ignore */ } }, [])
  const value = useMemo(() => ({ choice, resolved, setChoice }), [choice, resolved, setChoice])
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>
}
