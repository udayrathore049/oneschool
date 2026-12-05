import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarPlus, ClipboardCheck, Eye, HeartPulse, MessageSquare, TrendingUp } from 'lucide-react'
import { Avatar, Badge, Button, Card, Empty, HBars, Kpi, PageHead, Pager, SegBar, Segmented } from '../components/ui'
import { GRADES, LEAD_SOURCES, SECTIONS, classKey, feeSummary, outstanding, overdueDays, riskOf, riskTone, rupeesShort, todayISO, addDays } from '../lib/data'
import { useModules } from '../lib/modules'
import { useStore, useToast } from '../lib/store'

const PER = 6

export function InsightsPage() {
  const { state, actions } = useStore()
  const toast = useToast()
  const modules = useModules()
  const has = { fees: modules.on('fees'), attendance: modules.on('attendance'), admissions: modules.on('admissions'), messages: modules.on('communication') }
  const navigate = useNavigate()
  const today = todayISO()
  const [level, setLevel] = useState<'Needs support' | 'Watch' | 'All flagged'>('Needs support')
  const [page, setPage] = useState(1)
  const [asked, setAsked] = useState<Record<string, boolean>>({})

  const d = useMemo(() => {
    const active = state.students.filter(s => s.status === 'Active')
    const flagged = active.map(s => ({ s, risk: riskOf(s, today) })).filter(x => x.risk.level !== 'Low').sort((a, b) => b.risk.score - a.risk.score)
    const fees = feeSummary(state, today)
    const week = addDays(today, 7)
    const dueThisWeek = active.filter(s => outstanding(s) > 0 && overdueDays(s, today) === 0 && s.dueDate <= week)
    const likely = fees.dueSoon * 0.84 + fees.overdue * 0.3
    const classes = GRADES.flatMap(g => SECTIONS.map(sec => {
      const list = active.filter(s => s.grade === g && s.section === sec)
      return { label: `${g}-${sec}`, value: list.length ? Math.round((list.reduce((a, s) => a + s.attendance, 0) / list.length) * 10) / 10 : 0 }
    })).sort((a, b) => a.value - b.value)
    const sources = LEAD_SOURCES.map(src => {
      const all = state.leads.filter(l => l.source === src)
      const won = all.filter(l => l.stage === 'Enrolled' && !l.lost).length
      return { label: src, total: all.length, won, rate: all.length ? (won / all.length) * 100 : 0 }
    }).filter(x => x.total > 0).sort((a, b) => b.rate - a.rate)
    return { flagged, fees, dueThisWeek, likely, classes, sources }
  }, [state, today])

  const list = d.flagged.filter(x => level === 'All flagged' || (level === 'Needs support' ? x.risk.level === 'High' : x.risk.level === 'Medium'))
  const pages = Math.max(1, Math.ceil(list.length / PER))
  const visible = list.slice((page - 1) * PER, page * PER)
  const high = d.flagged.filter(x => x.risk.level === 'High').length
  const best = d.sources[0]

  return (
    <>
      <PageHead title="Insights" subtitle="Early warnings and simple suggestions, worked out from your attendance, marks and fee records." />

      <div className={`grid ${has.fees && has.attendance ? 'cols-4' : has.fees || has.attendance ? 'cols-3' : 'cols-2'} section`}>
        <Kpi icon={<HeartPulse size={20} />} hue="rose" label="Students who need support" value={high} hint="act this week" />
        <Kpi icon={<Eye size={20} />} hue="amber" label="Students to keep an eye on" value={d.flagged.length - high} hint="early signs only" />
        {has.fees && <Kpi icon={<TrendingUp size={20} />} hue="mint" label="Likely to be collected in 30 days" value={rupeesShort(d.likely)} hint={`of ${rupeesShort(d.fees.pending)} pending`} />}
        {has.attendance && <Kpi icon={<ClipboardCheck size={20} />} hue="indigo" label="Lowest class attendance" value={`${d.classes[0]?.value ?? 0}%`} hint={`Class ${d.classes[0]?.label ?? '—'}`} />}
      </div>

      <div className={`grid ${has.fees || has.attendance || (has.admissions && best) ? 'split-rail' : ''}`}>
        <Card flush title="Students flagged by the early-warning check" subtitle="Each student shows the exact reason, so staff know what to talk about"
          action={<Segmented label="Risk level" options={['Needs support', 'Watch', 'All flagged'] as const} value={level} onChange={v => { setLevel(v); setPage(1) }} />}>
          {visible.length === 0 ? <Empty icon={<HeartPulse size={20} />} title="No students in this group" body="That is good news. Check the other groups or come back after the next exam." /> : (
            <div className="list" style={{ borderTop: '1px solid var(--border)' }}>
              {visible.map(({ s, risk }) => (
                <div className="list-row" key={s.id} style={{ alignItems: 'flex-start', paddingTop: 16, paddingBottom: 16 }}>
                  <Avatar name={s.name} />
                  <div className="grow">
                    <div className="row wrap" style={{ marginBottom: 6 }}>
                      <button className="link strong" style={{ color: 'var(--text)', fontSize: 14 }} onClick={() => navigate(`/students?id=${s.id}`)}>{s.name}</button>
                      <span className="faint small">Class {classKey(s)}</span>
                      <Badge tone={riskTone(risk.level)}>{risk.level === 'High' ? 'Needs support' : 'Watch'}</Badge>
                    </div>
                    <div style={{ display: 'grid', gap: 2 }}>{risk.reasons.map(r => <div className="reason" key={r}>{r}</div>)}</div>
                    <div className="row wrap" style={{ marginTop: 12 }}>
                      {has.messages && <Button size="sm" icon={<MessageSquare size={14} />} onClick={() => navigate(`/messages?student=${s.id}`)}>Message parent</Button>}
                      <Button size="sm" variant="ghost" icon={<CalendarPlus size={14} />} disabled={asked[s.id]} onClick={() => {
                        setAsked(a => ({ ...a, [s.id]: true }))
                        actions.logActivity({ title: 'Parent meeting requested', detail: `${s.name} · Class ${classKey(s)}`, kind: 'student' })
                        toast(`Meeting request sent to ${s.guardian}`)
                      }}>{asked[s.id] ? 'Meeting requested' : 'Request a meeting'}</Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {list.length > PER && <Pager page={page} pages={pages} total={list.length} per={PER} onPage={setPage} />}
        </Card>

        {(has.fees || has.attendance || (has.admissions && best)) && <div className="stack" style={{ alignContent: 'start' }}>
          {has.fees && <Card title="Fee collection outlook" subtitle="Based on how families usually pay">
            <SegBar parts={[
              { label: 'Likely to come in', value: d.likely, color: 'var(--c1)', display: rupeesShort(d.likely) },
              { label: 'May need a reminder', value: Math.max(0, d.fees.pending - d.likely), color: 'var(--c4)', display: rupeesShort(Math.max(0, d.fees.pending - d.likely)) },
            ]} />
            <div className="banner tone-accent" style={{ marginTop: 16, alignItems: 'flex-start' }}>
              <span><b>{d.dueThisWeek.length} families</b> have fees due in the next 7 days. A reminder before the due date usually gets paid faster.</span>
            </div>
            <Button block style={{ marginTop: 12 }} onClick={() => navigate('/fees')}>Go to fee collection</Button>
          </Card>}
          {has.attendance && <Card title="Classes with the lowest attendance" subtitle="Average for this term">
            <HBars rows={d.classes.slice(0, 6)} format={v => `${v}%`} />
          </Card>}
          {has.admissions && best && (
            <Card title="Where admissions come from" subtitle="Share of enquiries that enrolled">
              <HBars rows={d.sources.map(x => ({ label: x.label, value: Math.round(x.rate) }))} format={v => `${v}%`} />
              <p className="small muted" style={{ marginTop: 12 }}><b className="strong">{best.label}</b> converts best: {best.won} of {best.total} enquiries enrolled. It is worth asking happy parents to refer a friend.</p>
            </Card>
          )}
        </div>}
      </div>
    </>
  )
}
