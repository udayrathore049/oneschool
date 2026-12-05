/* Demo data model, deterministic seed, and pure helpers.
   Everything on screen is computed from this state, so numbers always agree. */

export const GRADES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const
export const SECTIONS = ['A', 'B'] as const
export const PAY_MODES = ['UPI', 'Bank transfer', 'Card', 'Cash', 'Cheque'] as const
export const LEAD_STAGES = ['Enquiry', 'Application', 'Assessment', 'Offer', 'Enrolled'] as const
export const LEAD_SOURCES = ['Referral', 'Website', 'Walk-in', 'Instagram', 'Google Ads', 'School fair'] as const
export const ROUTES = ['Route 1 · North', 'Route 2 · South', 'Route 3 · East', 'Route 4 · West', 'Route 5 · Central', 'Route 6 · Ring Road'] as const

export type AttStatus = 'P' | 'A' | 'L'
export type Tone = 'neutral' | 'accent' | 'good' | 'warn' | 'danger'

export type Student = {
  id: string; admissionNo: string; name: string; gender: 'M' | 'F'
  grade: string; section: string; roll: number; dob: string; bloodGroup: string
  guardian: string; relation: string; phone: string; email: string; address: string
  status: 'Active' | 'Inactive'; joinedOn: string
  attendance: number; attendanceTrend: number[]
  score: number; prevScore: number
  feeTotal: number; feePaid: number; dueDate: string
  route: string | null
}
export type Staff = {
  id: string; name: string; role: string; department: string; classes: string
  phone: string; email: string; status: 'Present' | 'On leave'; joinedOn: string
}
export type Payment = {
  id: string; receiptNo: string; studentId: string; amount: number
  mode: string; date: string; note: string
}
export type Lead = {
  id: string; child: string; guardian: string; phone: string; grade: string
  source: string; stage: string; createdOn: string; followUp: string | null
  note: string; owner: string; lost?: boolean
}
export type Broadcast = {
  id: string; title: string; body: string; audience: string; channels: string[]
  sentOn: string; recipients: number; delivered: number; read: number
}
export type Announcement = {
  id: string; title: string; body: string; audience: string
  priority: 'High' | 'Normal'; date: string; status: 'Published' | 'Draft'
}
export type Holiday = { id: string; name: string; date: string; endDate: string; category: string }
export type Notice = { id: string; title: string; body: string; time: string; read: boolean; kind: Tone; link: string }
export type Activity = { id: string; title: string; detail: string; time: string; kind: 'student' | 'fee' | 'attendance' | 'message' | 'admission' | 'exam' | 'office' }
export type Bus = {
  id: string; plate: string; route: string; driver: string; phone: string
  status: 'On route' | 'Delayed' | 'At school' | 'No signal'; progress: number; capacity: number; eta: string
}

/* ----- paperwork modules: each of these replaces a register the school keeps by hand ----- */
export type Book = { id: string; title: string; author: string; category: string; copies: number }
export type BookIssue = { id: string; bookId: string; studentId: string; issuedOn: string; dueOn: string; returnedOn: string | null }
export type Homework = { id: string; classKey: string; subject: string; title: string; details: string; teacher: string; assignedOn: string; dueOn: string }
export type Certificate = { id: string; serial: string; studentId: string; kind: string; purpose: string; issuedOn: string }
export type LeaveRequest = { id: string; staffId: string; kind: string; from: string; to: string; reason: string; status: 'Pending' | 'Approved' | 'Rejected' }
export type Visitor = { id: string; name: string; phone: string; purpose: string; meeting: string; inTime: string; outTime: string | null }
export type GatePass = { id: string; passNo: string; studentId: string; pickedBy: string; reason: string; time: string }
export type Expense = { id: string; date: string; category: string; title: string; paidTo: string; amount: number; mode: string }
export const BOOK_CATEGORIES = ['Story books', 'Science', 'Mathematics', 'History', 'Reference', 'Hindi', 'Biography'] as const
export const CERT_KINDS = ['Bonafide certificate', 'Character certificate', 'Transfer certificate', 'Student ID card'] as const
export const LEAVE_KINDS = ['Casual leave', 'Sick leave', 'Earned leave', 'Half day'] as const
export const VISIT_PURPOSES = ['Meet a teacher', 'Admission enquiry', 'Fee payment', 'Delivery or vendor', 'Official visit', 'Other'] as const
export const EXPENSE_CATEGORIES = ['Salaries', 'Electricity & water', 'Maintenance & repairs', 'Stationery & printing', 'Transport & fuel', 'Events & activities', 'Lab & library', 'Other'] as const

/** One timetable period. `null` means a free period. */
export type Period = { subject: string; teacher: string } | null

export type AppState = {
  version: number
  students: Student[]; staff: Staff[]; payments: Payment[]; leads: Lead[]
  broadcasts: Broadcast[]; announcements: Announcement[]; holidays: Holiday[]
  notifications: Notice[]; activity: Activity[]; buses: Bus[]
  marks: Record<string, Record<string, AttStatus>>
  submitted: Record<string, string[]>
  reminders: Record<string, string>
  setup: { dismissed: boolean; attendance: boolean; message: boolean; payment: boolean; enquiry: boolean }
  seq: { student: number; receipt: number; lead: number; cert: number; pass: number }
  books: Book[]; issues: BookIssue[]; homework: Homework[]; certificates: Certificate[]
  leaves: LeaveRequest[]; visitors: Visitor[]; gatePasses: GatePass[]; expenses: Expense[]
  /** Month (`2026-12`) -> ids of the staff whose salary for that month is paid. */
  salaryPaid: Record<string, string[]>
  /** Edited timetables: class key -> slot id (`period-day`) -> period. Slots not listed use the suggested timetable. */
  timetables: Record<string, Record<string, Period>>
  /** Every school that uses SchoolOS. The first one is the demo school whose dashboard this app shows. */
  clients: Client[]
  /** The plans SchoolOS sells. The SchoolOS team can edit them in the admin panel. */
  plans: Plan[]
}

