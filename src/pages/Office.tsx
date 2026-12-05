/* Paperwork modules: each page here replaces a register or file the school keeps by hand. */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BookOpen, BookPlus, Check, Clock, DoorOpen, Download, FileBadge, HandCoins, IdCard, LogOut, NotebookPen, Plus, Printer, ScrollText, Search, Send, Stamp, Ticket, Undo2, Wallet,
} from 'lucide-react'
import { Avatar, Badge, Button, Card, Empty, Field, HBars, Kpi, Modal, PageHead, SearchInput, Segmented, Tabs, Who, type Hue } from '../components/ui'
import {
  BOOK_CATEGORIES, CERT_KINDS, EXPENSE_CATEGORIES, GRADES, LEAVE_KINDS, PAY_MODES, SCHOOL, SECTIONS, VISIT_PURPOSES, addDays, booksOut, classKey, diffDays, downloadCSV,
  fmtDate, fmtShort, fmtTime, iso, monthKey, monthLabel, num, outstanding, relDay, rupees, rupeesShort, salaryOf, subjectsFor, teacherOf, todayISO,
  type BookIssue, type Certificate, type GatePass, type Student, type Tone,
} from '../lib/data'
import { useModules } from '../lib/modules'
import { useStore, useToast } from '../lib/store'

const ALL_KEYS = GRADES.flatMap(g => SECTIONS.map(s => `${g}-${s}`))
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** Find one student by name or admission number. */
export function StudentPick({ id, onPick }: { id?: string; onPick: (id: string | undefined) => void }) {
  const { state } = useStore()
  const [q, setQ] = useState('')
  const student = state.students.find(s => s.id === id)
  const matches = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return needle ? state.students.filter(s => s.status === 'Active' && `${s.name} ${s.admissionNo} ${classKey(s)}`.toLowerCase().includes(needle)).slice(0, 5) : []
  }, [q, state.students])
  if (student) {
    return (
      <div className="row-between card" style={{ background: 'var(--surface-2)', padding: 12, boxShadow: 'none' }}>
        <Who name={student.name} sub={`Class ${classKey(student)} · ${student.admissionNo}`} />
        <button type="button" className="link" onClick={() => onPick(undefined)}>Change</button>
      </div>
    )
  }
  return (
    <div>
      <div className="search" style={{ maxWidth: 'none' }}><Search size={15} /><input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Type a student name or admission number" aria-label="Find student" /></div>
      {q.trim() !== '' && (
        <div className="card" style={{ overflow: 'hidden', marginTop: 8 }}>
          {matches.length === 0 ? <div className="small faint" style={{ padding: 14 }}>No student found. Check the spelling or try the admission number.</div> : matches.map(s => (
            <button type="button" key={s.id} className="list-row" onClick={() => { onPick(s.id); setQ('') }}>
              <Avatar name={s.name} size="sm" />
              <span className="grow"><span className="list-title" style={{ display: 'block' }}>{s.name}</span><span className="list-sub">Class {classKey(s)} · {s.admissionNo}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ================= Library ================= */
export function LibraryPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const today = todayISO()
  const [tab, setTab] = useState<'out' | 'books'>('out')
  const [q, setQ] = useState('')
  const [issuing, setIssuing] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const byStudent = useMemo(() => new Map(state.students.map(s => [s.id, s])), [state.students])
  const byBook = useMemo(() => new Map(state.books.map(b => [b.id, b])), [state.books])
  const out = state.issues.filter(i => !i.returnedOn).sort((a, b) => (a.dueOn < b.dueOn ? -1 : 1))
  const overdue = out.filter(i => i.dueOn < today)
  const copies = state.books.reduce((a, b) => a + b.copies, 0)
  const returned = state.issues.filter(i => i.returnedOn && diffDays(today, i.returnedOn) <= 30).length
  const needle = q.trim().toLowerCase()
  const outRows = out.filter(i => `${byBook.get(i.bookId)?.title} ${byStudent.get(i.studentId)?.name}`.toLowerCase().includes(needle))
  const bookRows = state.books.filter(b => `${b.title} ${b.author} ${b.category}`.toLowerCase().includes(needle))
  const giveBack = (i: BookIssue) => { actions.returnBook(i.id); toast(`“${byBook.get(i.bookId)?.title}” returned by ${byStudent.get(i.studentId)?.name}`) }

  return (
    <>
      <PageHead title="Library" subtitle="Issue and return books in one click. No issue register needed.">
        <Button icon={<BookPlus size={15} />} onClick={() => setAdding(true)}>Add a book</Button>
        <Button variant="primary" icon={<BookOpen size={15} />} onClick={() => setIssuing('')}>Issue a book</Button>
      </PageHead>
      <div className="grid cols-4 section">
        <Kpi hue="sky" icon={<BookOpen size={19} />} label="Books in the library" value={num(copies)} hint={`${state.books.length} different titles`} />
        <Kpi hue="indigo" icon={<Send size={19} />} label="With students now" value={out.length} hint={`${num(copies - out.length)} on the shelves`} />
        <Kpi hue="rose" icon={<Clock size={19} />} label="Overdue" value={overdue.length} hint="Past the return date" />
        <Kpi hue="mint" icon={<Undo2 size={19} />} label="Returned in 30 days" value={returned} hint="Back on the shelves" />
      </div>
      <div className="card">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'out', label: 'With students', count: out.length }, { id: 'books', label: 'All books', count: state.books.length }]} />
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder={tab === 'out' ? 'Search a book or student' : 'Search a title, author or subject'} />
          {tab === 'out' && overdue.length > 0 && <Button icon={<Send size={14} />} onClick={() => toast(`Reminder sent to ${overdue.length} ${overdue.length === 1 ? 'parent' : 'parents'} about overdue books`)}>Remind {overdue.length} overdue</Button>}
        </div>
        {tab === 'out' && (outRows.length === 0 ? <Empty icon={<BookOpen size={20} />} title="No books are out" body="Books you issue to students show up here until they are returned." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Book</th><th>Student</th><th className="hide-sm">Issued</th><th>Return by</th><th /></tr></thead>
            <tbody>{outRows.map(i => {
              const book = byBook.get(i.bookId), s = byStudent.get(i.studentId)
              const late = i.dueOn < today
              return (
                <tr key={i.id}>
                  <td><div className="strong">{book?.title}</div><div className="small faint">{book?.author}</div></td>
                  <td>{s && <Who name={s.name} sub={`Class ${classKey(s)}`} size="sm" />}</td>
                  <td className="hide-sm">{fmtShort(i.issuedOn)}</td>
                  <td><Badge tone={late ? 'danger' : diffDays(i.dueOn, today) <= 2 ? 'warn' : 'neutral'} dot>{late ? `${days(diffDays(today, i.dueOn))} late` : `${fmtShort(i.dueOn)} · ${relDay(i.dueOn, today).toLowerCase()}`}</Badge></td>
                  <td style={{ textAlign: 'right' }}><Button size="sm" icon={<Check size={14} />} onClick={() => giveBack(i)}>Returned</Button></td>
                </tr>
              )
            })}</tbody>
          </table></div>
        ))}
        {tab === 'books' && (bookRows.length === 0 ? <Empty icon={<BookOpen size={20} />} title="No book found" body="Try another title or author." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Title</th><th className="hide-sm">Subject</th><th className="num">Copies</th><th className="num">On the shelf</th><th /></tr></thead>
            <tbody>{bookRows.map(b => {
              const free = b.copies - booksOut(state, b.id)
              return (
                <tr key={b.id}>
                  <td><div className="strong">{b.title}</div><div className="small faint">{b.author}</div></td>
                  <td className="hide-sm">{b.category}</td><td className="num">{b.copies}</td>
                  <td className="num">{free > 0 ? free : <Badge tone="warn">All out</Badge>}</td>
                  <td style={{ textAlign: 'right' }}><Button size="sm" disabled={free <= 0} onClick={() => setIssuing(b.id)}>Issue</Button></td>
                </tr>
              )
            })}</tbody>
          </table></div>
        ))}
      </div>
      {issuing !== null && <IssueBookModal bookId={issuing} onClose={() => setIssuing(null)} />}
      {adding && <AddBookModal onClose={() => setAdding(false)} />}
    </>
  )
}

