import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Megaphone, Plus, Send } from 'lucide-react'
import { Badge, Button, Card, Empty, Field, Meter, Modal, PageHead } from '../components/ui'
import { GRADES, ROUTES, SCHOOL, SECTIONS, classKey, fmtDate, num, outstanding, rupees, timeAgo, todayISO } from '../lib/data'
import { useStore, useToast } from '../lib/store'

const CHANNELS = ['WhatsApp', 'SMS', 'App notification'] as const
const COST: Record<string, number> = { WhatsApp: 0.35, SMS: 0.18, 'App notification': 0 }
const TEMPLATES = [
  { name: 'Fee reminder', hint: 'Polite nudge with payment link', title: 'Fee reminder', body: 'Dear parent, this is a gentle reminder that the school fee for this term is pending. You can pay online at pay.schoolos.app/dps. Please ignore this message if you have already paid.' },
  { name: 'Parent–teacher meeting', hint: 'Invite with date and time', title: 'Parent–Teacher Meeting', body: 'Dear parent, the Parent–Teacher Meeting is on Saturday from 9:00 am to 1:00 pm. Please bring the report card. We look forward to meeting you.' },
  { name: 'Holiday notice', hint: 'School closed on a date', title: 'School holiday', body: 'Dear parent, the school will remain closed on Friday on account of the festival. Classes resume on Monday as usual.' },
  { name: 'Bus delay', hint: 'For one route', title: 'School bus running late', body: 'Dear parent, the school bus on your route is running about 15 minutes late this morning. We are sorry for the inconvenience.' },
  { name: 'Exam timetable', hint: 'Share the schedule', title: 'Exam timetable', body: 'Dear parent, the mid-term exams begin on the 20th. The timetable is available in the parent app. Please make sure your child revises regularly.' },
]
const AUDIENCES = ['All parents', 'Parents of one class', 'Parents with pending fees', 'Parents of students with low attendance', 'Parents on one bus route', 'All staff'] as const

