import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Bell, Blocks, BookOpen, Briefcase, Bus, CalendarClock, CalendarDays, CalendarHeart, ClipboardCheck, ContactRound, CreditCard, DoorOpen, FileBadge, FileCheck2, GraduationCap,
  HandCoins, House, IndianRupee, LogOut, MapPin, Megaphone, Menu, MessageSquare, Moon, NotebookPen, PanelLeftClose, PanelLeftOpen, Receipt, School as SchoolIcon,
  Search, Settings, ShieldCheck, Smartphone, Sparkles, Sun, UserPlus, UserRound, Users,
} from 'lucide-react'
import { CommandPalette, type PaletteLink } from './components/CommandPalette'
import { Avatar, Badge, Meter, Popover } from './components/ui'
import { GRADES, SCHOOL, SECTIONS, overdueDays, timeAgo, todayISO } from './lib/data'
import { useModules, type ModuleId } from './lib/modules'
import { useStore, useTheme } from './lib/store'
import { HomePage } from './pages/Home'
import { StudentsPage } from './pages/Students'
import { InsightsPage } from './pages/Insights'
import { AdmissionsPage } from './pages/Admissions'
import { AttendancePage } from './pages/Attendance'
import { FeesPage, PaymentsPage } from './pages/Fees'
import { MessagesPage, NoticesPage } from './pages/Messages'
import { ClassesPage, ExamsPage, HolidaysPage, SessionsPage, StaffPage, TimetablePage } from './pages/School'
import { TrackingPage, TransportPage } from './pages/Transport'
import { BillingPage, ReportsPage, SettingsPage } from './pages/Admin'
import { ModuleOff, ModulesPage } from './pages/Modules'
import { CertificatesPage, ExpensesPage, FrontOfficePage, HomeworkPage, LibraryPage, StaffHrPage } from './pages/Office'
import { ConsolePage } from './pages/Console'
import { ParentAppPage, ParentPage } from './pages/Parent'

type NavItem = { to: string; label: string; icon: ReactNode; isNew?: boolean; count?: number }