function IssueBookModal({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const free = state.books.filter(b => b.copies - booksOut(state, b.id) > 0)
  const [book, setBook] = useState(bookId || free[0]?.id || '')
  const [student, setStudent] = useState<string>()
  const [period, setPeriod] = useState(14)
  const save = () => {
    const b = state.books.find(x => x.id === book), s = state.students.find(x => x.id === student)
    if (!b || !s) return
    actions.issueBook(b.id, s.id, period)
    toast(`“${b.title}” issued to ${s.name}. Return by ${fmtShort(addDays(todayISO(), period))}.`)
    onClose()
  }
  return (
    <Modal title="Issue a book" description="Pick the book and the student. The return date is set for you." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!book || !student} onClick={save}>Issue book</Button></>}>
      <div className="stack">
        <Field label="Book"><select className="select" value={book} onChange={e => setBook(e.target.value)}>{free.map(b => <option key={b.id} value={b.id}>{b.title} · {b.copies - booksOut(state, b.id)} on the shelf</option>)}</select></Field>
        <div><div className="label" style={{ marginBottom: 6 }}>Student</div><StudentPick id={student} onPick={setStudent} /></div>
        <div><div className="label" style={{ marginBottom: 6 }}>Return in</div><div className="row wrap">{[7, 14, 21].map(n => <button type="button" key={n} className="chip" aria-pressed={period === n} onClick={() => setPeriod(n)}>{n} days</button>)}</div></div>
      </div>
    </Modal>
  )
}

function AddBookModal({ onClose }: { onClose: () => void }) {
  const { actions } = useStore()
  const toast = useToast()
  const [form, setForm] = useState({ title: '', author: '', category: BOOK_CATEGORIES[0] as string, copies: '1' })
  const [touched, setTouched] = useState(false)
  const bad = form.title.trim().length < 2
  const save = () => {
    setTouched(true)
    if (bad) return
    actions.addBook({ title: form.title.trim(), author: form.author.trim() || 'Unknown author', category: form.category, copies: Math.max(1, Number(form.copies) || 1) })
    toast(`“${form.title.trim()}” added to the library`)
    onClose()
  }
  return (
    <Modal title="Add a book" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Add book</Button></>}>
      <div className="form-grid">
        <Field label="Book title" span error={touched && bad ? 'Enter the book title' : ''}><input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. The Story of My Life" /></Field>
        <Field label="Author" span><input className="input" value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} placeholder="e.g. Helen Keller" /></Field>
        <Field label="Subject"><select className="select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{BOOK_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Number of copies"><input className="input num" inputMode="numeric" value={form.copies} onChange={e => setForm({ ...form, copies: e.target.value.replace(/[^\d]/g, '') })} /></Field>
      </div>
    </Modal>
  )
}