export function MessagesPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [one, setOne] = useState<string | null>(null)
  const [audience, setAudience] = useState<string>('All parents')
  const [cls, setCls] = useState('VII-A')
  const [route, setRoute] = useState<string>(ROUTES[0])
  const [channels, setChannels] = useState<string[]>(['WhatsApp'])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [touched, setTouched] = useState(false)

  useEffect(() => { const s = params.get('student'); if (s) { setOne(s); setParams({}, { replace: true }) } }, [params, setParams])
  const single = state.students.find(s => s.id === one)

  const recipients = useMemo(() => {
    if (single) return 1
    const active = state.students.filter(s => s.status === 'Active')
    switch (audience) {
      case 'Parents of one class': return active.filter(s => classKey(s) === cls).length
      case 'Parents with pending fees': return active.filter(s => outstanding(s) > 0).length
      case 'Parents of students with low attendance': return active.filter(s => s.attendance < 85).length
      case 'Parents on one bus route': return active.filter(s => s.route === route).length
      case 'All staff': return state.staff.length
      default: return active.length
    }
  }, [audience, cls, route, single, state.students, state.staff])

  const audienceLabel = single ? `${single.guardian} (parent of ${single.name})` : audience === 'Parents of one class' ? `Parents of Class ${cls}` : audience === 'Parents on one bus route' ? `${route} parents` : audience
  const smsParts = Math.max(1, Math.ceil(body.length / 160))
  const cost = channels.reduce((a, c) => a + COST[c] * recipients * (c === 'SMS' ? smsParts : 1), 0)
  const errors = { title: title.trim().length < 3 ? 'Give the message a short title' : '', body: body.trim().length < 10 ? 'Write the message (at least a sentence)' : '', channels: channels.length === 0 ? 'Choose at least one way to send' : '' }
  const invalid = Object.values(errors).some(Boolean) || recipients === 0
  const toggle = (c: string) => setChannels(list => (list.includes(c) ? list.filter(x => x !== c) : [...list, c]))
  const send = () => {
    setTouched(true)
    if (invalid) return
    actions.sendBroadcast({ title: title.trim(), body: body.trim(), audience: audienceLabel, channels, recipients })
    toast(`Message sent to ${num(recipients)} ${recipients === 1 ? 'person' : 'people'}`)
    setTitle(''); setBody(''); setTouched(false); setOne(null)
  }

  return (
    <>
      <PageHead title="Messages" subtitle="Reach parents and staff on WhatsApp, SMS or the parent app. Pick who, write once, send." />

      <div className="grid split-rail section">
        <Card title="Write a message" subtitle="Start from a ready-made template or write your own">
          <div className="stack">
            <div>
              <div className="label" style={{ marginBottom: 6 }}>Templates</div>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 8 }}>
                {TEMPLATES.map(t => <button key={t.name} className="template" onClick={() => { setTitle(t.title); setBody(t.body) }}><strong>{t.name}</strong><span>{t.hint}</span></button>)}
              </div>
            </div>
            <div className="form-grid">
              {single ? (
                <Field label="Send to" span>
                  <div className="row-between card" style={{ padding: '8px 12px', background: 'var(--surface-2)' }}><span><b className="strong">{single.guardian}</b> <span className="faint">· parent of {single.name}, Class {classKey(single)}</span></span><button className="link" onClick={() => setOne(null)}>Send to a group instead</button></div>
                </Field>
              ) : (
                <>
                  <Field label="Send to" span={audience !== 'Parents of one class' && audience !== 'Parents on one bus route'}>
                    <select className="select" value={audience} onChange={e => setAudience(e.target.value)}>{AUDIENCES.map(a => <option key={a}>{a}</option>)}</select>
                  </Field>
                  {audience === 'Parents of one class' && <Field label="Class"><select className="select" value={cls} onChange={e => setCls(e.target.value)}>{GRADES.flatMap(g => SECTIONS.map(s => <option key={`${g}-${s}`}>{g}-{s}</option>))}</select></Field>}
                  {audience === 'Parents on one bus route' && <Field label="Bus route"><select className="select" value={route} onChange={e => setRoute(e.target.value)}>{ROUTES.map(r => <option key={r}>{r}</option>)}</select></Field>}
                </>
              )}
            </div>
            <div>
              <div className="label" style={{ marginBottom: 6 }}>Send on</div>
              <div className="row wrap">{CHANNELS.map(c => <button key={c} className="chip" aria-pressed={channels.includes(c)} onClick={() => toggle(c)}>{c}</button>)}</div>
              {touched && errors.channels && <div className="error" style={{ marginTop: 6 }}>{errors.channels}</div>}
            </div>
            <Field label="Title" error={touched ? errors.title : ''}><input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Parent–Teacher Meeting on Saturday" maxLength={80} /></Field>
            <Field label="Message" error={touched ? errors.body : ''} hint={`${body.length} characters${channels.includes('SMS') ? ` · ${smsParts} SMS ${smsParts === 1 ? 'part' : 'parts'} each` : ''}`}>
              <textarea className="textarea" rows={5} value={body} onChange={e => setBody(e.target.value)} placeholder="Write in simple language. Parents read this on their phone." />
            </Field>
            <div className="row-between wrap" style={{ paddingTop: 4 }}>
              <span className="small muted">Goes to <b className="strong num">{num(recipients)}</b> {recipients === 1 ? 'person' : 'people'} · estimated cost <b className="strong num">{cost === 0 ? 'free' : rupees(Math.ceil(cost))}</b></span>
              <Button variant="primary" icon={<Send size={15} />} onClick={send} disabled={recipients === 0}>Send message</Button>
            </div>
          </div>
        </Card>

        <Card title="Preview" subtitle="How it looks on a parent’s phone">
          <div className="phone">
            <div className="phone-screen">
              <div className="phone-bar"><Megaphone size={15} />{SCHOOL.name}</div>
              <div className="bubble"><b>{title || 'Your title'}</b>{body || 'Your message will appear here as you type.'}<small>{new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date())}</small></div>
            </div>
          </div>
        </Card>
      </div>

      <Card flush title="Sent messages" subtitle="Delivery and read rates for everything you have sent">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Message</th><th className="hide-sm">Sent on</th><th className="num">People</th><th style={{ width: 170 }}>Delivered</th><th style={{ width: 170 }} className="hide-sm">Read</th></tr></thead>
            <tbody>
              {state.broadcasts.map(b => {
                const delivered = b.recipients ? (b.delivered / b.recipients) * 100 : 0
                const read = b.recipients ? (b.read / b.recipients) * 100 : 0
                return (
                  <tr key={b.id}>
                    <td><div className="strong">{b.title}</div><div className="who-sub">{b.audience} · {timeAgo(b.sentOn)}</div></td>
                    <td className="hide-sm"><div className="row wrap" style={{ gap: 4 }}>{b.channels.map(c => <Badge key={c}>{c}</Badge>)}</div></td>
                    <td className="num">{num(b.recipients)}</td>
                    <td><div className="row"><div className="grow"><Meter value={delivered} tone="good" thin /></div><span className="num small strong" style={{ width: 38, textAlign: 'right' }}>{Math.round(delivered)}%</span></div></td>
                    <td className="hide-sm">{b.read === 0 ? <span className="faint small">Just sent</span> : <div className="row"><div className="grow"><Meter value={read} thin /></div><span className="num small strong" style={{ width: 38, textAlign: 'right' }}>{Math.round(read)}%</span></div>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

/* ================= Notices ================= */
export function NoticesPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const today = todayISO()
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ title: '', body: '', audience: 'All students', priority: 'Normal' as 'High' | 'Normal' })
  const [touched, setTouched] = useState(false)
  const bad = form.title.trim().length < 3 || form.body.trim().length < 5
  const save = (status: 'Published' | 'Draft') => {
    setTouched(true)
    if (bad) return
    actions.addAnnouncement({ ...form, title: form.title.trim(), body: form.body.trim(), status })
    toast(status === 'Published' ? 'Notice published on the notice board and parent app' : 'Notice saved as a draft')
    setAdding(false); setTouched(false); setForm({ title: '', body: '', audience: 'All students', priority: 'Normal' })
  }
  return (
    <>
      <PageHead title="Notices" subtitle="The school notice board. Published notices also appear in the parent app.">
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>New notice</Button>
      </PageHead>
      {state.announcements.length === 0 ? <div className="card"><Empty icon={<Megaphone size={20} />} title="No notices yet" body="Publish your first notice to share news with students and parents." /></div> : (
        <div className="grid cols-2">
          {state.announcements.map(a => (
            <article key={a.id} className="card card-pad">
              <div className="row-between" style={{ marginBottom: 8 }}>
                <div className="row wrap"><Badge tone={a.status === 'Published' ? 'good' : 'neutral'} dot>{a.status}</Badge>{a.priority === 'High' && <Badge tone="danger">Important</Badge>}</div>
                <span className="small faint">{a.date === today ? 'Today' : fmtDate(a.date)}</span>
              </div>
              <h3 className="card-title" style={{ fontSize: 16 }}>{a.title}</h3>
              <p className="muted" style={{ marginTop: 6 }}>{a.body}</p>
              <div className="small faint" style={{ marginTop: 12 }}>For: {a.audience}</div>
            </article>
          ))}
        </div>
      )}
      {adding && (
        <Modal title="New notice" description="Keep it short. Parents see the title first." onClose={() => setAdding(false)}
          footer={<><Button onClick={() => save('Draft')}>Save as draft</Button><Button variant="primary" onClick={() => save('Published')}>Publish</Button></>}>
          <div className="form-grid">
            <Field label="Title" span error={touched && form.title.trim().length < 3 ? 'Add a title' : ''}><input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Annual Day rehearsal schedule" /></Field>
            <Field label="Details" span error={touched && form.body.trim().length < 5 ? 'Add a few words of detail' : ''}><textarea className="textarea" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} placeholder="What should students and parents know?" /></Field>
            <Field label="Who is it for?"><select className="select" value={form.audience} onChange={e => setForm({ ...form, audience: e.target.value })}><option>All students</option><option>Parents</option><option>Staff</option><option>Classes I – V</option><option>Classes VI – X</option><option>Classes XI – XII</option></select></Field>
            <Field label="Importance"><select className="select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as 'High' | 'Normal' })}><option value="Normal">Normal</option><option value="High">Important</option></select></Field>
          </div>
        </Modal>
      )}
    </>
  )
}
