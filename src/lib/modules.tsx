import { useMemo } from 'react'
import {
  BookOpen, Briefcase, Bus, CalendarDays, ClipboardCheck, DoorOpen, FileBadge, FileCheck2, HandCoins, IndianRupee, MessageSquare, NotebookPen, Smartphone, Sparkles, UserPlus,
  type LucideIcon,
} from 'lucide-react'
import type { Hue } from '../components/ui'
import { DEMO_CLIENT, type Client, type Plan } from './data'
import { useStore } from './store'

/**
 * SchoolOS is made of modules. Each module replaces one piece of a school's paperwork.
 * - The SchoolOS team sells plans (Basic, Standard, Premium, Enterprise); a plan decides which modules a school gets.
 * - In the admin panel the SchoolOS team can also add or remove a single module for one client.
 * - A module a school does not have leaves its menu, search, Home and student profiles. Its data is kept.
 */
export type ModuleId =
  | 'attendance' | 'fees' | 'certificates' | 'frontoffice'
  | 'admissions' | 'timetable' | 'exams' | 'communication' | 'homework' | 'library' | 'parentapp'
  | 'transport' | 'insights' | 'hr' | 'expenses'

export type ModuleDef = {
  id: ModuleId; name: string; tagline: string
  /** The register, file or manual job this module takes over. */
  replaces: string
  includes: string[]
  /** Pages that belong to this module. */
  paths: string[]; hue: Hue; icon: LucideIcon
}

export const MODULES: ModuleDef[] = [
  {
    id: 'attendance', name: 'Attendance', icon: ClipboardCheck, hue: 'indigo', paths: ['/attendance'],
    tagline: 'Teachers mark a whole class in under a minute.', replaces: 'The paper attendance register',
    includes: ['Daily class attendance', 'Absence alerts to parents', 'Attendance history per student'],
  },
  {
    id: 'fees', name: 'Fees & payments', icon: IndianRupee, hue: 'mint', paths: ['/fees', '/payments'],
    tagline: 'Collect fees, print receipts and remind late families.', replaces: 'Receipt books and the fee ledger',
    includes: ['Fee collection with receipts', 'Reminders with a payment link', 'Payment history and export'],
  },
  {
    id: 'certificates', name: 'Certificates & ID cards', icon: FileBadge, hue: 'violet', paths: ['/certificates'],
    tagline: 'Print a bonafide, TC or ID card in a few seconds.', replaces: 'Typing each certificate by hand',
    includes: ['Bonafide, character and transfer certificates', 'Student ID cards', 'Register of everything issued'],
  },
  {
    id: 'frontoffice', name: 'Front office', icon: DoorOpen, hue: 'teal', paths: ['/front-office'],
    tagline: 'Know who came in and which student left early.', replaces: 'The visitor register and gate-pass slips',
    includes: ['Visitor check-in and check-out', 'Gate passes for early pick-up', 'Search past visits'],
  },
  {
    id: 'admissions', name: 'Admissions', icon: UserPlus, hue: 'amber', paths: ['/admissions'],
    tagline: 'Follow every enquiry from the first phone call to a confirmed seat.', replaces: 'The enquiry register',
    includes: ['Enquiry pipeline', 'Call-back reminders', 'One-click enrolment'],
  },
  {
    id: 'timetable', name: 'Timetable', icon: CalendarDays, hue: 'sky', paths: ['/timetable'],
    tagline: 'Build and change the weekly schedule for every class.', replaces: 'Timetable charts on paper',
    includes: ['Weekly timetable per class', 'Change any period in two clicks', 'Copy a timetable to another class'],
  },
  {
    id: 'exams', name: 'Exams & results', icon: FileCheck2, hue: 'violet', paths: ['/examinations'],
    tagline: 'Schedule exams and publish report cards to parents.', replaces: 'Marks registers and hand-written report cards',
    includes: ['Exam schedule', 'Publish results', 'Marks on the student profile'],
  },
  {
    id: 'communication', name: 'Parent communication', icon: MessageSquare, hue: 'pink', paths: ['/messages', '/announcements', '/holidays'],
    tagline: 'Reach parents on WhatsApp, SMS or the parent app.', replaces: 'Printed circulars and diary notes',
    includes: ['Messages with ready templates', 'Notice board', 'Holiday calendar'],
  },
  {
    id: 'homework', name: 'Homework & class diary', icon: NotebookPen, hue: 'amber', paths: ['/homework'],
    tagline: 'Teachers post homework once; every parent sees it.', replaces: 'The student diary',
    includes: ['Homework by class and subject', 'Due dates parents can see', 'History for every class'],
  },
  {
    id: 'library', name: 'Library', icon: BookOpen, hue: 'sky', paths: ['/library'],
    tagline: 'Issue and return books, and see what is overdue.', replaces: 'The library issue register',
    includes: ['Book catalogue', 'Issue and return in one click', 'Overdue list'],
  },
  {
    id: 'parentapp', name: 'Parent app', icon: Smartphone, hue: 'mint', paths: ['/parent-app'],
    tagline: 'Parents see attendance, homework, fees and notices on their phone.', replaces: 'Parents calling the office for every small thing',
    includes: ['Today’s attendance, homework and notices for their child', 'Fee dues and receipts', 'Opens from a link, nothing to install'],
  },
  {
    id: 'transport', name: 'Transport', icon: Bus, hue: 'teal', paths: ['/transport', '/bus-tracking'],
    tagline: 'Manage buses and routes, and show parents where the bus is.', replaces: 'Bus lists and phone calls to drivers',
    includes: ['Buses, routes and drivers', 'Live bus tracking', 'Delay alerts to parents'],
  },
  {
    id: 'insights', name: 'Insights & reports', icon: Sparkles, hue: 'rose', paths: ['/insights', '/reports'],
    tagline: 'Early warnings and ready-made reports for the principal.', replaces: 'Making reports by hand in Excel',
    includes: ['Students who need support', 'Fee and admission outlook', 'Excel-ready reports'],
  },
  {
    id: 'hr', name: 'Staff leave & payroll', icon: Briefcase, hue: 'indigo', paths: ['/staff-hr'],
    tagline: 'Approve leave and pay salaries without a spreadsheet.', replaces: 'Leave applications and the salary register',
    includes: ['Leave requests and approvals', 'Monthly salary list', 'Mark salaries as paid'],
  },
  {
    id: 'expenses', name: 'Expenses', icon: HandCoins, hue: 'rose', paths: ['/expenses'],
    tagline: 'Record every rupee the school spends.', replaces: 'The cash book and loose bills',
    includes: ['Daily expenses by category', 'Money in against money out', 'Export for your accountant'],
  },
]