/* ================= Homework & class diary ================= */
export function HomeworkPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const today = todayISO()
  const [cls, setCls] = useState('All classes')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ classKey: 'VI-A', subject: subjectsFor('VI')[0], title: '', details: '', dueOn: addDays(today, 1) })
  const [touched, setTouched] = useState(false)
  const list = state.homework.filter(h => cls === 'All classes' || h.classKey === cls)
  const open = list.filter(h => h.dueOn >= today).sort((a, b) => (a.dueOn < b.dueOn ? -1 : 1))
  const earlier = list.filter(h => h.dueOn < today).sort((a, b) => (a.dueOn < b.dueOn ? 1 : -1))
  const all = state.homework.filter(h => h.dueOn >= today)
  const subjects = subjectsFor(form.classKey.split('-')[0])
  const bad = form.title.trim().length < 3
  const save = () => {
    setTouched(true)
    if (bad) return
    actions.addHomework({ classKey: form.classKey, subject: form.subject, title: form.title.trim(), details: form.details.trim(), teacher: teacherOf(form.subject), dueOn: form.dueOn })
    toast(`Homework posted for Class ${form.classKey}. Parents can see it in the parent app.`)
    setAdding(false); setTouched(false); setForm({ ...form, title: '', details: '' })
  }
  const dueBadge = (due: string): { tone: Tone; text: string } => {
    const n = diffDays(due, today)
    return n < 0 ? { tone: 'neutral', text: `Was due ${fmtShort(due)}` } : n === 0 ? { tone: 'danger', text: 'Due today' } : n === 1 ? { tone: 'warn', text: 'Due tomorrow' } : { tone: 'accent', text: `Due ${fmtShort(due)}` }
  }
  const rows = (items: typeof list) => items.map(h => {
    const b = dueBadge(h.dueOn)
    return (
      <div className="list-row" key={h.id}>
        <span className="list-icon tone-accent"><NotebookPen size={16} /></span>
        <div className="grow"><div className="list-title">{h.subject}: {h.title}</div><div className="list-sub">Class {h.classKey} · {h.teacher}{h.details ? ` · ${h.details}` : ''}</div></div>
        <Badge tone={b.tone} dot>{b.text}</Badge>
      </div>
    )
  })

  return (
    <>
      <PageHead title="Homework & class diary" subtitle="Teachers post homework once. Every parent of that class sees it on their phone.">
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Post homework</Button>
      </PageHead>
      <div className="grid cols-4 section">
        <Kpi hue="amber" icon={<NotebookPen size={19} />} label="Open homework" value={all.length} hint="Not yet due" />
        <Kpi hue="rose" icon={<Clock size={19} />} label="Due today" value={all.filter(h => h.dueOn === today).length} hint="To be handed in today" />
        <Kpi hue="indigo" icon={<Send size={19} />} label="Due tomorrow" value={all.filter(h => h.dueOn === addDays(today, 1)).length} hint="Parents get a reminder tonight" />
        <Kpi hue="mint" icon={<Check size={19} />} label="Classes with homework" value={new Set(all.map(h => h.classKey)).size} hint={`Out of ${ALL_KEYS.length} classes`} />
      </div>
      <Card flush title="Homework" subtitle="Due soonest first" action={<select className="select auto" value={cls} onChange={e => setCls(e.target.value)} aria-label="Class"><option>All classes</option>{ALL_KEYS.map(k => <option key={k}>{k}</option>)}</select>}>
        {list.length === 0 ? <Empty icon={<NotebookPen size={20} />} title="No homework for this class yet" body="Post homework and the parents of this class will see it straight away." /> : (
          <div className="list" style={{ borderTop: '1px solid var(--border)' }}>
            {rows(open)}
            {earlier.length > 0 && <div className="list-row eyebrow" style={{ background: 'var(--surface-2)', paddingTop: 9, paddingBottom: 9 }}>Earlier</div>}
            {rows(earlier)}
          </div>
        )}
      </Card>
      {adding && (
        <Modal title="Post homework" description="Parents of the class get it in the parent app." onClose={() => setAdding(false)} footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={save}>Post homework</Button></>}>
          <div className="form-grid">
            <Field label="Class"><select className="select" value={form.classKey} onChange={e => setForm({ ...form, classKey: e.target.value, subject: subjectsFor(e.target.value.split('-')[0])[0] })}>{ALL_KEYS.map(k => <option key={k}>{k}</option>)}</select></Field>
            <Field label="Subject" hint={`Teacher: ${teacherOf(form.subject)}`}><select className="select" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>{subjects.map(s => <option key={s}>{s}</option>)}</select></Field>
            <Field label="What is the homework?" span error={touched && bad ? 'Write the homework in a few words' : ''}><input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Exercise 5.3, questions 1 to 10" /></Field>
            <Field label="Extra details (optional)" span><textarea className="textarea" value={form.details} onChange={e => setForm({ ...form, details: e.target.value })} placeholder="e.g. Do it in the homework notebook" /></Field>
            <Field label="To be handed in on" span><input className="input" type="date" min={today} value={form.dueOn} onChange={e => setForm({ ...form, dueOn: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  )
}

/* ================= Certificates & ID cards ================= */
const CERT_INFO: Record<string, { hue: Hue; icon: typeof FileBadge; desc: string; purpose: string }> = {
  'Bonafide certificate': { hue: 'violet', icon: FileBadge, desc: 'Proof that the child studies here', purpose: 'e.g. Passport application' },
  'Character certificate': { hue: 'mint', icon: Stamp, desc: 'Conduct of the student in school', purpose: 'e.g. Scholarship form' },
  'Transfer certificate': { hue: 'amber', icon: ScrollText, desc: 'When a student leaves the school', purpose: 'e.g. Family moving to another city' },
  'Student ID card': { hue: 'sky', icon: IdCard, desc: 'Card with class and parent phone', purpose: 'e.g. New admission, lost card' },
}

export function CertificatesPage() {
  const { state } = useStore()
  const today = todayISO()
  const [q, setQ] = useState('')
  const [issuing, setIssuing] = useState<string | null>(null)
  const [viewing, setViewing] = useState<Certificate | null>(null)
  const byStudent = useMemo(() => new Map(state.students.map(s => [s.id, s])), [state.students])
  const rows = state.certificates.filter(c => `${c.serial} ${c.kind} ${byStudent.get(c.studentId)?.name}`.toLowerCase().includes(q.trim().toLowerCase()))
  const recent = state.certificates.filter(c => diffDays(today, c.issuedOn) <= 30).length

  return (
    <>
      <PageHead title="Certificates & ID cards" subtitle="Pick a document and a student. It is filled in from the school records and ready to print.">
        <Badge tone="accent">{recent} issued in the last 30 days</Badge>
      </PageHead>
      <div className="quick section">
        {CERT_KINDS.map(kind => {
          const info = CERT_INFO[kind]
          return (
            <button key={kind} type="button" className={`quick-item hue-${info.hue}`} onClick={() => setIssuing(kind)}>
              <span className="quick-icon"><info.icon size={20} /></span>
              <span><strong>{kind}</strong><span>{info.desc}</span></span>
            </button>
          )
        })}
      </div>
      <Card flush title="Issue register" subtitle="Every certificate and ID card the school has given out">
        <div className="toolbar" style={{ borderTop: '1px solid var(--border)' }}><SearchInput value={q} onChange={setQ} placeholder="Search a student, document or serial number" /></div>
        {rows.length === 0 ? <Empty icon={<FileBadge size={20} />} title="Nothing found" body="Try another student name or serial number." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Serial no.</th><th>Student</th><th>Document</th><th className="hide-sm">Reason</th><th className="hide-sm">Issued on</th><th /></tr></thead>
            <tbody>{rows.map(c => {
              const s = byStudent.get(c.studentId)
              return (
                <tr key={c.id} className="clickable" onClick={() => setViewing(c)}>
                  <td><span className="num strong">{c.serial}</span></td>
                  <td>{s && <Who name={s.name} sub={`Class ${classKey(s)}`} size="sm" />}</td>
                  <td>{c.kind}</td><td className="hide-sm">{c.purpose}</td><td className="hide-sm">{fmtDate(c.issuedOn)}</td>
                  <td style={{ textAlign: 'right' }}><Button size="sm" icon={<Printer size={14} />} onClick={e => { e.stopPropagation(); setViewing(c) }}>Open</Button></td>
                </tr>
              )
            })}</tbody>
          </table></div>
        )}
      </Card>
      {issuing !== null && <IssueCertModal kind={issuing} onClose={() => setIssuing(null)} onDone={c => { setIssuing(null); setViewing(c) }} />}
      {viewing && <CertificateModal cert={viewing} onClose={() => setViewing(null)} />}
    </>
  )
}

function IssueCertModal({ kind: first, onClose, onDone }: { kind: string; onClose: () => void; onDone: (c: Certificate) => void }) {
  const { actions } = useStore()
  const toast = useToast()
  const [kind, setKind] = useState(first)
  const [student, setStudent] = useState<string>()
  const [purpose, setPurpose] = useState('')
  const save = () => {
    if (!student) return
    const cert = actions.issueCertificate(student, kind, purpose.trim() || 'On request of the parent')
    toast(`${kind} is ready. Serial number ${cert.serial}.`)
    onDone(cert)
  }
  return (
    <Modal title="Issue a document" description="Details come from the student record, so there is nothing to type out." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!student} onClick={save}>Create and preview</Button></>}>
      <div className="stack">
        <Field label="Document"><select className="select" value={kind} onChange={e => setKind(e.target.value)}>{CERT_KINDS.map(k => <option key={k}>{k}</option>)}</select></Field>
        <div><div className="label" style={{ marginBottom: 6 }}>Student</div><StudentPick id={student} onPick={setStudent} /></div>
        <Field label="Reason (optional)"><input className="input" value={purpose} onChange={e => setPurpose(e.target.value)} placeholder={CERT_INFO[kind]?.purpose} /></Field>
      </div>
    </Modal>
  )
}

