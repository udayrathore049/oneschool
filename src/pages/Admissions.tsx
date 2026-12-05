import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, GraduationCap, MoreHorizontal, Phone, PhoneCall, Plus, RotateCcw, Target, UserPlus, UserX } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Badge, Button, Empty, Field, Kpi, Modal, PageHead, Popover, Tabs } from '../components/ui'
import { GRADES, LEAD_SOURCES, LEAD_STAGES, addDays, diffDays, fmtShort, relDay, todayISO, type Lead, type Tone } from '../lib/data'
import { useStore, useToast, type NewLead } from '../lib/store'

const STAGE_COLOR: Record<string, string> = { Enquiry: '#5b4bff', Application: '#0a8fe0', Assessment: '#8b3ff0', Offer: '#f08c0a', Enrolled: '#06966a' }
const STAGE_HELP: Record<string, string> = {
  Enquiry: 'Parent asked about admission', Application: 'Form filled in', Assessment: 'Interaction or test scheduled', Offer: 'Seat offered, fee pending', Enrolled: 'Admission confirmed',
}

function followChip(l: Lead, today: string): { tone: Tone; text: string } | null {
  if (!l.followUp) return null
  const n = diffDays(l.followUp, today)
  if (n < 0) return { tone: 'danger', text: `Call overdue by ${-n} ${n === -1 ? 'day' : 'days'}` }
  if (n === 0) return { tone: 'warn', text: 'Call today' }
  return { tone: 'neutral', text: `Call on ${fmtShort(l.followUp)}` }
}

