import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Banknote, BellRing, CalendarCheck, CheckCircle2, CreditCard, Download, FileText, Hourglass, IndianRupee, Plus, Printer, Receipt, Search, Send, TriangleAlert, WalletCards, X } from 'lucide-react'
import { Avatar, Badge, Button, Card, Empty, Field, Kpi, Modal, PageHead, Pager, SearchInput, SegBar, Segmented, Tabs } from '../components/ui'
import {
  GRADES, PAY_MODES, SCHOOL, annualFee, classKey, downloadCSV, feeStatus, feeSummary, fmtDate, monthName, num, outstanding, overdueDays, pct, rupees,
  rupeesShort, timeAgo, todayISO, type Payment, type Student,
} from '../lib/data'
import { useStore, useToast } from '../lib/store'

const PER = 10

/* ================= Fee collection ================= */
export function FeesPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const today = todayISO()
  const [tab, setTab] = useState<'Overdue' | 'Due soon' | 'Paid'>('Overdue')
  const [q, setQ] = useState('')
  const [grade, setGrade] = useState('All classes')
  const [page, setPage] = useState(1)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [collect, setCollect] = useState<{ studentId?: string } | null>(null)
  const [receipt, setReceipt] = useState<Payment | null>(null)
  const [remind, setRemind] = useState<string[] | null>(null)

  useEffect(() => {
    const c = params.get('collect')
    if (c) { setCollect({ studentId: c === '1' ? undefined : c }); setParams({}, { replace: true }) }
  }, [params, setParams])

  const d = useMemo(() => {
    const active = state.students.filter(s => s.status === 'Active')
    const by = { Overdue: [] as Student[], 'Due soon': [] as Student[], Paid: [] as Student[] }
    active.forEach(s => by[feeStatus(s, today)].push(s))
    by.Overdue.sort((a, b) => overdueDays(b, today) - overdueDays(a, today))
    by['Due soon'].sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))
    return { by, summary: feeSummary(state, today) }
  }, [state, today])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return d.by[tab].filter(s => (grade === 'All classes' || s.grade === grade) && (!needle || `${s.name} ${s.admissionNo} ${s.guardian}`.toLowerCase().includes(needle)))
  }, [d, tab, q, grade])
  useEffect(() => { setPage(1); setPicked(new Set()) }, [tab, q, grade])

  const pages = Math.max(1, Math.ceil(rows.length / PER))
  const visible = rows.slice((page - 1) * PER, page * PER)
  const pickedTotal = rows.filter(s => picked.has(s.id)).reduce((a, s) => a + outstanding(s), 0)
  const allPicked = visible.length > 0 && visible.every(s => picked.has(s.id))
  const toggle = (id: string) => setPicked(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const toggleAll = () => setPicked(p => { const n = new Set(p); visible.forEach(s => (allPicked ? n.delete(s.id) : n.add(s.id))); return n })
  const s = d.summary

  return (
    <>
      <PageHead title="Fee collection" subtitle="See who has paid, remind those who have not, and record payments with a printed receipt.">
        <Button icon={<BellRing size={15} />} disabled={d.by.Overdue.length === 0} onClick={() => setRemind(d.by.Overdue.map(x => x.id))}>Remind all overdue</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setCollect({})}>Collect a fee</Button>
      </PageHead>

      <div className="grid cols-4 section">
        <Kpi icon={<FileText size={20} />} hue="indigo" label="Billed this session" value={rupeesShort(s.billed)} hint="3 of 4 installments" />
        <Kpi icon={<WalletCards size={20} />} hue="mint" label="Collected" value={rupeesShort(s.paid)} hint={`${pct(s.rate, 0)} of billed`} />
        <Kpi icon={<Hourglass size={20} />} hue="amber" label="Due soon" value={rupeesShort(s.dueSoon)} hint={`${d.by['Due soon'].length} families, not late yet`} />
        <Kpi icon={<TriangleAlert size={20} />} hue="rose" label="Overdue" value={rupeesShort(s.overdue)} hint={`${s.overdueCount} families past the due date`} />
      </div>

      <Card className="section" title="Where this session’s fees stand" subtitle={`${rupees(s.paid)} collected of ${rupees(s.billed)} billed`}>
        <SegBar parts={[
          { label: 'Collected', value: s.paid, color: 'var(--good-solid)', display: rupeesShort(s.paid) },
          { label: 'Due soon', value: s.dueSoon, color: 'var(--c4)', display: rupeesShort(s.dueSoon) },
          { label: 'Overdue', value: s.overdue, color: 'var(--danger-solid)', display: rupeesShort(s.overdue) },
        ]} />
      </Card>

      <div className="card">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'Overdue', label: 'Overdue', count: d.by.Overdue.length }, { id: 'Due soon', label: 'Due soon', count: d.by['Due soon'].length }, { id: 'Paid', label: 'Fully paid', count: d.by.Paid.length }]} />
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Search student or parent" />
          <select className="select auto" value={grade} onChange={e => setGrade(e.target.value)} aria-label="Class"><option>All classes</option>{GRADES.map(g => <option key={g} value={g}>Class {g}</option>)}</select>
        </div>
        {picked.size > 0 && (
          <div className="bulkbar">
            <span className="num">{picked.size} selected · {rupees(pickedTotal)} pending</span>
            <Button size="sm" variant="primary" icon={<Send size={14} />} onClick={() => setRemind([...picked])}>Send reminder</Button>
            <Button size="sm" variant="ghost" icon={<X size={14} />} onClick={() => setPicked(new Set())}>Clear</Button>
          </div>
        )}
        {visible.length === 0 ? (
          <Empty icon={<CheckCircle2 size={20} />} title={tab === 'Paid' ? 'No fully paid students match' : `Nothing ${tab.toLowerCase()} here`} body={q || grade !== 'All classes' ? 'Try clearing the search or class filter.' : 'Great. There is nobody in this list right now.'} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr>
                {tab !== 'Paid' && <th style={{ width: 36 }}><input type="checkbox" className="check" checked={allPicked} onChange={toggleAll} aria-label="Select all on this page" /></th>}
                <th>Student</th><th className="hide-sm">Parent</th><th className="num">{tab === 'Paid' ? 'Paid' : 'Pending'}</th><th>{tab === 'Paid' ? 'Status' : 'Due date'}</th>
                {tab !== 'Paid' && <th className="hide-sm">Last reminder</th>}<th />
              </tr></thead>
              <tbody>
                {visible.map(st => {
                  const od = overdueDays(st, today)
                  const last = state.reminders[st.id]
                  return (
                    <tr key={st.id}>
                      {tab !== 'Paid' && <td><input type="checkbox" className="check" checked={picked.has(st.id)} onChange={() => toggle(st.id)} aria-label={`Select ${st.name}`} /></td>}
                      <td><div className="who"><Avatar name={st.name} /><div><div className="who-name">{st.name}</div><div className="who-sub">Class {classKey(st)}</div></div></div></td>
                      <td className="hide-sm">{st.guardian}<div className="who-sub num">+91 {st.phone}</div></td>
                      <td className="num">{rupees(tab === 'Paid' ? st.feePaid : outstanding(st))}</td>
                      <td>{tab === 'Paid' ? <Badge tone="good" dot>Paid</Badge> : od > 0 ? <Badge tone={od > 30 ? 'danger' : 'warn'}>{od} {od === 1 ? 'day' : 'days'} late</Badge> : <span>{fmtDate(st.dueDate)}</span>}</td>
                      {tab !== 'Paid' && <td className="hide-sm">{last ? <Badge tone="accent">Sent {timeAgo(last).toLowerCase()}</Badge> : <span className="faint">Not sent yet</span>}</td>}
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {tab !== 'Paid' && <><Button size="sm" variant="ghost" onClick={() => setRemind([st.id])}>Remind</Button> <Button size="sm" onClick={() => setCollect({ studentId: st.id })}>Collect</Button></>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > PER && <Pager page={page} pages={pages} total={rows.length} per={PER} onPage={setPage} />}
      </div>

      {collect && <CollectModal studentId={collect.studentId} onClose={() => setCollect(null)} onDone={p => { setCollect(null); setReceipt(p) }} />}
      {receipt && <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />}
      {remind && <RemindModal ids={remind} onClose={() => setRemind(null)} onSend={channel => {
        actions.sendReminders(remind, channel)
        toast(`Reminder sent to ${remind.length} ${remind.length === 1 ? 'family' : 'families'} on ${channel}`)
        setRemind(null); setPicked(new Set())
      }} />}
    </>
  )
}

function RemindModal({ ids, onClose, onSend }: { ids: string[]; onClose: () => void; onSend: (channel: string) => void }) {
  const { state } = useStore()
  const [channel, setChannel] = useState<'WhatsApp' | 'SMS' | 'WhatsApp + SMS'>('WhatsApp')
  const list = state.students.filter(s => ids.includes(s.id))
  const first = list[0]
  const total = list.reduce((a, s) => a + outstanding(s), 0)
  return (
    <Modal title={`Send fee reminder to ${ids.length} ${ids.length === 1 ? 'family' : 'families'}`} description={`${rupees(total)} pending in total. Each parent gets their own amount and payment link.`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={<Send size={15} />} onClick={() => onSend(channel)}>Send {ids.length === 1 ? 'reminder' : `${ids.length} reminders`}</Button></>}>
      <div className="stack">
        <Field label="Send on"><Segmented label="Channel" options={['WhatsApp', 'SMS', 'WhatsApp + SMS'] as const} value={channel} onChange={setChannel} /></Field>
        <div>
          <div className="label" style={{ marginBottom: 6 }}>What the parent will read</div>
          <div className="card card-pad small" style={{ background: 'var(--surface-2)', lineHeight: 1.6 }}>
            Dear {first?.guardian ?? 'Parent'}, this is a gentle reminder that the school fee of <b>{rupees(first ? outstanding(first) : 0)}</b> for {first?.name ?? 'your child'} (Class {first ? classKey(first) : ''}) is pending. You can pay online here: <span style={{ color: 'var(--accent-text)' }}>pay.schoolos.app/dps/{first?.admissionNo.toLowerCase()}</span>. Thank you, {SCHOOL.name}.
          </div>
        </div>
      </div>
    </Modal>
  )
}

export function CollectModal({ studentId, onClose, onDone }: { studentId?: string; onClose: () => void; onDone: (p: Payment) => void }) {
  const { state, actions } = useStore()
  const [id, setId] = useState(studentId)
  const [q, setQ] = useState('')
  const student = state.students.find(s => s.id === id)
  const due = student ? outstanding(student) : 0
  const inst = student ? Math.round(annualFee(student.grade) / 4) : 0
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState<string>('UPI')
  const [note, setNote] = useState('')
  const [touched, setTouched] = useState(false)
  useEffect(() => { if (student) setAmount(String(outstanding(student))) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const matches = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const pool = needle ? state.students.filter(s => `${s.name} ${s.admissionNo} ${s.guardian}`.toLowerCase().includes(needle)) : state.students.filter(s => outstanding(s) > 0)
    return pool.slice(0, 6)
  }, [q, state.students])

  const value = Number(amount)
  const error = !student ? '' : due === 0 ? 'This student has no pending fees.' : !value || value <= 0 ? 'Enter the amount received' : value > due ? `This is more than the pending amount of ${rupees(due)}` : ''
  const submit = () => { setTouched(true); if (!student || error) return; onDone(actions.recordPayment(student.id, value, mode, note.trim() || 'Fee payment')) }

  return (
    <Modal title="Collect a fee" description={student ? 'Check the amount and how it was paid. A receipt is created automatically.' : 'First, find the student.'} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={<IndianRupee size={15} />} disabled={!student || due === 0} onClick={submit}>Save and show receipt</Button></>}>
      {!student ? (
        <div className="stack">
          <div className="search" style={{ maxWidth: 'none' }}><Search size={15} /><input className="input" autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Type a student name or admission number" aria-label="Find student" /></div>
          <div>
            <div className="eyebrow" style={{ marginBottom: 6 }}>{q ? 'Matching students' : 'Students with pending fees'}</div>
            <div className="card" style={{ overflow: 'hidden' }}>
              {matches.length === 0 ? <Empty icon={<Search size={20} />} title="No student found" body="Check the spelling or try the admission number." /> : matches.map(s => (
                <button key={s.id} className="list-row" onClick={() => setId(s.id)}>
                  <Avatar name={s.name} size="sm" />
                  <span className="grow"><span className="list-title" style={{ display: 'block' }}>{s.name}</span><span className="list-sub">Class {classKey(s)} · {s.admissionNo}</span></span>
                  <span className="num strong">{outstanding(s) > 0 ? rupees(outstanding(s)) : 'Paid'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="stack">
          <div className="row-between card card-pad" style={{ background: 'var(--surface-2)', padding: 14 }}>
            <div className="who"><Avatar name={student.name} /><div><div className="who-name">{student.name}</div><div className="who-sub">Class {classKey(student)} · {student.guardian}</div></div></div>
            {!studentId && <button className="link" onClick={() => setId(undefined)}>Change</button>}
          </div>
          <Field label="Amount received (₹)" error={touched || due === 0 ? error : ''} hint={`Pending: ${rupees(due)}`}>
            <input className="input num" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value.replace(/[^\d]/g, ''))} style={{ fontSize: 18, fontWeight: 600, height: 44 }} />
          </Field>
          {due > 0 && <div className="row wrap">
            <button className="chip" aria-pressed={value === due} onClick={() => setAmount(String(due))}>Full pending {rupees(due)}</button>
            {inst < due && <button className="chip" aria-pressed={value === inst} onClick={() => setAmount(String(inst))}>One installment {rupees(inst)}</button>}
          </div>}
          <div><div className="label" style={{ marginBottom: 6 }}>Paid by</div><div className="row wrap">{PAY_MODES.map(m => <button key={m} className="chip" aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>)}</div></div>
          <Field label="Note (optional)"><input className="input" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Term 3 installment, cheque no. 004512" /></Field>
        </div>
      )}
    </Modal>
  )
}

export function ReceiptModal({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const { state } = useStore()
  const toast = useToast()
  const s = state.students.find(x => x.id === payment.studentId)
  if (!s) return null
  return (
    <Modal title="Payment receipt" onClose={onClose}
      footer={<><Button icon={<Send size={15} />} onClick={() => toast(`Receipt sent to ${s.guardian} on WhatsApp`)}>Send to parent</Button><Button icon={<Printer size={15} />} onClick={() => window.print()}>Print</Button><Button variant="primary" onClick={onClose}>Done</Button></>}>
      <div className="receipt">
        <div className="receipt-head">
          <div><div className="strong" style={{ fontSize: 16 }}>{SCHOOL.name}</div><div className="small faint">{SCHOOL.campus}, {SCHOOL.city} · Session {SCHOOL.session}</div></div>
          <div style={{ textAlign: 'right' }}><div className="small faint">Receipt</div><div className="strong num">{payment.receiptNo}</div></div>
        </div>
        <div style={{ padding: '20px 0', textAlign: 'center' }}>
          <Badge tone="good"><CheckCircle2 />Payment received</Badge>
          <div className="receipt-amount num" style={{ marginTop: 10 }}>{rupees(payment.amount)}</div>
          <div className="small faint">{fmtDate(payment.date)} · {payment.mode}</div>
        </div>
        <dl className="kv" style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 16 }}>
          <dt>Student</dt><dd>{s.name}</dd>
          <dt>Class</dt><dd>{classKey(s)} · <span className="num">{s.admissionNo}</span></dd>
          <dt>Paid by</dt><dd>{s.guardian}</dd>
          <dt>For</dt><dd>{payment.note}</dd>
          <dt>Balance pending</dt><dd className="num">{rupees(outstanding(s))}</dd>
        </dl>
      </div>
    </Modal>
  )
}

/* ================= Payments ================= */
export function PaymentsPage() {
  const { state } = useStore()
  const today = todayISO()
  const [q, setQ] = useState('')
  const [mode, setMode] = useState('All payment types')
  const [page, setPage] = useState(1)
  const [receipt, setReceipt] = useState<Payment | null>(null)
  const [collect, setCollect] = useState(false)
  const byId = useMemo(() => new Map(state.students.map(s => [s.id, s])), [state.students])

  const d = useMemo(() => {
    const month = today.slice(0, 7)
    const inMonth = state.payments.filter(p => p.date.startsWith(month))
    const todayTotal = state.payments.filter(p => p.date === today).reduce((a, p) => a + p.amount, 0)
    const modes = PAY_MODES.map(m => ({ label: m, value: inMonth.filter(p => p.mode === m).reduce((a, p) => a + p.amount, 0) }))
    return { inMonth, monthTotal: inMonth.reduce((a, p) => a + p.amount, 0), todayTotal, modes, top: [...modes].sort((a, b) => b.value - a.value)[0] }
  }, [state.payments, today])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return state.payments.filter(p => {
      if (mode !== 'All payment types' && p.mode !== mode) return false
      if (!needle) return true
      const s = byId.get(p.studentId)
      return `${p.receiptNo} ${s?.name ?? ''} ${s?.admissionNo ?? ''}`.toLowerCase().includes(needle)
    })
  }, [state.payments, q, mode, byId])
  useEffect(() => { setPage(1) }, [q, mode])
  const pages = Math.max(1, Math.ceil(rows.length / PER))
  const colors = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c-muted)']
  const exportCsv = () => downloadCSV('payments.csv', [['Receipt', 'Date', 'Student', 'Class', 'Mode', 'Amount'], ...rows.map(p => { const s = byId.get(p.studentId); return [p.receiptNo, p.date, s?.name ?? '', s ? classKey(s) : '', p.mode, p.amount] })])

  return (
    <>
      <PageHead title="Payments" subtitle="Every fee payment and its receipt. Click a row to open or reprint the receipt.">
        <Button icon={<Download size={15} />} onClick={exportCsv}>Export</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setCollect(true)}>Collect a fee</Button>
      </PageHead>

      <div className="grid cols-4 section">
        <Kpi icon={<Banknote size={20} />} hue="mint" label="Collected today" value={rupeesShort(d.todayTotal)} hint={fmtDate(today)} />
        <Kpi icon={<CalendarCheck size={20} />} hue="indigo" label={`Collected in ${monthName(new Date().getMonth())}`} value={rupeesShort(d.monthTotal)} hint="month so far" />
        <Kpi icon={<Receipt size={20} />} hue="sky" label="Receipts this month" value={num(d.inMonth.length)} hint="payments recorded" />
        <Kpi icon={<CreditCard size={20} />} hue="violet" label="Most used this month" value={d.top?.value ? d.top.label : '—'} hint={d.top?.value ? `${pct((d.top.value / Math.max(1, d.monthTotal)) * 100, 0)} of the amount` : 'no payments yet'} />
      </div>

      <Card className="section" title="How parents paid this month" subtitle="Share of the amount collected, by payment type">
        {d.monthTotal === 0 ? <p className="muted small">No payments recorded this month yet.</p> : <SegBar parts={d.modes.map((m, i) => ({ label: m.label, value: m.value, color: colors[i], display: rupeesShort(m.value) }))} />}
      </Card>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Search receipt no. or student" />
          <select className="select auto" value={mode} onChange={e => setMode(e.target.value)} aria-label="Payment type"><option>All payment types</option>{PAY_MODES.map(m => <option key={m}>{m}</option>)}</select>
        </div>
        {rows.length === 0 ? <Empty icon={<Receipt size={20} />} title="No payments found" body="Try another receipt number, student name or payment type." /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Receipt</th><th>Date</th><th>Student</th><th className="hide-sm">Paid by</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {rows.slice((page - 1) * PER, page * PER).map(p => {
                  const s = byId.get(p.studentId)
                  return (
                    <tr key={p.id} className="clickable" onClick={() => setReceipt(p)}>
                      <td><span className="num strong">{p.receiptNo}</span></td><td>{fmtDate(p.date)}</td>
                      <td>{s?.name ?? 'Unknown'}<span className="faint"> · {s ? classKey(s) : ''}</span></td>
                      <td className="hide-sm"><Badge>{p.mode}</Badge></td><td className="num">{rupees(p.amount)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > PER && <Pager page={page} pages={pages} total={rows.length} per={PER} onPage={setPage} />}
      </div>
      {collect && <CollectModal onClose={() => setCollect(false)} onDone={p => { setCollect(false); setReceipt(p) }} />}
      {receipt && <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />}
    </>
  )
}