/** A plan: one fixed price per school per month (never per student). */
export type Plan = {
  id: string; name: string; tagline: string
  /** Rupees per month for the whole school. Ignored when `custom` is true. */
  monthly: number
  /** Enterprise-style plan: the price is agreed with each client. */
  custom?: boolean
  /** Limits included in the price. 99999 or more means unlimited. */
  students: number; staff: number; credits: number
  /** Ids of the modules that come with this plan. */
  modules: string[]
  extras: string[]
}
/** A client school of SchoolOS. */
export type Client = {
  id: string; name: string; city: string; contact: string; phone: string
  plan: string; students: number; status: 'Active' | 'Trial' | 'Paused'; since: string; renewsOn: string
  /** Module switches the SchoolOS team has set for this client. A module not listed follows the plan. */
  modules: Record<string, boolean>
  /** Agreed monthly price, used for custom (Enterprise) plans. */
  price?: number
  /** A plan the school has asked to move to. */
  requestedPlan?: string
}
export const UNLIMITED = 99999
export const DEMO_CLIENT = 'demo'
const BASIC_MODULES = ['attendance', 'fees', 'certificates', 'frontoffice']
const STANDARD_MODULES = [...BASIC_MODULES, 'admissions', 'timetable', 'exams', 'communication', 'homework', 'library', 'parentapp']
const ALL_MODULES = [...STANDARD_MODULES, 'transport', 'insights', 'hr', 'expenses']
/** Placeholder prices and limits: the SchoolOS team changes them in the admin panel. */
export const DEFAULT_PLANS: Plan[] = [
  { id: 'basic', name: 'Basic', tagline: 'For small schools getting started', monthly: 2999, students: 300, staff: 15, credits: 2000, modules: BASIC_MODULES, extras: ['Email support'] },
  { id: 'standard', name: 'Standard', tagline: 'For growing schools that run everything daily', monthly: 5999, students: 800, staff: 40, credits: 10000, modules: STANDARD_MODULES, extras: ['Phone and email support'] },
  { id: 'premium', name: 'Premium', tagline: 'For schools that want it all', monthly: 9999, students: 2000, staff: 100, credits: 30000, modules: ALL_MODULES, extras: ['Priority support and setup help'] },
  { id: 'enterprise', name: 'Enterprise', tagline: 'For school groups and chains', monthly: 0, custom: true, students: UNLIMITED, staff: UNLIMITED, credits: UNLIMITED, modules: ALL_MODULES, extras: ['Many campuses in one account', 'Dedicated account manager', 'Custom modules and integrations'] },
]
/** What a client pays each month. Trials and paused schools are not billed. */
export function clientPrice(client: Client, plans: Plan[]) {
  if (client.status !== 'Active') return 0
  const plan = plans.find(p => p.id === client.plan)
  return plan ? (plan.custom ? client.price ?? 0 : plan.monthly) : 0
}
export const capText = (n: number) => (n >= UNLIMITED ? 'Unlimited' : num(n))

export const STATE_VERSION = 11
export const SCHOOL = { name: 'Delhi Public School', campus: 'Demo Campus', city: 'New Delhi', session: '2026–27' }