/** In every plan: every school needs these. */
export const CORE_INCLUDES = ['Home dashboard', 'Students', 'Teachers & staff', 'Classes & subjects', 'Academic sessions', 'Settings']

/** Not built yet. Listed so the SchoolOS team and schools can see what is coming. */
export const ROADMAP: { name: string; replaces: string }[] = [
  { name: 'Parent app on Play Store and App Store', replaces: 'Opening the parent app from a link every time' },
  { name: 'Online fee payment (UPI and cards)', replaces: 'Parents queuing at the fee counter' },
  { name: 'Online admission form', replaces: 'Paper admission forms' },
  { name: 'Hostel', replaces: 'Room and mess registers' },
  { name: 'Inventory & assets', replaces: 'The stock register' },
  { name: 'Health room', replaces: 'The medical register' },
  { name: 'Online classes & study material', replaces: 'Photocopied notes' },
  { name: 'Events & activities', replaces: 'Consent slips and event lists' },
  { name: 'Biometric and RFID attendance', replaces: 'Calling out names every morning' },
  { name: 'AI report-card remarks', replaces: 'Writing the same remarks for every student' },
  { name: 'Automatic timetable maker', replaces: 'Days spent balancing teachers and periods' },
  { name: 'WhatsApp helpdesk for parents', replaces: 'Repeated phone calls about fees and dates' },
]

/** "The paper register" -> "the paper register", keeping names like Excel as they are. */
export const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
export const POPULAR_PLAN = 'standard'
/** Paying for a year costs this many months, so two months are free. */
export const YEARLY_MONTHS = 10

export const moduleOfPath = (path: string) => MODULES.find(m => m.paths.includes(path.split('?')[0]))?.id
export const planOf = (plans: Plan[], id?: string) => plans.find(p => p.id === id) ?? plans[plans.length - 1]
/** The cheapest plan that includes a module. */
export const planWith = (plans: Plan[], id: ModuleId) => plans.find(p => p.modules.includes(id))
/** Does this client have this module? The SchoolOS team's own switch wins over the plan. */
export const clientHas = (client: Client, plan: Plan, id: ModuleId) => client.modules[id] ?? plan.modules.includes(id)

/** Modules and plan of the school whose dashboard is open. */
export function useModules() {
  const { state, actions } = useStore()
  return useMemo(() => {
    const client = state.clients.find(c => c.id === DEMO_CLIENT) ?? state.clients[0]
    const plan = planOf(state.plans, client.plan)
    const inPlan = (id: ModuleId) => plan.modules.includes(id)
    const on = (id: ModuleId) => clientHas(client, plan, id)
    /** True for core pages and for pages whose module the school has. */
    const pathOn = (path: string) => { const id = moduleOfPath(path); return !id || on(id) }
    return { client, plan, plans: state.plans, inPlan, on, pathOn, requestPlan: actions.requestPlan, count: MODULES.filter(m => on(m.id)).length }
  }, [state.clients, state.plans, actions])
}