export default function App() {
  const { state, actions } = useStore()
  const { resolved, setChoice } = useTheme()
  const modules = useModules()
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('schoolos:nav') === 'collapsed')
  const [navOpen, setNavOpen] = useState(false)
  const [palette, setPalette] = useState(false)
  const today = todayISO()

  const pendingClasses = GRADES.length * SECTIONS.length - (state.submitted[today]?.length ?? 0)
  const overdueCount = useMemo(() => state.students.filter(s => s.status === 'Active' && overdueDays(s, today) > 0).length, [state.students, today])
  const followUps = useMemo(() => state.leads.filter(l => !l.lost && l.followUp && l.followUp <= today).length, [state.leads, today])
  const activeStudents = useMemo(() => state.students.filter(s => s.status === 'Active').length, [state.students])
  const leaveWaiting = state.leaves.filter(l => l.status === 'Pending').length
  const booksLate = state.issues.filter(i => !i.returnedOn && i.dueOn < today).length
  const notices = state.notifications.filter(n => modules.pathOn(n.link))
  const unread = notices.filter(n => !n.read).length

  const allGroups: { label: string; items: NavItem[] }[] = [
    { label: '', items: [{ to: '/', label: 'Home', icon: <House /> }, { to: '/insights', label: 'Insights', icon: <Sparkles />, isNew: true }] },
    { label: 'People', items: [{ to: '/students', label: 'Students', icon: <Users /> }, { to: '/admissions', label: 'Admissions', icon: <UserPlus />, count: followUps }, { to: '/teachers', label: 'Teachers & staff', icon: <ContactRound /> }, { to: '/staff-hr', label: 'Leave & payroll', icon: <Briefcase />, count: leaveWaiting }] },
    { label: 'Academics', items: [{ to: '/attendance', label: 'Attendance', icon: <ClipboardCheck />, count: pendingClasses }, { to: '/timetable', label: 'Timetable', icon: <CalendarDays /> }, { to: '/homework', label: 'Homework', icon: <NotebookPen />, isNew: true }, { to: '/examinations', label: 'Exams & results', icon: <FileCheck2 /> }, { to: '/library', label: 'Library', icon: <BookOpen />, count: booksLate }, { to: '/classes', label: 'Classes & subjects', icon: <GraduationCap /> }] },
    { label: 'Fees & money', items: [{ to: '/fees', label: 'Fee collection', icon: <IndianRupee />, count: overdueCount }, { to: '/payments', label: 'Payments', icon: <Receipt /> }, { to: '/expenses', label: 'Expenses', icon: <HandCoins />, isNew: true }] },
    { label: 'Communication', items: [{ to: '/messages', label: 'Messages', icon: <MessageSquare />, isNew: true }, { to: '/announcements', label: 'Notices', icon: <Megaphone /> }, { to: '/holidays', label: 'Holidays', icon: <CalendarHeart /> }, { to: '/parent-app', label: 'Parent app', icon: <Smartphone />, isNew: true }] },
    { label: 'Transport', items: [{ to: '/transport', label: 'Buses & routes', icon: <Bus /> }, { to: '/bus-tracking', label: 'Live tracking', icon: <MapPin /> }] },
    { label: 'Office', items: [{ to: '/front-office', label: 'Front office', icon: <DoorOpen />, isNew: true }, { to: '/certificates', label: 'Certificates', icon: <FileBadge />, isNew: true }] },
    { label: 'School', items: [{ to: '/reports', label: 'Reports', icon: <BarChart3 /> }, { to: '/modules', label: 'Modules', icon: <Blocks /> }, { to: '/sessions', label: 'Academic sessions', icon: <CalendarClock /> }, { to: '/settings', label: 'Settings', icon: <Settings /> }, { to: '/billing', label: 'Plan & billing', icon: <CreditCard /> }] },
  ]
  // A school only sees the modules it has switched on.
  const groups = allGroups.map(g => ({ ...g, items: g.items.filter(i => modules.pathOn(i.to)) })).filter(g => g.items.length > 0)
  const flat = groups.flatMap(g => g.items.map(i => ({ ...i, group: g.label || 'Overview' })))
  const current = flat.find(i => i.to === location.pathname) ?? allGroups.flatMap(g => g.items.map(i => ({ ...i, group: g.label || 'Overview' }))).find(i => i.to === location.pathname)
  const links: PaletteLink[] = flat.map(i => ({ to: i.to, label: i.label, group: i.group, icon: i.icon }))

  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p) } }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])
  useEffect(() => { setNavOpen(false); window.scrollTo(0, 0) }, [location.pathname])
  useEffect(() => { if (!location.pathname.startsWith('/admin') && location.pathname !== '/parent') document.title = `${current?.label ?? 'SchoolOS'} · SchoolOS` }, [current, location.pathname])
  const gate = (id: ModuleId, page: ReactNode) => (modules.on(id) ? page : <ModuleOff id={id} />)
  const toggleCollapsed = () => setCollapsed(c => { localStorage.setItem('schoolos:nav', c ? 'open' : 'collapsed'); return !c })

  // The SchoolOS team's own panel has its own layout, outside the school dashboard.
  if (location.pathname.startsWith('/admin')) return <ConsolePage />
  // The parent app on its own, the way a parent opens it on a phone.
  if (location.pathname === '/parent') return <ParentPage />

  return (
    <div className={`app${collapsed ? ' collapsed' : ''}${navOpen ? ' nav-open' : ''}`}>
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand">
          <span className="brand-mark"><SchoolIcon size={16} /></span>
          <div className="brand-text"><div className="brand-name">SchoolOS</div><div className="brand-sub">{SCHOOL.name}</div></div>
        </div>
        <nav className="nav">
          {groups.map(g => (
            <div key={g.label || 'top'}>
              {g.label && <div className="nav-label">{g.label}</div>}
              {g.items.map(item => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} title={collapsed ? item.label : undefined} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
                  {item.icon}<span>{item.label}</span>
                  {item.count ? <span className="nav-count" title="Needs attention">{item.count}</span> : item.isNew ? <span className="nav-new">New</span> : null}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <NavLink to="/billing" className="plan-card">
            <div className="row-between small"><span className="strong">{modules.plan.name} plan</span><span className="faint num">{activeStudents} / {modules.plan.students}</span></div>
            <div style={{ margin: '8px 0 6px' }}><Meter value={(activeStudents / modules.plan.students) * 100} thin /></div>
            <div className="small faint">Student seats used</div>
          </NavLink>
          <button className="collapse-btn desktop-only" onClick={toggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}<span>Collapse</span>
          </button>
        </div>
      </aside>
      <button className="scrim" aria-label="Close menu" onClick={() => setNavOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setNavOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
          <div className="crumbs"><span>{current?.group ?? 'SchoolOS'}</span><span>/</span><strong>{current?.label ?? 'Page'}</strong></div>
          <button className="search-trigger" onClick={() => setPalette(true)}>
            <Search size={15} /><span>Search or jump to…</span><span className="kbd">Ctrl K</span>
          </button>
          <div className="topbar-actions">
            <Badge tone="neutral"><span className="desktop-only">Session </span>{SCHOOL.session}</Badge>
            <button className="icon-btn" onClick={() => setChoice(resolved === 'dark' ? 'light' : 'dark')} aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={resolved === 'dark' ? 'Light mode' : 'Dark mode'}>
              {resolved === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Popover className="notif-panel" trigger={toggle => (
              <button className="icon-btn" onClick={toggle} aria-label={`Notifications, ${unread} unread`}><Bell size={17} />{unread > 0 && <span className="dot" />}</button>
            )}>
              {close => (
                <>
                  <div className="row-between" style={{ padding: '14px 16px' }}>
                    <strong>Notifications</strong>
                    {unread > 0 ? <button className="link" onClick={actions.readNotifications}>Mark all as read</button> : <span className="small faint">All caught up</span>}
                  </div>
                  <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                    {notices.length === 0 && <div className="small faint" style={{ padding: '4px 16px 18px' }}>Nothing new right now.</div>}
                    {notices.map(n => (
                      <button key={n.id} className={`notif-item${n.read ? '' : ' unread'}`} onClick={() => { close(); navigate(n.link) }}>
                        <span className={`list-icon tone-${n.kind}`}><Bell size={15} /></span>
                        <span className="grow"><span className="list-title" style={{ display: 'block' }}>{n.title}</span><span className="list-sub" style={{ display: 'block' }}>{n.body}</span><span className="small faint">{timeAgo(n.time)}</span></span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </Popover>
            <Popover trigger={toggle => <button onClick={toggle} aria-label="Account menu" style={{ border: 0, background: 'none', padding: 0, borderRadius: '50%' }}><Avatar name="Admin Desk" /></button>}>
              {close => (
                <>
                  <div style={{ padding: '8px 10px 10px' }}><div className="strong">Administrator</div><div className="small faint">owner@schoolos-demo.test</div></div>
                  <hr className="divider" style={{ margin: '0 0 6px' }} />
                  <button className="menu-item" onClick={() => { close(); navigate('/settings') }}><UserRound size={15} />School profile</button>
                  <button className="menu-item" onClick={() => { close(); navigate('/billing') }}><CreditCard size={15} />Plan & billing</button>
                  <button className="menu-item" onClick={close}><LogOut size={15} />Sign out</button>
                  <hr className="divider" style={{ margin: '6px 0' }} />
                  <div className="eyebrow" style={{ padding: '4px 11px' }}>SchoolOS team</div>
                  <button className="menu-item" onClick={() => { close(); navigate('/admin') }}><ShieldCheck size={15} />SchoolOS admin panel</button>
                </>
              )}
            </Popover>
          </div>
        </header>

        <main className="content" key={location.pathname}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/insights" element={gate('insights', <InsightsPage />)} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/admissions" element={gate('admissions', <AdmissionsPage />)} />
            <Route path="/teachers" element={<StaffPage />} />
            <Route path="/staff-hr" element={gate('hr', <StaffHrPage />)} />
            <Route path="/homework" element={gate('homework', <HomeworkPage />)} />
            <Route path="/library" element={gate('library', <LibraryPage />)} />
            <Route path="/expenses" element={gate('expenses', <ExpensesPage />)} />
            <Route path="/front-office" element={gate('frontoffice', <FrontOfficePage />)} />
            <Route path="/certificates" element={gate('certificates', <CertificatesPage />)} />
            <Route path="/attendance" element={gate('attendance', <AttendancePage />)} />
            <Route path="/timetable" element={gate('timetable', <TimetablePage />)} />
            <Route path="/examinations" element={gate('exams', <ExamsPage />)} />
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/academics" element={<Navigate to="/classes" replace />} />
            <Route path="/fees" element={gate('fees', <FeesPage />)} />
            <Route path="/payments" element={gate('fees', <PaymentsPage />)} />
            <Route path="/messages" element={gate('communication', <MessagesPage />)} />
            <Route path="/announcements" element={gate('communication', <NoticesPage />)} />
            <Route path="/holidays" element={gate('communication', <HolidaysPage />)} />
            <Route path="/parent-app" element={gate('parentapp', <ParentAppPage />)} />
            <Route path="/transport" element={gate('transport', <TransportPage />)} />
            <Route path="/bus-tracking" element={gate('transport', <TrackingPage />)} />
            <Route path="/reports" element={gate('insights', <ReportsPage />)} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/sessions" element={<SessionsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/billing" element={<BillingPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      {palette && <CommandPalette links={links} onClose={() => setPalette(false)} />}
    </div>
  )
}