/* ---------- dates ---------- */
const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseISO = (s: string) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d) }
export const todayISO = () => iso(new Date())
export const addDays = (s: string, n: number) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d) }
export const diffDays = (a: string, b: string) => Math.round((parseISO(a).getTime() - parseISO(b).getTime()) / 86400000)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const monthName = (m: number) => MONTHS[m]
export const fmtDate = (s: string) => { const d = parseISO(s); return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` }
export const fmtShort = (s: string) => { const d = parseISO(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const fmtLong = (s: string) => new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(parseISO(s))
export function relDay(s: string, today = todayISO()) {
  const n = diffDays(s, today)
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  if (n === -1) return 'Yesterday'
  return n > 0 ? `In ${n} days` : `${-n} days ago`
}
export function timeAgo(isoTime: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(isoTime).getTime()) / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  const days = Math.round(hrs / 24)
  return days === 1 ? 'Yesterday' : `${days} days ago`
}
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

/* ---------- money & numbers ---------- */
const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
export const rupees = (n: number) => `₹${inr.format(Math.round(n))}`
export function rupeesShort(n: number) {
  const a = Math.abs(n)
  if (a >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`
  if (a >= 1e5) return `₹${(n / 1e5).toFixed(a >= 1e6 ? 1 : 2)} L`
  if (a >= 1e3) return `₹${(n / 1e3).toFixed(a >= 1e4 ? 0 : 1)}K`
  return rupees(n)
}
export const num = (n: number) => inr.format(n)
export const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`
export const initials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
export const classKey = (s: { grade: string; section: string }) => `${s.grade}-${s.section}`

/* ---------- deterministic randomness ---------- */
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function hash01(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  return ((h >>> 0) % 100000) / 100000
}

/* ---------- derived: fees ---------- */
export const outstanding = (s: Student) => Math.max(0, s.feeTotal - s.feePaid)
export const overdueDays = (s: Student, today = todayISO()) => (outstanding(s) > 0 && s.dueDate < today ? diffDays(today, s.dueDate) : 0)
export type FeeStatus = 'Paid' | 'Due soon' | 'Overdue'
export const feeStatus = (s: Student, today = todayISO()): FeeStatus => (outstanding(s) <= 0 ? 'Paid' : overdueDays(s, today) > 0 ? 'Overdue' : 'Due soon')
export const feeTone = (f: FeeStatus): Tone => (f === 'Paid' ? 'good' : f === 'Overdue' ? 'danger' : 'warn')

/* ---------- derived: attendance ---------- */
export function defaultMark(s: Student, date: string): AttStatus {
  const r = hash01(s.id + date)
  const p = s.attendance / 100
  return r < p - 0.025 ? 'P' : r < p ? 'L' : 'A'
}
export const markFor = (state: AppState, s: Student, date: string): AttStatus => state.marks[date]?.[s.id] ?? defaultMark(s, date)
export function dayTotals(state: AppState, date: string, list?: Student[]) {
  const pool = list ?? state.students.filter(s => s.status === 'Active')
  let present = 0, absent = 0, late = 0
  for (const s of pool) { const m = markFor(state, s, date); if (m === 'P') present++; else if (m === 'L') late++; else absent++ }
  const total = pool.length
  return { present, absent, late, total, rate: total ? ((present + late) / total) * 100 : 0 }
}
export function schoolDays(count: number, end = todayISO()) {
  const out: string[] = []
  let d = end
  while (out.length < count) { if (parseISO(d).getDay() !== 0) out.unshift(d); d = addDays(d, -1) }
  return out
}

/* ---------- derived: risk (early warning) ---------- */
export type Risk = { score: number; level: 'High' | 'Medium' | 'Low'; reasons: string[] }
export function riskOf(s: Student, today = todayISO()): Risk {
  let score = 0
  const reasons: string[] = []
  if (s.attendance < 75) { score += 50; reasons.push(`Attendance is ${Math.round(s.attendance)}%, below the 75% minimum`) }
  else if (s.attendance < 85) { score += 24; reasons.push(`Attendance slipping to ${Math.round(s.attendance)}%`) }
  const drop = s.prevScore - s.score
  if (s.score > 0 && s.score < 40) { score += 28; reasons.push(`Scored ${s.score}% in the last exam`) }
  else if (s.score > 0 && drop >= 10) { score += 24; reasons.push(`Marks fell ${drop} points since the previous exam`) }
  const od = overdueDays(s, today)
  if (od > 60) { score += 22; reasons.push(`Fees overdue by ${od} days`) }
  else if (od > 30) { score += 14; reasons.push(`Fees overdue by ${od} days`) }
  else if (od > 0) { score += 6 }
  score = Math.min(100, score)
  return { score, level: score >= 50 ? 'High' : score >= 24 ? 'Medium' : 'Low', reasons }
}
export const riskTone = (l: Risk['level']): Tone => (l === 'High' ? 'danger' : l === 'Medium' ? 'warn' : 'good')

/* ---------- derived: collections ---------- */
export function monthlyCollections(state: AppState, months = 6) {
  const now = new Date()
  const out: { key: string; label: string; collected: number }[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push({ key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, label: MONTHS[d.getMonth()], collected: 0 })
  }
  const idx = new Map(out.map((o, i) => [o.key, i]))
  for (const p of state.payments) { const i = idx.get(p.date.slice(0, 7)); if (i !== undefined) out[i].collected += p.amount }
  return out
}
export function feeSummary(state: AppState, today = todayISO()) {
  let billed = 0, paid = 0, overdue = 0, overdueCount = 0, dueSoon = 0
  for (const s of state.students) {
    if (s.status !== 'Active') continue
    billed += s.feeTotal; paid += Math.min(s.feePaid, s.feeTotal)
    const o = outstanding(s)
    if (o > 0) { if (overdueDays(s, today) > 0) { overdue += o; overdueCount++ } else dueSoon += o }
  }
  return { billed, paid, pending: billed - paid, overdue, overdueCount, dueSoon, rate: billed ? (paid / billed) * 100 : 0 }
}

/* ---------- derived: library, payroll ---------- */
export const booksOut = (state: Pick<AppState, 'issues'>, bookId: string) => state.issues.filter(i => i.bookId === bookId && !i.returnedOn).length
export const isOverdue = (i: BookIssue, today = todayISO()) => !i.returnedOn && i.dueOn < today
/** Monthly salary. Demo figures worked out from the role. */
export function salaryOf(s: Staff) {
  const base = s.role === 'Principal' ? 96000 : s.role === 'Vice Principal' ? 78000 : /Teacher|Coach|Counsellor/.test(s.role) ? 42000 : 28000
  return base + Math.round(hash01(s.id) * 16) * 1000
}
export const monthKey = (date = todayISO()) => date.slice(0, 7)
export const monthLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`
export const fmtTime = (isoTime: string) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(isoTime))

