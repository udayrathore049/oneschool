import { useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Lock, Rocket, School } from 'lucide-react'
import { Badge, Button, Empty, PageHead } from '../components/ui'
import { capText, rupees } from '../lib/data'
import { CORE_INCLUDES, MODULES, ROADMAP, lowerFirst, planWith, useModules, type ModuleDef, type ModuleId } from '../lib/modules'
import { useToast } from '../lib/store'

/* ================= Modules: what this school has, and what a bigger plan adds ================= */
export function ModulesPage() {
  const modules = useModules()
  const toast = useToast()
  const navigate = useNavigate()
  const { plan, client } = modules
  const mine = MODULES.filter(m => modules.on(m.id))
  const more = MODULES.filter(m => !modules.on(m.id))
  const price = plan.custom ? client.price ?? 0 : plan.monthly

  const card = (m: ModuleDef) => {
    const on = modules.on(m.id), inPlan = modules.inPlan(m.id)
    const from = planWith(modules.plans, m.id)
    return (
      <div key={m.id} className={`card module hue-${m.hue}${on ? '' : ' off'}`}>
        <div className="module-top">
          <span className="module-icon"><m.icon size={22} /></span>
          <div className="grow"><h3>{m.name}</h3><p>{m.tagline}</p></div>
          {!on && <Lock size={16} className="faint" aria-label="Not in your plan" />}
        </div>
        <div className="module-replaces">No more: <b>{lowerFirst(m.replaces)}</b></div>
        <ul>{m.includes.map(i => <li key={i}><Check size={14} strokeWidth={3} />{i}</li>)}</ul>
        <div className="module-foot">
          {on
            ? <><Badge tone="good" dot>{inPlan ? 'In your plan' : 'Added for your school'}</Badge><button className="link" onClick={() => navigate(m.paths[0])}>Open <ArrowRight size={13} /></button></>
            : inPlan
              ? <><span className="small faint">Switched off for your school</span><button className="link" onClick={() => toast(`Request sent. The SchoolOS team will switch on ${m.name}.`)}>Ask to switch on</button></>
              : <><span className="small faint">{from ? `Comes with the ${from.name} plan` : 'Not in a plan yet'}</span><button className="link" onClick={() => navigate('/billing')}>See plans <ArrowRight size={13} /></button></>}
        </div>
      </div>
    )
  }

  return (
    <>
      <PageHead title="Modules" subtitle="Each module takes over one register or file your school keeps by hand. Your plan decides which ones you have.">
        <Badge tone="accent">{modules.count} of {MODULES.length} modules</Badge>
      </PageHead>

      <div className="price-bar section">
        <div>
          <div className="eyebrow">Your plan</div>
          <div className="price-bar-value">{plan.name} <small className="num">{rupees(price)} a month</small></div>
        </div>
        <div className="price-bar-note"><b>{modules.count} modules</b> · up to <b>{capText(plan.students).toLowerCase()}</b> students · one fixed price</div>
        <Button onClick={() => navigate('/billing')}>See all plans<ArrowRight size={14} /></Button>
      </div>

      <div className="section-title" style={{ marginTop: 6 }}><h2>Your modules</h2><p>Ready to use. Open any of them from the menu on the left.</p></div>
      <div className="module-grid">
        <div className="card module hue-indigo core">
          <div className="module-top">
            <span className="module-icon"><School size={22} /></span>
            <div className="grow"><h3>School basics</h3><p>The foundation every school gets.</p></div>
          </div>
          <div className="module-replaces">No more: <b>student and staff files in cupboards</b></div>
          <ul>{CORE_INCLUDES.map(i => <li key={i}><Check size={14} strokeWidth={3} />{i}</li>)}</ul>
          <div className="module-foot"><Badge tone="good" dot>In every plan</Badge><button className="link" onClick={() => navigate('/students')}>Open <ArrowRight size={13} /></button></div>
        </div>
        {mine.map(card)}
      </div>

      {more.length > 0 && (
        <>
          <div className="section-title"><h2>More you can add</h2><p>These are not in your school’s setup right now.</p></div>
          <div className="module-grid">{more.map(card)}</div>
        </>
      )}

      <div className="section-title"><h2>Coming soon</h2><p>What the SchoolOS team is planning next. Tell us which one you need first.</p></div>
      <div className="card card-pad">
        <div className="roadmap">{ROADMAP.map(r => (
          <div key={r.name} className="roadmap-item">
            <div className="row-between"><span className="strong"><Rocket size={13} style={{ color: 'var(--accent)', marginRight: 6, verticalAlign: -2 }} />{r.name}</span><Badge>Planned</Badge></div>
            <div className="small faint">No more: {lowerFirst(r.replaces)}</div>
          </div>
        ))}</div>
      </div>
    </>
  )
}

/** Shown in place of a page whose module this school does not have. */
export function ModuleOff({ id }: { id: ModuleId }) {
  const modules = useModules()
  const toast = useToast()
  const navigate = useNavigate()
  const m = MODULES.find(x => x.id === id)!
  const inPlan = modules.inPlan(id)
  const from = planWith(modules.plans, id)
  return (
    <div className="card">
      <Empty icon={<m.icon size={22} />}
        title={inPlan ? `${m.name} is switched off for your school` : `${m.name} is not in your ${modules.plan.name} plan`}
        body={inPlan ? `${m.tagline} Ask the SchoolOS team to switch it on again. Nothing was deleted.` : `${m.tagline}${from ? ` It comes with the ${from.name} plan.` : ''}`}
        action={(
          <div className="row wrap" style={{ justifyContent: 'center', marginTop: 16 }}>
            {inPlan
              ? <Button variant="primary" onClick={() => toast(`Request sent. The SchoolOS team will switch on ${m.name}.`)}>Ask to switch it on</Button>
              : <Button variant="primary" onClick={() => navigate('/billing')}>See plans</Button>}
            <Button onClick={() => navigate('/modules')}>See all modules</Button>
          </div>
        )} />
    </div>
  )
}