function CertificateModal({ cert, onClose }: { cert: Certificate; onClose: () => void }) {
  const { state } = useStore()
  const toast = useToast()
  const s = state.students.find(x => x.id === cert.studentId)
  if (!s) return null
  const child = s.gender === 'M' ? 'son' : 'daughter', they = s.gender === 'M' ? 'He' : 'She', their = s.gender === 'M' ? 'His' : 'Her'
  return (
    <Modal wide title={cert.kind} description={`Serial number ${cert.serial}`} onClose={onClose}
      footer={<><Button icon={<Send size={15} />} onClick={() => toast(`Copy sent to ${s.guardian} on WhatsApp`)}>Send to parent</Button><Button icon={<Printer size={15} />} onClick={() => window.print()}>Print</Button><Button variant="primary" onClick={onClose}>Done</Button></>}>
      <div className="receipt cert">
        {cert.kind === 'Student ID card' ? (
          <div className="idcard">
            <div className="idcard-top"><div className="cert-school" style={{ fontSize: 16 }}>{SCHOOL.name}</div><div className="small" style={{ opacity: .85 }}>{SCHOOL.city} · Session {SCHOOL.session}</div></div>
            <div className="idcard-body">
              <Avatar name={s.name} size="lg" />
              <div><div className="cert-school" style={{ fontSize: 18 }}>{s.name}</div><div className="small faint">Class {classKey(s)} · Roll no. {s.roll}</div></div>
              <dl className="kv" style={{ textAlign: 'left', width: '100%' }}>
                <dt>Admission no.</dt><dd className="num">{s.admissionNo}</dd>
                <dt>Date of birth</dt><dd>{fmtDate(s.dob)}</dd>
                <dt>Blood group</dt><dd>{s.bloodGroup}</dd>
                <dt>{s.relation}</dt><dd>{s.guardian}</dd>
                <dt>Phone</dt><dd className="num">+91 {s.phone}</dd>
              </dl>
              <div className="small faint">If found, please return to the school office.</div>
            </div>
          </div>
        ) : (
          <>
            <div className="cert-top"><div className="cert-school">{SCHOOL.name}</div><div className="small faint">{SCHOOL.campus}, {SCHOOL.city}</div></div>
            <div className="cert-title">{cert.kind}</div>
            <div className="cert-meta"><span>No. <b className="num">{cert.serial}</b></span><span>Date: {fmtDate(cert.issuedOn)}</span></div>
            {cert.kind === 'Transfer certificate' ? (
              <dl className="kv cert-body" style={{ gridTemplateColumns: '210px 1fr', lineHeight: 1.5 }}>
                <dt>Name of the student</dt><dd>{s.name}</dd>
                <dt>Name of the {s.relation.toLowerCase()}</dt><dd>{s.guardian}</dd>
                <dt>Admission number</dt><dd className="num">{s.admissionNo}</dd>
                <dt>Date of birth</dt><dd>{fmtDate(s.dob)}</dd>
                <dt>Date of joining</dt><dd>{fmtDate(s.joinedOn)}</dd>
                <dt>Class last studied</dt><dd>{classKey(s)}, session {SCHOOL.session}</dd>
                <dt>School fees</dt><dd>{outstanding(s) > 0 ? `${rupees(outstanding(s))} still pending` : 'All dues cleared'}</dd>
                <dt>Conduct</dt><dd>Good</dd>
                <dt>Reason for leaving</dt><dd>{cert.purpose}</dd>
              </dl>
            ) : cert.kind === 'Character certificate' ? (
              <p className="cert-body">This is to certify that <b>{s.name}</b>, {child} of <b>{s.guardian}</b>, admission number <b className="num">{s.admissionNo}</b>, is a student of Class <b>{classKey(s)}</b> at this school. To the best of our knowledge, {they.toLowerCase()} bears a good moral character. {their} conduct and behaviour in school have been good. This certificate is issued for: {cert.purpose}.</p>
            ) : (
              <p className="cert-body">This is to certify that <b>{s.name}</b>, {child} of <b>{s.guardian}</b>, is a bonafide student of this school, studying in Class <b>{classKey(s)}</b> during the academic session <b>{SCHOOL.session}</b>. {their} admission number is <b className="num">{s.admissionNo}</b> and date of birth, as per school records, is <b>{fmtDate(s.dob)}</b>. This certificate is issued for: {cert.purpose}.</p>
            )}
            <div className="cert-sign"><span>Class teacher</span><span>School seal</span><span>Principal</span></div>
          </>
        )}
      </div>
    </Modal>
  )
}