/* ---------- export helpers ---------- */
export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows.map(r => r.map(c => { const s = String(c ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 800)
}

/* ---------- timetable (static demo) ---------- */
export const PERIODS = ['08:00', '08:50', '09:40', '10:50', '11:40', '12:30'] as const
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
const SUBJECTS_JR = ['English', 'Mathematics', 'EVS', 'Hindi', 'Art', 'Computer', 'Games']
const SUBJECTS_MID = ['English', 'Mathematics', 'Science', 'Social Science', 'Hindi', 'Computer', 'Games']
const SUBJECTS_SR = ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Economics']
export const subjectsFor = (grade: string) => { const i = GRADES.indexOf(grade as (typeof GRADES)[number]); return i < 5 ? SUBJECTS_JR : i < 10 ? SUBJECTS_MID : SUBJECTS_SR }
export function timetableFor(key: string) {
  const subjects = subjectsFor(key.split('-')[0])
  return PERIODS.map((time, p) => ({ time, cells: WEEKDAYS.map((_, d) => subjects[Math.floor(hash01(`${key}-${p}-${d}`) * subjects.length)]) }))
}
const SUBJECT_TEACHER: Record<string, string> = {
  English: 'Pooja Das', Mathematics: 'Arun Verma', Science: 'Kavita Rao', EVS: 'Sneha Pillai', Hindi: 'Rekha Joshi',
  Art: 'Maria Fernandes', Computer: 'Vikram Jain', 'Computer Science': 'Vikram Jain', Games: 'Imran Sheikh',
  'Social Science': 'Deepak Nair', Physics: 'Sanjay Kulkarni', Chemistry: 'Neha Agarwal', Biology: 'Kavita Rao', Economics: 'Shalini Menon',
}
export const teacherOf = (subject: string) => SUBJECT_TEACHER[subject] ?? 'Staff'
/** Periods any class can have on top of its own subjects. */
export const EXTRA_SUBJECTS = ['Library', 'Music', 'Physical Education', 'Assembly', 'Activity period']
export const slotId = (period: number, day: number) => `${period}-${day}`
/** The timetable a class actually follows: the suggested one, with the school's own edits on top. */
export function timetableOf(state: Pick<AppState, 'timetables'>, key: string): { time: string; cells: Period[] }[] {
  const custom = state.timetables[key]
  return timetableFor(key).map((row, p) => ({
    time: row.time,
    cells: row.cells.map((subject, d): Period => { const id = slotId(p, d); return custom && id in custom ? custom[id] : { subject, teacher: teacherOf(subject) } }),
  }))
}

/* ---------- seed ---------- */
const BOYS = ['Aarav', 'Vivaan', 'Aditya', 'Arjun', 'Ishaan', 'Kabir', 'Reyansh', 'Rohan', 'Dhruv', 'Krish', 'Ayaan', 'Atharv', 'Sai', 'Yash', 'Dev', 'Kunal', 'Nikhil', 'Rahul', 'Samar', 'Veer', 'Zaid', 'Farhan', 'Joel', 'Harsh']
const GIRLS = ['Ananya', 'Diya', 'Meera', 'Saanvi', 'Aadhya', 'Kiara', 'Myra', 'Sara', 'Anika', 'Riya', 'Ishita', 'Tanvi', 'Pooja', 'Nisha', 'Kavya', 'Aisha', 'Zoya', 'Sneha', 'Priya', 'Naina', 'Tara', 'Fatima', 'Maria', 'Simran']
const LAST = ['Sharma', 'Verma', 'Gupta', 'Mehta', 'Kapoor', 'Singh', 'Khan', 'Reddy', 'Nair', 'Iyer', 'Patel', 'Joshi', 'Das', 'Rao', 'Chopra', 'Malhotra', 'Bose', 'Pillai', 'Agarwal', 'Desai', 'Fernandes', 'Sheikh', 'Kulkarni', 'Banerjee', 'Saxena', 'Menon']
const MEN = ['Rajesh', 'Sanjay', 'Amit', 'Vikram', 'Sunil', 'Manoj', 'Deepak', 'Anil', 'Ramesh', 'Imran', 'Thomas', 'Suresh']
const WOMEN = ['Anita', 'Priya', 'Sunita', 'Kavita', 'Neha', 'Shalini', 'Rekha', 'Farah', 'Mary', 'Geeta', 'Pooja', 'Swati']
const AREAS = ['Vasant Kunj', 'Dwarka Sector 12', 'Saket', 'Rohini Sector 9', 'Mayur Vihar', 'Greater Kailash', 'Janakpuri', 'Lajpat Nagar', 'Pitampura', 'Hauz Khas']
const BLOOD = ['A+', 'B+', 'O+', 'AB+', 'A−', 'B−', 'O−']

export const annualFee = (grade: string) => 42000 + GRADES.indexOf(grade as (typeof GRADES)[number]) * 4500

export function buildSeed(): AppState {
  const rnd = mulberry32(20260401)
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)]
  const between = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1))
  const phone = () => `9${between(1000, 9999)} ${between(10000, 99999)}`
  const today = todayISO()
  const year = new Date().getFullYear()

  const students: Student[] = []
  const payments: Payment[] = []
  let seq = 1000
  let receipt = 48200

  GRADES.forEach((grade, gi) => {
    SECTIONS.forEach(section => {
      for (let roll = 1; roll <= 26; roll++) {
        seq++
        const gender = rnd() < 0.52 ? 'M' : 'F'
        const last = pick(LAST)
        const name = `${pick(gender === 'M' ? BOYS : GIRLS)} ${last}`
        const father = rnd() < 0.62
        const guardian = `${pick(father ? MEN : WOMEN)} ${last}`
        const id = `stu_${seq}`

        const ar = rnd()
        const attendance = ar < 0.045 ? between(58, 74) : ar < 0.13 ? between(75, 84) : between(91, 99)
        const base = attendance < 75 ? between(34, 62) : between(52, 96)
        const sr = rnd()
        const delta = sr < 0.09 ? between(10, 22) : between(-9, 6)
        const score = Math.max(28, Math.min(98, base))
        const prevScore = Math.max(30, Math.min(99, score + delta))
        const drift = attendance < 85 ? 1.6 : 0
        const attendanceTrend = Array.from({ length: 8 }, (_, w) => Math.max(40, Math.min(100, Math.round(attendance + (7 - w) * drift + (rnd() - 0.5) * 7))))

        const annual = annualFee(grade)
        const inst = Math.round(annual / 4)
        const feeTotal = inst * 3
        const fr = rnd()
        let feePaid = feeTotal
        let dueDate = addDays(today, between(18, 40))
        if (fr >= 0.74 && fr < 0.885) { feePaid = feeTotal - inst; dueDate = addDays(today, between(2, 16)) }
        else if (fr >= 0.885) { feePaid = feeTotal - inst * (rnd() < 0.3 ? 2 : 1) + (rnd() < 0.3 ? Math.round(inst / 2000) * 1000 : 0); dueDate = addDays(today, -between(3, 96)) }

        const paidInst = Math.max(0, Math.floor(feePaid / inst))
        let left = feePaid
        for (let k = 0; k < Math.max(paidInst, feePaid > 0 ? 1 : 0); k++) {
          const amount = k === Math.max(paidInst, 1) - 1 ? left : inst
          if (amount <= 0) break
          left -= amount
          receipt++
          const mr = rnd()
          payments.push({
            id: `pay_${receipt}`, receiptNo: `RCP-${receipt}`, studentId: id, amount,
            mode: mr < 0.46 ? 'UPI' : mr < 0.68 ? 'Bank transfer' : mr < 0.82 ? 'Card' : mr < 0.94 ? 'Cash' : 'Cheque',
            date: addDays(today, -between(0, 248)), note: `Installment ${k + 1}`,
          })
        }

        students.push({
          id, admissionNo: `ADM-${year}-${seq}`, name, gender, grade, section, roll,
          dob: `${year - 6 - gi}-${pad(between(1, 12))}-${pad(between(1, 28))}`, bloodGroup: pick(BLOOD),
          guardian, relation: father ? 'Father' : 'Mother', phone: phone(),
          email: `${guardian.split(' ')[0].toLowerCase()}.${last.toLowerCase()}@example.com`,
          address: `${between(2, 240)}, ${pick(AREAS)}, New Delhi`,
          status: rnd() < 0.025 ? 'Inactive' : 'Active', joinedOn: `${year - between(0, Math.min(gi, 6))}-04-${pad(between(1, 20))}`,
          attendance, attendanceTrend, score, prevScore, feeTotal, feePaid, dueDate,
          route: rnd() < 0.38 ? pick(ROUTES) : null,
        })
      }
    })
  })
  payments.sort((a, b) => (a.date < b.date ? 1 : -1))

  const staffSeed: [string, string, string, string][] = [
    ['Dr. Meenakshi Iyer', 'Principal', 'Leadership', 'Whole school'], ['Rohit Malhotra', 'Vice Principal', 'Leadership', 'IX – XII'],
    ['Arun Verma', 'Mathematics Teacher', 'Mathematics', 'VII-A, VIII-B, X-A'], ['Kavita Rao', 'Science Teacher', 'Science', 'IX-B, X-A, VIII-A'],
    ['Pooja Das', 'English Teacher', 'Languages', 'VI-A, VII-A, VII-B'], ['Vikram Jain', 'Computer Science Teacher', 'Computer Science', 'XI-A, XII-A, IX-A'],
    ['Rekha Joshi', 'Hindi Teacher', 'Languages', 'V-A, VI-B, VIII-A'], ['Deepak Nair', 'Social Science Teacher', 'Humanities', 'VIII-B, IX-A, X-B'],
    ['Sanjay Kulkarni', 'Physics Teacher', 'Science', 'XI-A, XI-B, XII-A'], ['Neha Agarwal', 'Chemistry Teacher', 'Science', 'XI-B, XII-A, XII-B'],
    ['Shalini Menon', 'Economics Teacher', 'Commerce', 'XI-B, XII-B'], ['Sneha Pillai', 'Primary Teacher', 'Primary', 'II-A, III-A'],
    ['Maria Fernandes', 'Art Teacher', 'Arts', 'I – VIII'], ['Imran Sheikh', 'Sports Coach', 'Physical Education', 'Whole school'],
    ['Geeta Saxena', 'Primary Teacher', 'Primary', 'I-A, I-B'], ['Thomas Bose', 'Music Teacher', 'Arts', 'I – X'],
    ['Farah Khan', 'Counsellor', 'Student Support', 'Whole school'], ['Suresh Reddy', 'Accountant', 'Accounts', 'Fee office'],
    ['Anita Kapoor', 'Admissions Officer', 'Front Office', 'Admissions'], ['Manoj Singh', 'Transport Incharge', 'Operations', 'Fleet of 6'],
    ['Swati Desai', 'Librarian', 'Library', 'Library'], ['Ramesh Gupta', 'Lab Assistant', 'Science', 'Labs 1 – 4'],
  ]
  const staff: Staff[] = staffSeed.map(([name, role, department, classes], i) => ({
    id: `EMP-${pad(i + 11)}`, name, role, department, classes, phone: phone(),
    email: `${name.replace('Dr. ', '').split(' ').join('.').toLowerCase()}@dps-demo.example.com`,
    status: i === 4 || i === 13 ? 'On leave' : 'Present', joinedOn: `${year - between(1, 12)}-0${between(4, 7)}-01`,
  }))

  const stagePlan: [string, number][] = [['Enquiry', 11], ['Application', 8], ['Assessment', 6], ['Offer', 5], ['Enrolled', 6]]
  const notes = ['Asked about transport to Dwarka', 'Sibling already studies in VI-A', 'Wants a campus tour on Saturday', 'Comparing with two other schools', 'Interested in sports programme', 'Requested fee structure on WhatsApp', 'Relocating from Pune in March', 'Follow up after board results']
  const leads: Lead[] = []
  let leadSeq = 300
  stagePlan.forEach(([stage, count], si) => {
    for (let i = 0; i < count; i++) {
      leadSeq++
      const last = pick(LAST)
      const girl = rnd() < 0.5
      const fr = rnd()
      leads.push({
        id: `lead_${leadSeq}`, child: `${pick(girl ? GIRLS : BOYS)} ${last}`, guardian: `${pick(rnd() < 0.5 ? MEN : WOMEN)} ${last}`,
        phone: phone(), grade: pick(['I', 'I', 'II', 'III', 'VI', 'VI', 'IX', 'XI', 'XI']), source: pick(LEAD_SOURCES), stage,
        createdOn: addDays(today, -between(1 + si * 5, 9 + si * 9)),
        followUp: stage === 'Enrolled' ? null : addDays(today, fr < 0.1 ? -between(1, 4) : fr < 0.3 ? 0 : between(1, 9)),
        note: pick(notes), owner: pick(['Anita Kapoor', 'Rohit Malhotra', 'Anita Kapoor']),
      })
    }
  })
  for (let i = 0; i < 4; i++) {
    leadSeq++
    const last = pick(LAST)
    leads.push({
      id: `lead_${leadSeq}`, child: `${pick(BOYS)} ${last}`, guardian: `${pick(WOMEN)} ${last}`, phone: phone(), grade: pick(['I', 'VI', 'IX']),
      source: pick(LEAD_SOURCES), stage: pick(['Enquiry', 'Application', 'Offer']), createdOn: addDays(today, -between(20, 60)),
      followUp: null, note: pick(['Chose a school closer to home', 'Fee budget did not match', 'Did not respond after 3 follow-ups']), owner: 'Anita Kapoor', lost: true,
    })
  }

  const activeCount = students.filter(s => s.status === 'Active').length
  const ago = (mins: number) => new Date(Date.now() - mins * 60000).toISOString()
  const broadcasts: Broadcast[] = [
    { id: 'bc_5', title: 'Parent–Teacher Meeting on Saturday', body: 'Dear parent, the PTM for all classes is on Saturday, 9:00 am – 1:00 pm. Please carry the report card.', audience: 'All parents', channels: ['WhatsApp', 'SMS'], sentOn: ago(60 * 26), recipients: activeCount, delivered: Math.round(activeCount * 0.986), read: Math.round(activeCount * 0.81) },
    { id: 'bc_4', title: 'Fee reminder – Term 3', body: 'Dear parent, the Term 3 fee is due. Pay online using the link below to avoid late charges.', audience: 'Parents with pending fees', channels: ['WhatsApp'], sentOn: ago(60 * 24 * 4), recipients: 184, delivered: 181, read: 152 },
    { id: 'bc_3', title: 'Winter uniform from Monday', body: 'Students must wear the winter uniform starting Monday. The uniform shop is open 8 am – 2 pm.', audience: 'All parents', channels: ['App notification', 'SMS'], sentOn: ago(60 * 24 * 9), recipients: activeCount, delivered: Math.round(activeCount * 0.992), read: Math.round(activeCount * 0.74) },
    { id: 'bc_2', title: 'Bus Route 4 running 20 minutes late', body: 'Route 4 is delayed by about 20 minutes this morning because of road work near Ring Road.', audience: 'Route 4 · West parents', channels: ['WhatsApp', 'App notification'], sentOn: ago(60 * 24 * 12), recipients: 42, delivered: 42, read: 40 },
  ]
  const announcements: Announcement[] = [
    { id: 'an_4', title: 'Annual Sports Day', body: 'Registrations close this Friday. House captains to submit team lists to Mr. Sheikh.', audience: 'All students', priority: 'High', date: addDays(today, -2), status: 'Published' },
    { id: 'an_3', title: 'Parent–Teacher Meeting', body: 'PTM for all classes this Saturday, 9:00 am to 1:00 pm.', audience: 'Parents', priority: 'Normal', date: addDays(today, -3), status: 'Published' },
    { id: 'an_2', title: 'Winter uniform notice', body: 'Winter uniform is compulsory from Monday.', audience: 'All students', priority: 'Normal', date: addDays(today, -6), status: 'Published' },
    { id: 'an_1', title: 'Science exhibition call for projects', body: 'Draft notice for classes VI – X. Add submission deadline before publishing.', audience: 'Classes VI – X', priority: 'Normal', date: today, status: 'Draft' },
  ]
  const hol = (name: string, m: number, d: number, y: number, category: string, len = 1): Holiday => {
    const date = `${y}-${pad(m)}-${pad(d)}`
    return { id: `hol_${y}_${m}_${d}`, name, date, endDate: addDays(date, len - 1), category }
  }
  const holidays: Holiday[] = [year, year + 1].flatMap(y => [
    hol('Republic Day', 1, 26, y, 'National holiday'), hol('Holi', 3, y === 2026 ? 4 : 22, y, 'Festival'),
    hol('Summer break', 5, 18, y, 'School break', 42), hol('Independence Day', 8, 15, y, 'National holiday'),
    hol('Gandhi Jayanti', 10, 2, y, 'National holiday'), hol('Diwali break', y === 2026 ? 11 : 10, y === 2026 ? 6 : 27, y, 'Festival', 5),
    hol('Christmas', 12, 25, y, 'Festival'), hol('Winter break', 12, 28, y, 'School break', 6),
  ])

  const notifications: Notice[] = [
    { id: 'n1', title: 'Some classes have not taken attendance', body: 'Open Attendance to see which classes are still pending today.', time: ago(18), read: false, kind: 'warn', link: '/attendance' },
    { id: 'n2', title: 'Overdue fees need a reminder', body: 'Send every late family a payment link in one click.', time: ago(55), read: false, kind: 'danger', link: '/fees' },
    { id: 'n3', title: 'New admission enquiries', body: '3 enquiries came in from the website since yesterday.', time: ago(140), read: false, kind: 'accent', link: '/admissions' },
    { id: 'n4', title: 'Bus Route 2 is running late', body: 'About 12 minutes behind schedule near Saket.', time: ago(190), read: true, kind: 'warn', link: '/bus-tracking' },
    { id: 'n5', title: 'Unit Test 3 results are ready to publish', body: 'All marks are entered for classes VI – X.', time: ago(60 * 20), read: true, kind: 'good', link: '/examinations' },
  ]
  const recent = payments[0]
  const recentStudent = students.find(s => s.id === recent.studentId)!
  const activity: Activity[] = [
    { id: 'a1', title: 'Fee payment received', detail: `${rupees(recent.amount)} from ${recentStudent.name} · ${recent.mode}`, time: ago(12), kind: 'fee' },
    { id: 'a2', title: 'Attendance submitted', detail: 'VIII-B by Arun Verma', time: ago(34), kind: 'attendance' },
    { id: 'a3', title: 'New enquiry added', detail: `${leads[0].child} for Class ${leads[0].grade} · ${leads[0].source}`, time: ago(70), kind: 'admission' },
    { id: 'a4', title: 'Message sent to parents', detail: 'Parent–Teacher Meeting on Saturday', time: ago(60 * 26), kind: 'message' },
    { id: 'a5', title: 'Exam results entered', detail: 'Unit Test 3 · Class X Mathematics', time: ago(60 * 30), kind: 'exam' },
  ]
  const buses: Bus[] = ROUTES.map((route, i) => ({
    id: `bus_${i + 1}`, plate: `DL 1PC ${[2048, 7712, 5521, 3390, 8104, 6627][i]}`, route,
    driver: ['Rajesh Kumar', 'Mohit Singh', 'Sanjay Das', 'Harpal Singh', 'Naveen Yadav', 'Irfan Ali'][i], phone: phone(),
    status: (['On route', 'Delayed', 'On route', 'No signal', 'At school', 'On route'] as const)[i],
    progress: [0.34, 0.58, 0.72, 0.41, 1, 0.16][i], capacity: 50, eta: ['12 min', '26 min', '7 min', '—', 'Arrived', '31 min'][i],
  }))

  /* paperwork modules. Seeded after everything else so the numbers above never change. */
  const activeStudents = students.filter(s => s.status === 'Active')
  const books: Book[] = ([
    ['The Jungle Book', 'Rudyard Kipling', 'Story books', 4], ['Malgudi Days', 'R. K. Narayan', 'Story books', 5], ['Wings of Fire', 'A. P. J. Abdul Kalam', 'Biography', 6],
    ['Panchatantra Stories', 'Vishnu Sharma', 'Story books', 5], ['Godan', 'Munshi Premchand', 'Hindi', 3], ['Concepts of Physics, Part 1', 'H. C. Verma', 'Science', 4],
    ['Mathematics for Class X', 'R. D. Sharma', 'Mathematics', 5], ['The Discovery of India', 'Jawaharlal Nehru', 'History', 2], ['Oxford Student Atlas', 'Oxford', 'Reference', 6],
    ['A Brief History of Time', 'Stephen Hawking', 'Science', 2], ['Swami and Friends', 'R. K. Narayan', 'Story books', 4], ['My Experiments with Truth', 'M. K. Gandhi', 'Biography', 3],
    ['Madhushala', 'Harivansh Rai Bachchan', 'Hindi', 2], ['Oxford English Dictionary', 'Oxford', 'Reference', 5], ['Feluda Stories', 'Satyajit Ray', 'Story books', 3], ['India After Gandhi', 'Ramachandra Guha', 'History', 2],
  ] as [string, string, string, number][]).map(([title, author, category, copies], i) => ({ id: `book_${i + 1}`, title, author, category, copies }))
  const issues: BookIssue[] = Array.from({ length: 20 }, (_, i) => {
    const out = i < 14
    const issuedOn = addDays(today, -(out ? between(1, 23) : between(18, 60)))
    const dueOn = addDays(issuedOn, 14)
    return { id: `iss_${i + 1}`, bookId: books[i % books.length].id, studentId: pick(activeStudents).id, issuedOn, dueOn, returnedOn: out ? null : addDays(issuedOn, between(4, 13)) }
  })
  const homework: Homework[] = ([
    ['VI-A', 'Mathematics', 'Fractions: exercise 4.2', 'Questions 1 to 12, in the notebook.', -1, 1], ['VII-A', 'English', 'Write a letter to a friend', 'About your winter holiday plans, in 120 words.', 0, 2],
    ['VIII-B', 'Science', 'Draw and label a plant cell', 'On an A4 sheet. Use colours.', -2, 0], ['IX-A', 'Social Science', 'Map work: rivers of India', 'Mark the five major rivers on the outline map.', 0, 3],
    ['X-A', 'Mathematics', 'Quadratic equations worksheet', 'Solve all 15 questions and show the steps.', -1, 0], ['V-A', 'EVS', 'Collect five types of leaves', 'Paste them in the scrapbook and write their names.', -3, 1],
    ['III-B', 'Hindi', 'Learn the poem on page 34', 'Be ready to recite it in class.', 0, 4], ['XI-A', 'Physics', 'Numericals on laws of motion', 'Questions 5.1 to 5.14 from the textbook.', -1, 2],
    ['X-B', 'English', 'Read chapter 6 and write a summary', 'One page, in your own words.', -4, -1], ['VII-B', 'Computer', 'Make a five-slide presentation', 'Topic: my favourite festival.', 0, 5],
    ['VI-A', 'English', 'Spelling practice: unit 5 words', 'Write each word three times. Test on Monday.', 0, 0], ['VI-A', 'Science', 'Read chapter 7: Getting to know plants', 'Write five new words you learnt.', 0, 2],
    ['VI-A', 'Social Science', 'Draw the map of India', 'Mark your state and its capital.', -6, -3], ['VII-A', 'Mathematics', 'Integers: exercise 1.3', 'Questions 1 to 10, in the notebook.', -1, 1],
  ] as [string, string, string, string, number, number][]).map(([key, subject, title, details, from, due], i) => ({
    id: `hw_${i + 1}`, classKey: key, subject, title, details, teacher: teacherOf(subject), assignedOn: addDays(today, from), dueOn: addDays(today, due),
  }))
  const certificates: Certificate[] = ([
    ['Bonafide certificate', 'Passport application', -2], ['Student ID card', 'New admission', -3], ['Bonafide certificate', 'Bank account opening', -6],
    ['Character certificate', 'Scholarship form', -9], ['Transfer certificate', 'Family moving to Bengaluru', -14], ['Bonafide certificate', 'Railway concession', -19],
  ] as [string, string, number][]).map(([kind, purpose, ago], i) => ({ id: `cert_${2406 - i}`, serial: `CERT-${2406 - i}`, studentId: pick(activeStudents).id, kind, purpose, issuedOn: addDays(today, ago) }))
  const leaves: LeaveRequest[] = ([
    [2, 'Casual leave', 3, 4, 'Family function in Jaipur', 'Pending'], [7, 'Earned leave', 10, 14, 'Travelling home to Kerala', 'Pending'], [11, 'Half day', 1, 1, 'Doctor appointment in the afternoon', 'Pending'],
    [4, 'Sick leave', -1, 1, 'Viral fever, doctor advised rest', 'Approved'], [13, 'Casual leave', 0, 0, 'Personal work', 'Approved'], [5, 'Casual leave', -20, -19, 'Cousin’s wedding', 'Approved'],
    [9, 'Casual leave', -12, -11, 'Asked to pick other dates because of exam week', 'Rejected'],
  ] as [number, string, number, number, string, LeaveRequest['status']][]).map(([si, kind, from, to, reason, status], i) => ({ id: `lv_${i + 1}`, staffId: staff[si].id, kind, from: addDays(today, from), to: addDays(today, to), reason, status }))
  const visitors: Visitor[] = ([
    ['Rakesh Bansal', 'Meet a teacher', 'Arun Verma', 25, null], ['Mohd. Arif', 'Admission enquiry', 'Anita Kapoor', 50, null], ['Sunita Arora', 'Fee payment', 'Fee office', 70, 45],
    ['Blue Star Couriers', 'Delivery or vendor', 'Front office', 95, 90], ['Preeti Sinha', 'Meet a teacher', 'Kavita Rao', 130, 100], ['Vinod Electricals', 'Delivery or vendor', 'Manoj Singh', 180, 120],
    ['Harish Chandra', 'Official visit', 'Dr. Meenakshi Iyer', 60 * 26, 60 * 25], ['Lata Mishra', 'Admission enquiry', 'Anita Kapoor', 60 * 28, 60 * 27.5],
  ] as [string, string, string, number, number | null][]).map(([name, purpose, meeting, inMins, outMins], i) => ({ id: `vis_${i + 1}`, name, phone: phone(), purpose, meeting, inTime: ago(inMins), outTime: outMins === null ? null : ago(outMins) }))
  const gatePasses: GatePass[] = (['Doctor appointment', 'Not feeling well', 'Family function'] as const).map((reason, i) => {
    const s = pick(activeStudents)
    return { id: `gp_${1043 - i}`, passNo: `GP-${1043 - i}`, studentId: s.id, pickedBy: `${s.guardian} (${s.relation})`, reason, time: ago([40, 115, 60 * 25][i]) }
  })
  const monthStart = `${today.slice(0, 8)}01`
  const lastMonthEnd = addDays(monthStart, -1)
  const expenses: Expense[] = ([
    [addDays(today, -1), 'Electricity & water', 'Electricity bill', 'BSES Rajdhani', 48600, 'Bank transfer'], [addDays(today, -2), 'Stationery & printing', 'Exam answer sheets, 4,000 pieces', 'Gupta Stationers', 12400, 'UPI'],
    [addDays(today, -3), 'Maintenance & repairs', 'Water cooler repair, Block B', 'CoolCare Services', 3800, 'Cash'], [addDays(today, -4), 'Transport & fuel', 'Diesel for 6 buses', 'Indian Oil pump, Saket', 38200, 'Card'],
    [lastMonthEnd, 'Salaries', `Staff salaries for ${MONTHS[parseISO(lastMonthEnd).getMonth()]}`, `${staff.length} staff members`, staff.reduce((a, s) => a + salaryOf(s), 0), 'Bank transfer'],
    [addDays(today, -6), 'Events & activities', 'Sports Day medals and trophies', 'Champion Sports', 16500, 'UPI'], [addDays(today, -8), 'Lab & library', 'Chemistry lab chemicals', 'Scientific Traders', 9200, 'Bank transfer'],
    [addDays(today, -9), 'Maintenance & repairs', 'Classroom fans, 6 replaced', 'Sharma Electricals', 10800, 'Cash'], [addDays(today, -11), 'Other', 'Drinking water cans', 'Aqua Fresh', 2400, 'Cash'],
    [addDays(today, -13), 'Stationery & printing', 'Printer cartridges', 'Gupta Stationers', 5600, 'UPI'], [addDays(today, -15), 'Transport & fuel', 'Bus servicing, Route 2', 'City Motor Works', 14200, 'Bank transfer'],
    [addDays(today, -18), 'Lab & library', 'Library books, 40 titles', 'National Book House', 18900, 'Cheque'], [addDays(today, -21), 'Electricity & water', 'Water tanker', 'Delhi Jal Board', 3200, 'Cash'],
    [addDays(today, -24), 'Events & activities', 'Annual Day stage and sound', 'Rhythm Events', 42000, 'Bank transfer'], [addDays(today, -27), 'Maintenance & repairs', 'Painting of the junior wing', 'Verma Contractors', 56000, 'Cheque'],
    [addDays(today, -33), 'Electricity & water', 'Electricity bill', 'BSES Rajdhani', 52300, 'Bank transfer'], [addDays(today, -36), 'Transport & fuel', 'Diesel for 6 buses', 'Indian Oil pump, Saket', 36900, 'Card'],
  ] as [string, string, string, string, number, string][]).map(([date, category, title, paidTo, amount, mode], i) => ({ id: `exp_${i + 1}`, date, category, title, paidTo, amount, mode })).sort((a, b) => (a.date < b.date ? 1 : -1))

  const allKeys = GRADES.flatMap(g => SECTIONS.map(s => `${g}-${s}`))
  const pendingKeys = ['III-B', 'VII-A', 'IX-B', 'XI-A']

  return {
    version: STATE_VERSION, students, staff, payments, leads, broadcasts, announcements, holidays, notifications, activity, buses,
    marks: {}, submitted: { [today]: allKeys.filter(k => !pendingKeys.includes(k)) }, reminders: {},
    setup: { dismissed: false, attendance: false, message: false, payment: false, enquiry: false },
    seq: { student: seq, receipt, lead: leadSeq, cert: 2406, pass: 1043 },
    books, issues, homework, certificates, leaves, visitors, gatePasses, expenses, salaryPaid: {},
    timetables: {}, plans: DEFAULT_PLANS.map(p => ({ ...p, modules: [...p.modules], extras: [...p.extras] })),
    clients: [
      { id: DEMO_CLIENT, name: SCHOOL.name, city: SCHOOL.city, contact: 'Dr. Meenakshi Iyer', phone: '98110 24680', plan: 'premium', students: activeStudents.length, status: 'Active', since: addDays(today, -410), renewsOn: addDays(today, 26), modules: {} },
      { id: 'c2', name: 'Sunrise International School', city: 'Pune', contact: 'Rohit Deshmukh', phone: '98220 11873', plan: 'enterprise', students: 2850, status: 'Active', since: addDays(today, -620), renewsOn: addDays(today, 12), modules: {}, price: 24000 },
      { id: 'c3', name: 'Silver Oak Academy', city: 'Mumbai', contact: 'Farah Khan', phone: '98190 55214', plan: 'standard', students: 540, status: 'Active', since: addDays(today, -300), renewsOn: addDays(today, 18), modules: {} },
      { id: 'c4', name: 'Modern Vidya Niketan', city: 'Lucknow', contact: 'Sandeep Tiwari', phone: '94150 78231', plan: 'standard', students: 720, status: 'Active', since: addDays(today, -210), renewsOn: addDays(today, 9), modules: {}, requestedPlan: 'premium' },
      { id: 'c5', name: 'Riverdale High School', city: 'Ahmedabad', contact: 'Hetal Shah', phone: '98250 40917', plan: 'premium', students: 1240, status: 'Active', since: addDays(today, -480), renewsOn: addDays(today, 21), modules: {} },
      { id: 'c6', name: 'Greenwood Public School', city: 'Jaipur', contact: 'Anil Rathore', phone: '94140 62358', plan: 'basic', students: 210, status: 'Active', since: addDays(today, -150), renewsOn: addDays(today, 4), modules: {} },
      { id: 'c7', name: 'Maple Leaf Public School', city: 'Udaipur', contact: 'Kavita Mehta', phone: '94141 90362', plan: 'basic', students: 260, status: 'Active', since: addDays(today, -95), renewsOn: addDays(today, 15), modules: { communication: true } },
      { id: 'c8', name: 'Bright Future Academy', city: 'Bhopal', contact: 'Imran Qureshi', phone: '98930 27745', plan: 'standard', students: 460, status: 'Paused', since: addDays(today, -340), renewsOn: addDays(today, -6), modules: {} },
      { id: 'c9', name: 'Little Scholars School', city: 'Indore', contact: 'Neha Jain', phone: '98260 13489', plan: 'basic', students: 180, status: 'Trial', since: addDays(today, -8), renewsOn: addDays(today, 6), modules: {} },
    ],
  }
}
