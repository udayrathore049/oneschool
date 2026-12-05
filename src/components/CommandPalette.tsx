import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardCheck, CornerDownLeft, IndianRupee, MessageSquare, Moon, Search, Sun, UserPlus, UserRound, UserRoundPlus } from 'lucide-react'
import { classKey } from '../lib/data'
import { useModules } from '../lib/modules'
import { useStore, useTheme } from '../lib/store'

export type PaletteLink = { to: string; label: string; group: string; icon: ReactNode }
type Item = { id: string; label: string; hint?: string; group: string; icon: ReactNode; run: () => void }

export function CommandPalette({ links, onClose }: { links: PaletteLink[]; onClose: () => void }) {
  const { state } = useStore()
  const { resolved, setChoice } = useTheme()
  const modules = useModules()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  const items = useMemo<Item[]>(() => {
    const go = (to: string) => () => navigate(to)
    const q = query.trim().toLowerCase()
    const actions: Item[] = [
      ...(modules.on('attendance') ? [{ id: 'act-att', label: 'Take attendance', group: 'Quick actions', icon: <ClipboardCheck size={16} />, run: go('/attendance') }] : []),
      ...(modules.on('fees') ? [{ id: 'act-fee', label: 'Collect a fee payment', group: 'Quick actions', icon: <IndianRupee size={16} />, run: go('/fees?collect=1') }] : []),
      { id: 'act-stu', label: 'Add a new student', group: 'Quick actions', icon: <UserRoundPlus size={16} />, run: go('/students?new=1') },
      ...(modules.on('admissions') ? [{ id: 'act-enq', label: 'Add an admission enquiry', group: 'Quick actions', icon: <UserPlus size={16} />, run: go('/admissions?new=1') }] : []),
      ...(modules.on('communication') ? [{ id: 'act-msg', label: 'Send a message to parents', group: 'Quick actions', icon: <MessageSquare size={16} />, run: go('/messages') }] : []),
      { id: 'act-theme', label: resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode', group: 'Quick actions', icon: resolved === 'dark' ? <Sun size={16} /> : <Moon size={16} />, run: () => setChoice(resolved === 'dark' ? 'light' : 'dark') },
    ]
    const pages: Item[] = links.map(l => ({ id: `nav-${l.to}`, label: l.label, hint: l.group, group: 'Go to', icon: l.icon, run: go(l.to) }))
    if (!q) return [...actions, ...pages]
    const match = (s: string) => s.toLowerCase().includes(q)
    const students: Item[] = q.length < 2 ? [] : state.students
      .filter(s => match(s.name) || match(s.admissionNo) || match(s.guardian))
      .slice(0, 6)
      .map(s => ({ id: s.id, label: s.name, hint: `${classKey(s)} · ${s.admissionNo}`, group: 'Students', icon: <UserRound size={16} />, run: go(`/students?id=${s.id}`) }))
    const staff: Item[] = q.length < 2 ? [] : state.staff.filter(s => match(s.name) || match(s.role)).slice(0, 3)
      .map(s => ({ id: s.id, label: s.name, hint: s.role, group: 'Staff', icon: <UserRound size={16} />, run: go('/teachers') }))
    return [...students, ...staff, ...actions.filter(a => match(a.label)), ...pages.filter(p => match(p.label) || match(p.hint ?? ''))]
  }, [query, links, state.students, state.staff, navigate, resolved, setChoice, modules])

  useEffect(() => { setIndex(0) }, [query])
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [index])

  const run = (item?: Item) => { if (!item) return; onClose(); item.run() }
  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex(i => Math.min(items.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex(i => Math.max(0, i - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); run(items[index]) }
    else if (e.key === 'Escape') onClose()
  }

  let lastGroup = ''
  return (
    <div className="backdrop cmdk-backdrop" onMouseDown={onClose}>
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Search" onMouseDown={e => e.stopPropagation()}>
        <div className="cmdk-input">
          <Search size={17} />
          <input autoFocus value={query} onChange={e => setQuery(e.target.value)} onKeyDown={onKey} placeholder="Search students, staff, pages or actions…" aria-label="Search" />
          <span className="kbd">Esc</span>
        </div>
        <div className="cmdk-list" ref={listRef}>
          {items.length === 0 && <div className="empty"><h4>No results for “{query}”</h4><p>Try a student name, admission number, or a page like “Fees”.</p></div>}
          {items.map((item, i) => {
            const header = item.group !== lastGroup ? <div className="cmdk-group" key={`g-${item.group}`}>{item.group}</div> : null
            lastGroup = item.group
            return [header, (
              <button key={item.id} type="button" className="cmdk-item" aria-selected={i === index} onMouseEnter={() => setIndex(i)} onClick={() => run(item)}>
                {item.icon}<span className="truncate">{item.label}</span>{item.hint && <span className="hint truncate">{item.hint}</span>}
              </button>
            )]
          })}
        </div>
        <div className="cmdk-foot"><span><span className="kbd">↑</span> <span className="kbd">↓</span> to move</span><span className="row" style={{ gap: 6 }}><span className="kbd"><CornerDownLeft size={10} /></span> to open</span></div>
      </div>
    </div>
  )
}