export function AdmissionsPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const today = todayISO()
  const [tab, setTab] = useState<'board' | 'due' | 'lost'>('board')
  const [adding, setAdding] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)

  useEffect(() => { if (params.get('new')) { setAdding(true); setParams({}, { replace: true }) } }, [params, setParams])

  const d = useMemo(() => {
    const open = state.leads.filter(l => !l.lost)
    const lost = state.leads.filter(l => l.lost)
    const due = open.filter(l => l.followUp && l.followUp <= today).sort((a, b) => (a.followUp! < b.followUp! ? -1 : 1))
    const enrolled = open.filter(l => l.stage === 'Enrolled').length
    return { open, lost, due, enrolled, inPipeline: open.length - enrolled, rate: state.leads.length ? (enrolled / state.leads.length) * 100 : 0 }
  }, [state.leads, today])

  const move = (lead: Lead, stage: string) => {
    if (lead.stage === stage && !lead.lost) return
    actions.moveLead(lead.id, stage)
    toast(stage === 'Enrolled' ? `${lead.child} is enrolled and added to Students` : `${lead.child} moved to ${stage}`)
  }
  const nextStage = (l: Lead) => LEAD_STAGES[LEAD_STAGES.indexOf(l.stage as (typeof LEAD_STAGES)[number]) + 1]

  const card = (l: Lead) => {
    const chip = followChip(l, today)
    const next = nextStage(l)
    return (
      <article key={l.id} className={`kb-card${dragId === l.id ? ' dragging' : ''}`} draggable style={{ '--stage': STAGE_COLOR[l.stage] } as CSSProperties}
        onDragStart={e => { setDragId(l.id); e.dataTransfer.setData('text/plain', l.id); e.dataTransfer.effectAllowed = 'move' }}
        onDragEnd={() => { setDragId(null); setOver(null) }}>
        <div className="kb-menu">
          <Popover trigger={toggle => <button className="icon-btn sm" onClick={toggle} aria-label={`Actions for ${l.child}`}><MoreHorizontal size={15} /></button>}>
            {close => (
              <>
                {LEAD_STAGES.filter(s => s !== l.stage).map(s => <button key={s} className="menu-item" onClick={() => { close(); move(l, s) }}><ArrowRight size={14} />Move to {s}</button>)}
                <a className="menu-item" href={`tel:+91${l.phone.replace(/\s/g, '')}`} onClick={close}><Phone size={14} />Call {l.guardian.split(' ')[0]}</a>
                {l.stage !== 'Enrolled' && <button className="menu-item danger" onClick={() => { close(); actions.markLeadLost(l.id); toast(`${l.child} marked as not joining`, { tone: 'warn' }) }}><UserX size={14} />Mark as not joining</button>}
              </>
            )}
          </Popover>
        </div>
        <h4>{l.child}</h4>
        <p>Class {l.grade} · {l.guardian}</p>
        <p className="truncate" title={l.note}>{l.note}</p>
        <div className="kb-meta">
          <Badge>{l.source}</Badge>
          {chip && <Badge tone={chip.tone}>{chip.text}</Badge>}
          {l.stage === 'Enrolled' && <Badge tone="good"><CheckCircle2 />Enrolled</Badge>}
        </div>
        {next && <Button size="sm" variant="ghost" block style={{ marginTop: 8, justifyContent: 'space-between' }} onClick={() => move(l, next)}>Move to {next}<ArrowRight size={14} /></Button>}
      </article>
    )
  }

  return (
    <>
      <PageHead title="Admissions" subtitle="Every enquiry in one place, from the first phone call to a confirmed seat. Drag a card to move it forward.">
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>New enquiry</Button>
      </PageHead>

      <div className="grid cols-4 section">
        <Kpi icon={<UserPlus size={20} />} hue="indigo" label="Enquiries in progress" value={d.inPipeline} hint="not yet enrolled" />
        <Kpi icon={<PhoneCall size={20} />} hue="amber" label="Calls to make today" value={d.due.length} hint={d.due.length ? 'parents waiting to hear back' : 'nothing pending'} />
        <Kpi icon={<GraduationCap size={20} />} hue="mint" label="Enrolled this season" value={d.enrolled} hint="confirmed admissions" />
        <Kpi icon={<Target size={20} />} hue="pink" label="Enquiry to admission rate" value={`${Math.round(d.rate)}%`} hint={`${d.lost.length} decided not to join`} />
      </div>

      <div className="card section" style={{ overflow: 'hidden' }}>
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'board', label: 'Pipeline', count: d.open.length }, { id: 'due', label: 'Calls to make', count: d.due.length }, { id: 'lost', label: 'Not joining', count: d.lost.length }]} />
        {tab === 'board' && (
          <div className="card-body">
            <div className="kanban">
              {LEAD_STAGES.map(stage => {
                const items = d.open.filter(l => l.stage === stage)
                return (
                  <div key={stage} className={`kb-col${over === stage ? ' over' : ''}`} style={{ '--stage': STAGE_COLOR[stage] } as CSSProperties}
                    onDragOver={e => { e.preventDefault(); if (over !== stage) setOver(stage) }}
                    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null) }}
                    onDrop={e => { e.preventDefault(); const lead = state.leads.find(x => x.id === (dragId ?? e.dataTransfer.getData('text/plain'))); setOver(null); setDragId(null); if (lead) move(lead, stage) }}>
                    <div className="kb-head"><span title={STAGE_HELP[stage]}>{stage}</span><span className="count">{items.length}</span></div>
                    {items.length === 0 ? <div className="kb-empty">Drop a card here</div> : items.map(card)}
                  </div>
                )
              })}
            </div>
          </div>
        )}
        {tab === 'due' && (d.due.length === 0 ? <Empty icon={<Phone size={20} />} title="No calls pending" body="Every enquiry has a future follow-up date. New ones will show up here on the day." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Child</th><th>Parent</th><th>Stage</th><th>Follow-up</th><th>Note</th><th /></tr></thead>
            <tbody>{d.due.map(l => { const chip = followChip(l, today)!; return (
              <tr key={l.id}>
                <td><span className="strong">{l.child}</span><div className="who-sub">Class {l.grade}</div></td>
                <td>{l.guardian}<div className="who-sub num">+91 {l.phone}</div></td>
                <td><Badge>{l.stage}</Badge></td>
                <td><Badge tone={chip.tone}>{chip.text}</Badge></td>
                <td style={{ maxWidth: 260 }} className="truncate">{l.note}</td>
                <td style={{ textAlign: 'right' }}><a className="btn btn-sm" href={`tel:+91${l.phone.replace(/\s/g, '')}`}><Phone size={14} />Call</a></td>
              </tr>
            ) })}</tbody>
          </table></div>
        ))}
        {tab === 'lost' && (d.lost.length === 0 ? <Empty icon={<UserX size={20} />} title="Nobody here" body="Enquiries that decide not to join are kept here so you can learn why." /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Child</th><th>Parent</th><th>Source</th><th>Reason noted</th><th>Enquired</th><th /></tr></thead>
            <tbody>{d.lost.map(l => (
              <tr key={l.id}>
                <td><span className="strong">{l.child}</span><div className="who-sub">Class {l.grade}</div></td>
                <td>{l.guardian}</td><td>{l.source}</td><td>{l.note}</td><td>{relDay(l.createdOn, today)}</td>
                <td style={{ textAlign: 'right' }}><Button size="sm" icon={<RotateCcw size={14} />} onClick={() => { actions.moveLead(l.id, l.stage); toast(`${l.child} is back in the pipeline`) }}>Reopen</Button></td>
              </tr>
            ))}</tbody>
          </table></div>
        ))}
      </div>

      {adding && <AddLeadModal onClose={() => setAdding(false)} />}
    </>
  )
}