/* ================= Front office: visitors and gate passes ================= */
export function FrontOfficePage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const today = todayISO()
  const [tab, setTab] = useState<'visitors' | 'passes'>('visitors')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState<'visitor' | 'pass' | null>(null)
  const [slip, setSlip] = useState<GatePass | null>(null)
  const byStudent = useMemo(() => new Map(state.students.map(s => [s.id, s])), [state.students])
  const isToday = (t: string) => iso(new Date(t)) === today
  const todays = state.visitors.filter(v => isToday(v.inTime))
  const inside = state.visitors.filter(v => !v.outTime)
  const needle = q.trim().toLowerCase()
  const visitors = state.visitors.filter(v => `${v.name} ${v.purpose} ${v.meeting}`.toLowerCase().includes(needle))
  const passes = state.gatePasses.filter(g => `${g.passNo} ${byStudent.get(g.studentId)?.name} ${g.reason}`.toLowerCase().includes(needle))
  const when = (t: string) => (isToday(t) ? fmtTime(t) : `${fmtShort(iso(new Date(t)))}, ${fmtTime(t)}`)

  return (
    <>
      <PageHead title="Front office" subtitle={`Who came to the school and which student left early. ${fmtDate(today)}.`}>
        <Button icon={<Ticket size={15} />} onClick={() => setAdding('pass')}>New gate pass</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding('visitor')}>New visitor</Button>
      </PageHead>
      <div className="grid cols-4 section">
        <Kpi hue="teal" icon={<DoorOpen size={19} />} label="Visitors today" value={todays.length} hint="Signed in at the gate" />
        <Kpi hue="amber" icon={<Clock size={19} />} label="Inside right now" value={inside.length} hint="Not checked out yet" />
        <Kpi hue="indigo" icon={<Ticket size={19} />} label="Gate passes today" value={state.gatePasses.filter(g => isToday(g.time)).length} hint="Students who left early" />
        <Kpi hue="mint" icon={<Search size={19} />} label="Admission enquiries today" value={todays.filter(v => v.purpose === 'Admission enquiry').length} hint="Walk-ins at the front desk" />
      </div>
      <div className="card">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'visitors', label: 'Visitors', count: state.visitors.length }, { id: 'passes', label: 'Gate passes', count: state.gatePasses.length }]} />
        <div className="toolbar"><SearchInput value={q} onChange={setQ} placeholder={tab === 'visitors' ? 'Search a visitor or who they met' : 'Search a student or pass number'} /></div>
        {tab === 'visitors' && (visitors.length === 0 ? <Empty icon={<DoorOpen size={20} />} title="No visitor found" body="Try another name." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Visitor</th><th>Came for</th><th className="hide-sm">To meet</th><th>In</th><th>Out</th></tr></thead>
            <tbody>{visitors.map(v => (
              <tr key={v.id}>
                <td><Who name={v.name} sub={`+91 ${v.phone}`} size="sm" /></td>
                <td>{v.purpose}</td><td className="hide-sm">{v.meeting}</td><td style={{ whiteSpace: 'nowrap' }}>{when(v.inTime)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{v.outTime ? when(v.outTime) : <Button size="sm" icon={<LogOut size={14} />} onClick={() => { actions.checkoutVisitor(v.id); toast(`${v.name} checked out`) }}>Check out</Button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ))}
        {tab === 'passes' && (passes.length === 0 ? <Empty icon={<Ticket size={20} />} title="No gate pass found" body="Try another student name or pass number." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Pass no.</th><th>Student</th><th className="hide-sm">Picked up by</th><th>Reason</th><th className="hide-sm">Time</th><th /></tr></thead>
            <tbody>{passes.map(g => {
              const s = byStudent.get(g.studentId)
              return (
                <tr key={g.id} className="clickable" onClick={() => setSlip(g)}>
                  <td><span className="num strong">{g.passNo}</span></td>
                  <td>{s && <Who name={s.name} sub={`Class ${classKey(s)}`} size="sm" />}</td>
                  <td className="hide-sm">{g.pickedBy}</td><td>{g.reason}</td><td className="hide-sm" style={{ whiteSpace: 'nowrap' }}>{when(g.time)}</td>
                  <td style={{ textAlign: 'right' }}><Button size="sm" icon={<Printer size={14} />} onClick={e => { e.stopPropagation(); setSlip(g) }}>Open</Button></td>
                </tr>
              )
            })}</tbody>
          </table></div>
        ))}
      </div>
      {adding === 'visitor' && <VisitorModal onClose={() => setAdding(null)} />}
      {adding === 'pass' && <GatePassForm onClose={() => setAdding(null)} onDone={g => { setAdding(null); setTab('passes'); setSlip(g) }} />}
      {slip && <GatePassSlip pass={slip} onClose={() => setSlip(null)} />}
    </>
  )
}

function VisitorModal({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', phone: '', purpose: VISIT_PURPOSES[0] as string, meeting: 'Front office' })
  const [touched, setTouched] = useState(false)
  const digits = form.phone.replace(/\D/g, '')
  const errors = { name: form.name.trim().length < 3 ? 'Enter the visitor’s name' : '', phone: digits.length !== 10 ? 'Enter a 10-digit mobile number' : '' }
  const save = () => {
    setTouched(true)
    if (errors.name || errors.phone) return
    actions.addVisitor({ name: form.name.trim(), phone: `${digits.slice(0, 5)} ${digits.slice(5)}`, purpose: form.purpose, meeting: form.meeting })
    toast(`${form.name.trim()} signed in. ${form.meeting} has been told.`)
    onClose()
  }
  return (
    <Modal title="New visitor" description="Takes a few seconds at the gate. The time is recorded for you." onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Sign in visitor</Button></>}>
      <div className="form-grid">
        <Field label="Visitor name" error={touched ? errors.name : ''}><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ramesh Tiwari" /></Field>
        <Field label="Mobile number" error={touched ? errors.phone : ''}><input className="input" inputMode="numeric" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="98765 43210" /></Field>
        <Field label="Came for"><select className="select" value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })}>{VISIT_PURPOSES.map(p => <option key={p}>{p}</option>)}</select></Field>
        <Field label="To meet"><select className="select" value={form.meeting} onChange={e => setForm({ ...form, meeting: e.target.value })}><option>Front office</option><option>Fee office</option>{state.staff.map(s => <option key={s.id}>{s.name}</option>)}</select></Field>
      </div>
    </Modal>
  )
}

