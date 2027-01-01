import { useEffect, useState } from 'react'
import { closeFiscalPeriod, getCostSummary, listAuditEvents, listFiscalClosures } from '../../lib/api/accounting'
import type { AuditEvent, CostSummary, FiscalClosure } from '../../lib/api/accounting'
import { showFeedback } from '../../components/feedback/FeedbackModal'

function quarterStart(date: Date) {
  return `${date.getFullYear()}-${String(Math.floor(date.getMonth() / 3) * 3 + 1).padStart(2, '0')}-01`
}

function periodEnd(date: Date) {
  const end = new Date(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3 + 3, 0)
  return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`
}

function amount(value: number) {
  return `${value.toFixed(2)} €`
}

export function AccountingPage() {
  const today = new Date()
  const [from, setFrom] = useState(quarterStart(today))
  const [to, setTo] = useState(periodEnd(today))
  const [costs, setCosts] = useState<CostSummary | null>(null)
  const [closures, setClosures] = useState<FiscalClosure[]>([])
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [error, setError] = useState<string | null>(null)

  async function load() {
    try {
      const [nextCosts, nextClosures, nextEvents] = await Promise.all([
        getCostSummary(from, to),
        listFiscalClosures(),
        listAuditEvents(),
      ])
      setCosts(nextCosts)
      setClosures(nextClosures)
      setEvents(nextEvents)
    } catch {
      setError('No se ha podido cargar el control contable.')
    }
  }

  useEffect(() => { void load() }, [])

  async function closePeriod() {
    if (!from || !to || from > to) {
      setError('Selecciona un periodo válido.')
      return
    }
    try {
      await closeFiscalPeriod(from, to)
      await load()
      showFeedback('success', 'Periodo fiscal cerrado y congelado correctamente.')
    } catch {
      showFeedback('error', 'No se ha podido cerrar el periodo. Puede que ya esté cerrado.')
    }
  }

  return (
    <section className="page-section fiscal-page">
      <span className="eyebrow">Contabilidad</span>
      <h1>Costes, cierres y auditoría</h1>
      <p className="muted">Consulta el coste de mercancía vendida y congela periodos fiscales con trazabilidad.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="dashboard-panel fiscal-panel">
        <div className="panel-heading"><div><span className="eyebrow">Periodo</span><h2>Coste de mercancía vendida</h2></div></div>
        <div className="fiscal-toolbar">
          <label className="fiscal-search"><span>Desde</span><input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label className="fiscal-search"><span>Hasta</span><input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
          <button className="button secondary" type="button" onClick={() => void load()}>Actualizar</button>
          <button className="button" type="button" onClick={() => void closePeriod()}>Cerrar periodo</button>
        </div>
        {costs && <div className="stats-grid fiscal-stats"><article className="stat-card"><span>Unidades despachadas</span><strong>{costs.unitsDispatched}</strong></article><article className="stat-card"><span>Coste de mercancía</span><strong>{amount(costs.costOfGoodsSold)}</strong></article><article className="stat-card"><span>Movimientos sin coste</span><strong>{costs.movementsWithoutCost}</strong></article></div>}
        {costs && <p className="fiscal-info-box"><strong>Nota:</strong> {costs.warning}</p>}
      </section>
      <section className="dashboard-panel fiscal-panel">
        <div className="panel-heading"><div><span className="eyebrow">Histórico</span><h2>Cierres fiscales</h2></div></div>
        {closures.length ? <div className="fiscal-table-wrap"><table className="fiscal-table"><thead><tr><th>Periodo</th><th>IVA estimado</th><th>Coste mercancía</th><th>Resultado</th><th>Cerrado por</th></tr></thead><tbody>{closures.map((closure) => <tr key={closure.id}><td>{closure.periodFrom} → {closure.periodTo}</td><td>{amount(closure.vatPayableEstimate)}</td><td>{amount(closure.costOfGoodsSold)}</td><td>{amount(closure.resultAfterExpenses)}</td><td>{closure.closedBy}</td></tr>)}</tbody></table></div> : <p className="empty-state">Todavía no hay periodos cerrados.</p>}
      </section>
      <section className="dashboard-panel fiscal-panel">
        <div className="panel-heading"><div><span className="eyebrow">Trazabilidad</span><h2>Últimos eventos</h2></div></div>
        {events.length ? <div className="activity-list">{events.slice(0, 20).map((event) => <div className="activity-row" key={event.id}><div><strong>{event.action} · {event.entityType}</strong><span>{event.details || 'Sin detalle'} · {event.actor}</span></div><span>{new Date(event.createdAt).toLocaleString('es-ES')}</span></div>)}</div> : <p className="empty-state">Todavía no hay eventos auditables.</p>}
      </section>
    </section>
  )
}