function AddLeadModal({ onClose }: { onClose: () => void }) {
  const { actions } = useStore()
  const toast = useToast()
  const [form, setForm] = useState<NewLead>({ child: '', guardian: '', phone: '', grade: 'I', source: 'Walk-in', note: '', followUp: addDays(todayISO(), 1) })
  const [touched, setTouched] = useState(false)
  const set = <K extends keyof NewLead>(k: K, v: NewLead[K]) => setForm(f => ({ ...f, [k]: v }))
  const digits = form.phone.replace(/\D/g, '')
  const errors = { child: form.child.trim().length < 3 ? 'Enter the child’s name' : '', guardian: form.guardian.trim().length < 3 ? 'Enter the parent’s name' : '', phone: digits.length !== 10 ? 'Enter a 10-digit mobile number' : '' }
  const submit = () => {
    setTouched(true)
    if (Object.values(errors).some(Boolean)) return
    actions.addLead({ ...form, child: form.child.trim(), guardian: form.guardian.trim(), phone: `${digits.slice(0, 5)} ${digits.slice(5)}`, note: form.note.trim() || 'No notes yet' })
    toast(`Enquiry added for ${form.child.trim()}`)
    onClose()
  }
  const err = (k: keyof typeof errors) => (touched ? errors[k] : '')
  return (
    <Modal title="New admission enquiry" description="Takes under a minute. We will remind you when it is time to call back." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={<UserPlus size={15} />} onClick={submit}>Save enquiry</Button></>}>
      <div className="form-grid">
        <Field label="Child’s name" error={err('child')}><input className="input" value={form.child} onChange={e => set('child', e.target.value)} placeholder="e.g. Kabir Mehta" /></Field>
        <Field label="Admission sought for"><select className="select" value={form.grade} onChange={e => set('grade', e.target.value)}>{GRADES.map(g => <option key={g} value={g}>Class {g}</option>)}</select></Field>
        <Field label="Parent’s name" error={err('guardian')}><input className="input" value={form.guardian} onChange={e => set('guardian', e.target.value)} placeholder="e.g. Neha Mehta" /></Field>
        <Field label="Mobile number" error={err('phone')}><input className="input" inputMode="numeric" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="98765 43210" /></Field>
        <Field label="How did they hear about us?"><select className="select" value={form.source} onChange={e => set('source', e.target.value)}>{LEAD_SOURCES.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Call back on"><input className="input" type="date" value={form.followUp ?? ''} min={todayISO()} onChange={e => set('followUp', e.target.value || null)} /></Field>
        <Field label="Notes (optional)" span><textarea className="textarea" value={form.note} onChange={e => set('note', e.target.value)} placeholder="Anything the parent asked about, e.g. transport, fee plan, sibling discount" /></Field>
      </div>
    </Modal>
  )
}