function GatePassForm({ onClose, onDone }: { onClose: () => void; onDone: (g: GatePass) => void }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const [student, setStudent] = useState<string>()
  const [pickedBy, setPickedBy] = useState('')
  const [reason, setReason] = useState('Doctor appointment')
  const pick = (id: string | undefined) => {
    setStudent(id)
    const s = state.students.find(x => x.id === id)
    setPickedBy(s ? `${s.guardian} (${s.relation})` : '')
  }
  const save = () => {
    if (!student || pickedBy.trim().length < 3) return
    const pass = actions.addGatePass({ studentId: student, pickedBy: pickedBy.trim(), reason })
    toast(`Gate pass ${pass.passNo} is ready. The class teacher has been told.`)
    onDone(pass)
  }
  return (
    <Modal title="New gate pass" description="For a student who has to leave before school ends." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!student || pickedBy.trim().length < 3} onClick={save}>Create gate pass</Button></>}>
      <div className="stack">
        <div><div className="label" style={{ marginBottom: 6 }}>Student</div><StudentPick id={student} onPick={pick} /></div>
        <Field label="Picked up by" hint="Filled in from the student record. Change it if someone else has come."><input className="input" value={pickedBy} onChange={e => setPickedBy(e.target.value)} placeholder="Name and relation" /></Field>
        <Field label="Reason"><select className="select" value={reason} onChange={e => setReason(e.target.value)}>{['Doctor appointment', 'Not feeling well', 'Family function', 'Travel', 'Other'].map(r => <option key={r}>{r}</option>)}</select></Field>
      </div>
    </Modal>
  )
}

function GatePassSlip({ pass, onClose }: { pass: GatePass; onClose: () => void }) {
  const { state } = useStore()
  const s: Student | undefined = state.students.find(x => x.id === pass.studentId)
  if (!s) return null
  return (
    <Modal title="Gate pass" onClose={onClose} footer={<><Button icon={<Printer size={15} />} onClick={() => window.print()}>Print</Button><Button variant="primary" onClick={onClose}>Done</Button></>}>
      <div className="receipt">
        <div className="receipt-head">
          <div><div className="strong" style={{ fontSize: 16 }}>{SCHOOL.name}</div><div className="small faint">{SCHOOL.campus}, {SCHOOL.city}</div></div>
          <div style={{ textAlign: 'right' }}><div className="small faint">Gate pass</div><div className="strong num">{pass.passNo}</div></div>
        </div>
        <div style={{ padding: '20px 0', textAlign: 'center' }}>
          <Badge tone="good"><Check />Allowed to leave</Badge>
          <div className="receipt-amount" style={{ marginTop: 10, fontSize: 30 }}>{s.name}</div>
          <div className="small faint">Class {classKey(s)} · {fmtDate(iso(new Date(pass.time)))}, {fmtTime(pass.time)}</div>
        </div>
        <dl className="kv" style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 16 }}>
          <dt>Picked up by</dt><dd>{pass.pickedBy}</dd>
          <dt>Reason</dt><dd>{pass.reason}</dd>
          <dt>Parent phone</dt><dd className="num">+91 {s.phone}</dd>
          <dt>Approved by</dt><dd>Front office</dd>
        </dl>
      </div>
    </Modal>
  )
}

