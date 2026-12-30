import { useEffect, useMemo, useState } from 'react'
import { createCustomerReturn, listCustomerReturns, receiveCustomerReturn } from '../../lib/api/fiscal'
import type { CustomerReturn } from '../../lib/api/fiscal'
import { showFeedback } from '../../components/feedback/FeedbackModal'
import { listOrderItems, listOrders } from '../../lib/api/operations'
import type { Order, OrderItem } from '../../lib/api/operations'

const labels = { REQUESTED: 'Solicitada', RECEIVED: 'Recibida', REJECTED: 'Rechazada' }

export function ReturnsPage() {
  const [returns, setReturns] = useState<CustomerReturn[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [orders, setOrders] = useState<Order[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [restock, setRestock] = useState<Record<string, boolean>>({})
  const [reason, setReason] = useState('')
  const [reference, setReference] = useState('')
  const [creating, setCreating] = useState(false)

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

  useEffect(() => {
    if (!selectedOrderId) {
      setOrderItems([])
      return
    }
    void listOrderItems(selectedOrderId)
      .then((items) => {
        setOrderItems(items)
        setQuantities({})
        setRestock(Object.fromEntries(items.map((item) => [item.id, true])))
      })
      .catch(() => showFeedback('error', 'No se han podido cargar las líneas del pedido.'))
  }, [selectedOrderId])

  useEffect(() => {
    void listOrders()
      .then((items) => setOrders(items.filter((order) => order.status === 'FULFILLED')))
      .catch(() => showFeedback('error', 'No se han podido cargar los pedidos servidos.'))
  }, [])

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

  async function createReturn() {
    const order = orders.find((item) => item.id === selectedOrderId)
    if (!order || !reason.trim()) return
    const items = orderItems
      .map((item) => ({
        orderItemId: item.id,
        quantity: quantities[item.id] ?? 0,
        restock: restock[item.id] ?? false,
      }))
      .filter((item) => item.quantity > 0)
    if (!items.length) return
    try {
      setCreating(true)
      await createCustomerReturn({
        orderId: order.id,
        warehouseId: order.warehouse.id,
        reason: reason.trim(),
        reference: reference.trim() || undefined,
        items,
      })
      setSelectedOrderId('')
      setReason('')
      setReference('')
      setQuantities({})
      await load()
      showFeedback('success', 'Devolución creada y pendiente de recepción.')
    } catch {
      showFeedback('error', 'No se ha podido crear la devolución.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <section className="page-section fiscal-page">
      <span className="eyebrow">Operaciones</span>
      <h1>Devoluciones</h1>
      <p className="muted">Gestiona incidencias y decide qué unidades vuelven al stock al recibir cada devolución.</p>
      <section className="dashboard-panel fiscal-panel create-document-panel">
        <div className="panel-heading"><div><span className="eyebrow">Nueva devolución</span><h2>Registrar solicitud</h2></div></div>
        <div className="form-grid">
          <label className="field form-field-wide"><span>Pedido servido</span><select value={selectedOrderId} onChange={(event) => setSelectedOrderId(event.target.value)}><option value="">Selecciona un pedido</option>{orders.map((order) => <option key={order.id} value={order.id}>#{order.id.slice(0, 8)} · {order.client?.name ?? 'Cliente sin registrar'} · {order.warehouse.name}</option>)}</select></label>
          <label className="field"><span>Motivo</span><input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Producto defectuoso, desistimiento..." /></label>
          <label className="field"><span>Referencia (opcional)</span><input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="RMA-2026-001" /></label>
          {orderItems.map((item) => <div className="inline-form form-field-wide" key={item.id}><span>{item.variant?.product?.name ?? 'Producto'} · {item.variant?.sku ?? 'Sin SKU'} · máximo {item.quantity}</span><input aria-label={`Cantidad devuelta de ${item.variant?.sku ?? item.id}`} type="number" min="0" max={item.quantity} value={quantities[item.id] ?? 0} onChange={(event) => setQuantities((current) => ({ ...current, [item.id]: Math.min(item.quantity, Math.max(0, Number(event.target.value))) }))} /><label><input type="checkbox" checked={restock[item.id] ?? false} onChange={(event) => setRestock((current) => ({ ...current, [item.id]: event.target.checked }))} /> Reponer stock</label></div>)}
          <button className="button form-field-wide" type="button" disabled={creating || !selectedOrderId || !reason.trim() || !orderItems.some((item) => (quantities[item.id] ?? 0) > 0)} onClick={() => void createReturn()}>{creating ? 'Creando...' : 'Crear devolución'}</button>
        </div>
      </section>
      <div className="stats-grid fiscal-stats"><article className="stat-card"><span>Expedientes</span><strong>{returns.length}</strong></article><article className="stat-card"><span>Pendientes de recepción</span><strong>{returns.filter((item) => item.status === 'REQUESTED').length}</strong></article><article className="stat-card"><span>Unidades a revisar</span><strong>{returns.filter((item) => item.status === 'REQUESTED').reduce((sum, item) => sum + item.items.reduce((lineSum, line) => lineSum + line.quantity, 0), 0)}</strong></article></div>
      <section className="dashboard-panel fiscal-panel"><div className="fiscal-toolbar"><input aria-label="Buscar devoluciones" placeholder="Buscar referencia, pedido o motivo" value={query} onChange={(event) => setQuery(event.target.value)} /><select aria-label="Filtrar devoluciones por estado" value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">Todos los estados</option><option value="REQUESTED">Solicitadas</option><option value="RECEIVED">Recibidas</option><option value="REJECTED">Rechazadas</option></select></div>{loading ? <p className="muted">Cargando devoluciones...</p> : filtered.length ? <div className="fiscal-table-wrap"><table className="fiscal-table"><thead><tr><th>Referencia</th><th>Pedido</th><th>Motivo</th><th>Estado</th><th>Unidades</th><th /></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><strong>{item.reference || item.id.slice(0, 8)}</strong><small>{new Date(item.createdAt).toLocaleDateString('es-ES')}</small></td><td>#{item.order.id.slice(0, 8)}</td><td>{item.reason}</td><td><span className={`status-pill status-${item.status.toLowerCase()}`}>{labels[item.status]}</span></td><td>{item.items.reduce((sum, line) => sum + line.quantity, 0)}</td><td>{item.status === 'REQUESTED' && <button className="button secondary" type="button" onClick={() => void receive(item)}>Recibir</button>}</td></tr>)}</tbody></table></div> : <p className="empty-state">No hay devoluciones que coincidan con los filtros.</p>}</section>
    </section>
  )
}
