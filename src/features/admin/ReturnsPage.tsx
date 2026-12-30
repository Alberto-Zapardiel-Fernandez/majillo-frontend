import { useEffect, useMemo, useState } from 'react'
import { listCustomerReturns, receiveCustomerReturn } from '../../lib/api/fiscal'
import type { CustomerReturn } from '../../lib/api/fiscal'
import { showFeedback } from '../../components/feedback/FeedbackModal'

const labels = { REQUESTED: 'Solicitada', RECEIVED: 'Recibida', REJECTED: 'Rechazada' }

export function ReturnsPage() {
  const [returns, setReturns] = useState<CustomerReturn[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const [loading, setLoading] = useState(true)

  async function load() {
    try {
      setLoading(true)
      setReturns(await listCustomerReturns())
    } catch {
      showFeedback('error', 'No se han podido cargar las devoluciones.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const filtered = useMemo(() => returns.filter((item) => {
    const text = `${item.reference ?? ''} ${item.reason} ${item.order.id}`.toLowerCase()
    return text.includes(query.trim().toLowerCase()) && (status === 'ALL' || item.status === status)
  }), [returns, query, status])

  async function receive(item: CustomerReturn) {
    try {
      await receiveCustomerReturn(item.id)
      await load()
      showFeedback('success', 'Devolución recibida y stock actualizado según la selección.')
    } catch {
      showFeedback('error', 'No se ha podido recibir la devolución.')
    }
  }

  return (
    <section className="page-section fiscal-page">
      <span className="eyebrow">Operaciones</span>
      <h1>Devoluciones</h1>
      <p className="muted">Gestiona incidencias y decide qué unidades vuelven al stock al recibir cada devolución.</p>
      <div className="stats-grid fiscal-stats"><article className="stat-card"><span>Expedientes</span><strong>{returns.length}</strong></article><article className="stat-card"><span>Pendientes de recepción</span><strong>{returns.filter((item) => item.status === 'REQUESTED').length}</strong></article><article className="stat-card"><span>Unidades a revisar</span><strong>{returns.filter((item) => item.status === 'REQUESTED').reduce((sum, item) => sum + item.items.reduce((lineSum, line) => lineSum + line.quantity, 0), 0)}</strong></article></div>
      <section className="dashboard-panel fiscal-panel"><div className="fiscal-toolbar"><input aria-label="Buscar devoluciones" placeholder="Buscar referencia, pedido o motivo" value={query} onChange={(event) => setQuery(event.target.value)} /><select aria-label="Filtrar devoluciones por estado" value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">Todos los estados</option><option value="REQUESTED">Solicitadas</option><option value="RECEIVED">Recibidas</option><option value="REJECTED">Rechazadas</option></select></div>{loading ? <p className="muted">Cargando devoluciones...</p> : filtered.length ? <div className="fiscal-table-wrap"><table className="fiscal-table"><thead><tr><th>Referencia</th><th>Pedido</th><th>Motivo</th><th>Estado</th><th>Unidades</th><th /></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><strong>{item.reference || item.id.slice(0, 8)}</strong><small>{new Date(item.createdAt).toLocaleDateString('es-ES')}</small></td><td>#{item.order.id.slice(0, 8)}</td><td>{item.reason}</td><td><span className={`status-pill status-${item.status.toLowerCase()}`}>{labels[item.status]}</span></td><td>{item.items.reduce((sum, line) => sum + line.quantity, 0)}</td><td>{item.status === 'REQUESTED' && <button className="button secondary" type="button" onClick={() => void receive(item)}>Recibir</button>}</td></tr>)}</tbody></table></div> : <p className="empty-state">No hay devoluciones que coincidan con los filtros.</p>}</section>
    </section>
  )
}