/* ================= Staff leave & payroll ================= */
export function StaffHrPage() {
  const { state, actions } = useStore()
  const modules = useModules()
  const navigate = useNavigate()
  const toast = useToast()
  const today = todayISO()
  const month = monthKey(today)
  const [tab, setTab] = useState<'leave' | 'salary'>('leave')
  const [show, setShow] = useState<'Waiting' | 'All'>('Waiting')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ staffId: state.staff[0]?.id ?? '', kind: LEAVE_KINDS[0] as string, from: today, to: today, reason: '' })
  const byStaff = useMemo(() => new Map(state.staff.map(s => [s.id, s])), [state.staff])
  const pending = state.leaves.filter(l => l.status === 'Pending')
  const leaves = show === 'Waiting' ? pending : state.leaves
  const away = state.staff.filter(s => s.status === 'On leave').length
  const paid = new Set(state.salaryPaid[month] ?? [])
  const bill = state.staff.reduce((a, s) => a + salaryOf(s), 0)
  const paidSum = state.staff.filter(s => paid.has(s.id)).reduce((a, s) => a + salaryOf(s), 0)
  const unpaid = state.staff.filter(s => !paid.has(s.id))
  const tone: Record<string, Tone> = { Pending: 'warn', Approved: 'good', Rejected: 'danger' }
  const decide = (id: string, name: string, status: 'Approved' | 'Rejected') => { actions.decideLeave(id, status); toast(`Leave ${status.toLowerCase()}. ${name} has been told.`, { tone: status === 'Approved' ? 'good' : 'warn' }) }
  const pay = (ids: string[], label: string) => {
    actions.paySalaries(month, ids)
    toast(`${label} marked as paid${modules.on('expenses') ? ' and added to Expenses' : ''}.`, modules.on('expenses') ? { actionLabel: 'Open Expenses', onAction: () => navigate('/expenses') } : undefined)
  }
  const saveLeave = () => {
    if (form.to < form.from) return
    actions.addLeave({ ...form, reason: form.reason.trim() || 'Personal work' })
    toast(`Leave request added for ${byStaff.get(form.staffId)?.name}`)
    setAdding(false); setShow('Waiting'); setForm({ ...form, reason: '' })
  }

  return (
    <>
      <PageHead title="Staff leave & payroll" subtitle="Approve leave in one click and keep the salary list in one place.">
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Add leave request</Button>
      </PageHead>
      <div className="grid cols-4 section">
        <Kpi hue="amber" icon={<Clock size={19} />} label="Waiting for your reply" value={pending.length} hint="Leave requests" />
        <Kpi hue="rose" icon={<LogOut size={19} />} label="On leave today" value={away} hint={`${state.staff.length - away} of ${state.staff.length} present`} />
        <Kpi hue="indigo" icon={<Wallet size={19} />} label={`Salary bill for ${monthLabel(month)}`} value={rupeesShort(bill)} hint={`${state.staff.length} staff members`} />
        <Kpi hue="mint" icon={<Check size={19} />} label="Paid so far" value={rupeesShort(paidSum)} hint={`${paid.size} of ${state.staff.length} staff`} />
      </div>
      <div className="card">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'leave', label: 'Leave requests', count: pending.length }, { id: 'salary', label: 'Salaries', count: unpaid.length }]} />
        {tab === 'leave' && (
          <>
            <div className="toolbar"><Segmented label="Show" options={['Waiting', 'All'] as const} value={show} onChange={setShow} /></div>
            {leaves.length === 0 ? <Empty icon={<Check size={20} />} title="Nothing is waiting" body="New leave requests from staff will show up here." /> : (
              <div className="table-wrap"><table className="table">
                <thead><tr><th>Staff member</th><th>Leave</th><th>Dates</th><th className="hide-sm">Reason</th><th>Status</th><th /></tr></thead>
                <tbody>{leaves.map(l => {
                  const s = byStaff.get(l.staffId)
                  return (
                    <tr key={l.id}>
                      <td>{s && <Who name={s.name} sub={s.role} size="sm" />}</td>
                      <td>{l.kind}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{fmtShort(l.from)}{l.to !== l.from ? ` – ${fmtShort(l.to)}` : ''} <span className="faint">· {days(diffDays(l.to, l.from) + 1)}</span></td>
                      <td className="hide-sm">{l.reason}</td>
                      <td><Badge tone={tone[l.status]} dot>{l.status === 'Pending' ? 'Waiting' : l.status}</Badge></td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{l.status === 'Pending' && s && (
                        <span className="row" style={{ justifyContent: 'flex-end' }}>
                          <Button size="sm" variant="ghost" onClick={() => decide(l.id, s.name, 'Rejected')}>Reject</Button>
                          <Button size="sm" variant="primary" icon={<Check size={14} />} onClick={() => decide(l.id, s.name, 'Approved')}>Approve</Button>
                        </span>
                      )}</td>
                    </tr>
                  )
                })}</tbody>
              </table></div>
            )}
          </>
        )}
        {tab === 'salary' && (
          <>
            <div className="toolbar">
              <div className="grow"><div className="strong">Salaries for {monthLabel(month)}</div><div className="small faint">{unpaid.length === 0 ? 'Everyone has been paid.' : `${unpaid.length} staff still to be paid`}</div></div>
              <Button variant="primary" icon={<Wallet size={15} />} disabled={unpaid.length === 0} onClick={() => pay(unpaid.map(s => s.id), `${unpaid.length} salaries`)}>Pay all pending · {rupeesShort(bill - paidSum)}</Button>
            </div>
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Staff member</th><th className="hide-sm">Department</th><th className="num">Monthly salary</th><th>Status</th><th /></tr></thead>
              <tbody>{state.staff.map(s => (
                <tr key={s.id}>
                  <td><Who name={s.name} sub={s.role} size="sm" /></td><td className="hide-sm">{s.department}</td>
                  <td className="num">{rupees(salaryOf(s))}</td>
                  <td><Badge tone={paid.has(s.id) ? 'good' : 'warn'} dot>{paid.has(s.id) ? 'Paid' : 'Not paid yet'}</Badge></td>
                  <td style={{ textAlign: 'right' }}>{!paid.has(s.id) && <Button size="sm" onClick={() => pay([s.id], `Salary of ${s.name}`)}>Mark as paid</Button>}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </>
        )}
      </div>
      {adding && (
        <Modal title="Add a leave request" description="For a staff member who asked in person or on the phone." onClose={() => setAdding(false)} footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={saveLeave}>Add request</Button></>}>
          <div className="form-grid">
            <Field label="Staff member" span><select className="select" value={form.staffId} onChange={e => setForm({ ...form, staffId: e.target.value })}>{state.staff.map(s => <option key={s.id} value={s.id}>{s.name} · {s.role}</option>)}</select></Field>
            <Field label="Type of leave" span><select className="select" value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value })}>{LEAVE_KINDS.map(k => <option key={k}>{k}</option>)}</select></Field>
            <Field label="From"><input className="input" type="date" value={form.from} onChange={e => setForm({ ...form, from: e.target.value, to: e.target.value > form.to ? e.target.value : form.to })} /></Field>
            <Field label="To" error={form.to < form.from ? 'End date is before the start date' : ''}><input className="input" type="date" min={form.from} value={form.to} onChange={e => setForm({ ...form, to: e.target.value })} /></Field>
            <Field label="Reason (optional)" span><input className="input" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="e.g. Family function" /></Field>
          </div>
        </Modal>
      )}
    </>
  )
}

/* ================= Expenses ================= */
export function ExpensesPage() {
  const { state, actions } = useStore()
  const modules = useModules()
  const toast = useToast()
  const today = todayISO()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All types')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ title: '', amount: '', category: EXPENSE_CATEGORIES[1] as string, paidTo: '', date: today, mode: 'UPI' })
  const [touched, setTouched] = useState(false)
  const since = addDays(today, -30)
  const recent = state.expenses.filter(e => e.date > since)
  const spent = recent.reduce((a, e) => a + e.amount, 0)
  const collected = state.payments.filter(p => p.date > since).reduce((a, p) => a + p.amount, 0)
  const byCat = EXPENSE_CATEGORIES.map(c => ({ label: c, value: recent.filter(e => e.category === c).reduce((a, e) => a + e.amount, 0) })).filter(r => r.value > 0).sort((a, b) => b.value - a.value)
  const needle = q.trim().toLowerCase()
  const rows = state.expenses.filter(e => (cat === 'All types' || e.category === cat) && `${e.title} ${e.paidTo} ${e.category}`.toLowerCase().includes(needle)).sort((a, b) => (a.date < b.date ? 1 : -1))
  const value = Number(form.amount)
  const errors = { title: form.title.trim().length < 3 ? 'Write what the money was spent on' : '', amount: !value || value <= 0 ? 'Enter the amount' : '' }
  const save = () => {
    setTouched(true)
    if (errors.title || errors.amount) return
    actions.addExpense({ title: form.title.trim(), amount: value, category: form.category, paidTo: form.paidTo.trim() || 'Not mentioned', date: form.date, mode: form.mode })
    toast(`${rupees(value)} recorded under ${form.category}`)
    setAdding(false); setTouched(false); setForm({ ...form, title: '', amount: '', paidTo: '' })
  }
  const exportCsv = () => { downloadCSV('expenses.csv', [['Date', 'Spent on', 'Type', 'Paid to', 'Paid by', 'Amount'], ...rows.map(e => [e.date, e.title, e.category, e.paidTo, e.mode, e.amount])]); toast(`Expenses downloaded (${rows.length} rows)`) }

  return (
    <>
      <PageHead title="Expenses" subtitle="Every rupee the school spends, in one list. No cash book needed.">
        <Button icon={<Download size={15} />} onClick={exportCsv}>Download</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Add expense</Button>
      </PageHead>
      <div className="grid cols-4 section">
        <Kpi hue="rose" icon={<HandCoins size={19} />} label="Spent in the last 30 days" value={rupeesShort(spent)} hint={`${recent.length} entries`} />
        {modules.on('fees')
          ? <><Kpi hue="mint" icon={<Wallet size={19} />} label="Fees collected in 30 days" value={rupeesShort(collected)} hint="Money that came in" />
            <Kpi hue={collected >= spent ? 'indigo' : 'amber'} icon={<Check size={19} />} label={collected >= spent ? 'Left over' : 'Short by'} value={rupeesShort(Math.abs(collected - spent))} hint="Fees collected minus money spent" /></>
          : <><Kpi hue="mint" icon={<Wallet size={19} />} label="Spent this month" value={rupeesShort(state.expenses.filter(e => monthKey(e.date) === monthKey(today)).reduce((a, e) => a + e.amount, 0))} hint={monthLabel(monthKey(today))} />
            <Kpi hue="indigo" icon={<Check size={19} />} label="Average per entry" value={rupeesShort(recent.length ? spent / recent.length : 0)} hint="Last 30 days" /></>}
        <Kpi hue="amber" icon={<ScrollText size={19} />} label="Biggest cost" value={byCat[0]?.label ?? 'None yet'} hint={byCat[0] ? `${rupeesShort(byCat[0].value)} in 30 days` : 'No expenses recorded'} />
      </div>
      <div className="grid split">
        <div className="card">
          <div className="toolbar">
            <SearchInput value={q} onChange={setQ} placeholder="Search what it was for or who was paid" />
            <select className="select auto" value={cat} onChange={e => setCat(e.target.value)} aria-label="Type of expense"><option>All types</option>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
          </div>
          {rows.length === 0 ? <Empty icon={<HandCoins size={20} />} title="No expense found" body="Try another word or type of expense." /> : (
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Date</th><th>Spent on</th><th className="hide-sm">Type</th><th className="hide-sm">Paid by</th><th className="num">Amount</th></tr></thead>
              <tbody>{rows.map(e => (
                <tr key={e.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtShort(e.date)}</td>
                  <td><div className="strong">{e.title}</div><div className="small faint">{e.paidTo}</div></td>
                  <td className="hide-sm"><Badge>{e.category}</Badge></td><td className="hide-sm" style={{ whiteSpace: 'nowrap' }}>{e.mode}</td><td className="num" style={{ whiteSpace: 'nowrap' }}>{rupees(e.amount)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
        <Card title="Where the money went" subtitle="Last 30 days, by type of expense">
          {byCat.length === 0 ? <p className="small faint">No expenses recorded in the last 30 days.</p> : <HBars rows={byCat} format={rupeesShort} />}
        </Card>
      </div>
      {adding && (
        <Modal title="Add an expense" onClose={() => setAdding(false)} footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={save}>Save expense</Button></>}>
          <div className="form-grid">
            <Field label="What was it spent on?" span error={touched ? errors.title : ''}><input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Chalk and dusters" /></Field>
            <Field label="Amount (₹)" error={touched ? errors.amount : ''}><input className="input num" inputMode="numeric" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value.replace(/[^\d]/g, '') })} /></Field>
            <Field label="Type"><select className="select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Paid to (optional)"><input className="input" value={form.paidTo} onChange={e => setForm({ ...form, paidTo: e.target.value })} placeholder="Shop or person" /></Field>
            <Field label="Date"><input className="input" type="date" max={today} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></Field>
            <div className="span-2"><div className="label" style={{ marginBottom: 6 }}>Paid by</div><div className="row wrap">{PAY_MODES.map(m => <button type="button" key={m} className="chip" aria-pressed={form.mode === m} onClick={() => setForm({ ...form, mode: m })}>{m}</button>)}</div></div>
          </div>
        </Modal>
      )}
    </>
  )
}
