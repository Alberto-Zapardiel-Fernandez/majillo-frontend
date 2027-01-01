import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadDashboardData } from '../../lib/api/dashboard'
import type { DashboardData } from '../../lib/api/dashboard'
import { deleteOrder } from '../../lib/api/operations'
import { showFeedback } from '../../components/feedback/FeedbackModal'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' }).format(new Date(value))
}

function formatAmount(value: number | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? `${value.toFixed(2)} €` : '—'
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [period, setPeriod] = useState<{ from?: string; to?: string }>({})
  const [pendingDraftOrderId, setPendingDraftOrderId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    loadDashboardData(period.from, period.to)
      .then((nextData) => {
        if (active) setData(nextData)
      })
      .catch(() => {
        if (active) setError('No hemos podido cargar el resumen. Comprueba que el backend está disponible.')
      })

    return () => {
      active = false
    }
  }, [period])

  function applyPeriod() {
    if ((from && !to) || (!from && to) || (from && to && from > to)) {
      setError('Selecciona un intervalo de fechas válido.')
      return
    }
    setError(null)
    setPeriod(from && to ? { from, to } : {})
  }

  async function removeDraftOrder() {
    if (!pendingDraftOrderId) return
    try {
      await deleteOrder(pendingDraftOrderId)
      setData(await loadDashboardData(period.from, period.to))
      showFeedback('success', 'Pedido DRAFT eliminado.')
    } catch {
      showFeedback('error', 'No se ha podido eliminar el pedido DRAFT.')
    } finally {
      setPendingDraftOrderId(null)
    }
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Panel de administración</span>
      <h1>Buenos días, Majillo.</h1>
      <p className="muted">
        Tu centro de operaciones para controlar catálogo, stock, compras y pedidos
        desde el móvil o el ordenador.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="stats-grid">
        <article className="stat-card">
          <span className="muted">Productos</span>
          <strong>{data ? data.products.filter((product) => product.active).length : '—'}</strong>
          <span className="muted">Productos activos en catálogo.</span>
        </article>
        <article className="stat-card">
          <span className="muted">Almacenes</span>
          <strong>{data ? data.warehouses.length : '—'}</strong>
          <span className="muted">Ubicaciones disponibles para operar.</span>
        </article>
        <article className="stat-card">
          <span className="muted">Pedidos activos</span>
          <strong>{data ? data.orders.filter((order) => ['DRAFT', 'CONFIRMED'].includes(order.status)).length : '—'}</strong>
          <span className="muted">Pedidos pendientes de completar.</span>
        </article>
      </div>
      <section className="dashboard-panel fiscal-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">Fiscal y gestión</span>
            <h2>Resumen del trimestre actual</h2>
          </div>
          {data && <span className="muted">{data.fiscalSummary.from} → {data.fiscalSummary.to}</span>}
        </div>
        <div className="fiscal-toolbar">
          <label className="fiscal-search"><span>Desde</span><input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label className="fiscal-search"><span>Hasta</span><input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
          <button className="button secondary" type="button" onClick={applyPeriod}>Aplicar periodo</button>
        </div>
        <div className="stats-grid">
          <article className="stat-card">
            <span className="muted">IVA repercutido</span>
            <strong>{data ? formatAmount(data.fiscalSummary.salesTax) : '—'}</strong>
            <span className="muted">IVA de facturas emitidas.</span>
          </article>
          <article className="stat-card">
            <span className="muted">IVA soportado</span>
            <strong>{data ? formatAmount(data.fiscalSummary.purchasesTax) : '—'}</strong>
            <span className="muted">IVA de facturas de proveedores registradas.</span>
          </article>
          <article className="stat-card">
            <span className="muted">Saldo IVA estimado</span>
            <strong>{data ? formatAmount(data.fiscalSummary.vatPayableEstimate) : '—'}</strong>
            <span className="muted">Positivo: a ingresar; negativo: a compensar.</span>
          </article>
          <article className="stat-card">
            <span className="muted">Resultado bruto estimado</span>
            <strong>{data ? formatAmount(data.fiscalSummary.grossResultEstimate) : '—'}</strong>
            <span className="muted">Ventas sin IVA menos compras registradas.</span>
          </article>
          <article className="stat-card">
            <span className="muted">Gastos operativos</span>
            <strong>{data ? formatAmount(data.fiscalSummary.operatingExpensesTotal) : '—'}</strong>
            <span className="muted">Gastos registrados en el periodo.</span>
          </article>
          <article className="stat-card">
            <span className="muted">Resultado tras gastos</span>
            <strong>{data ? formatAmount(data.fiscalSummary.resultAfterOperatingExpensesEstimate) : '—'}</strong>
            <span className="muted">Estimación antes de otros ajustes contables.</span>
          </article>
        </div>
        {data && <p className="fiscal-info-box"><strong>Importante:</strong> {data.fiscalSummary.warning}</p>}
      </section>
      <div className="dashboard-grid">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Actividad</span>
              <h2>Pedidos recientes</h2>
            </div>
            <Link className="text-link" to="/admin/orders">Ver todos</Link>
          </div>
          {data?.orders.length ? (
            <div className="activity-list">
              {data.orders.slice(0, 5).map((order) => (
                <div className="activity-row" key={order.id}>
                  <div>
                    <strong>Pedido #{order.id.slice(0, 8)}</strong>
                    <span>{formatDate(order.createdAt)}</span>
                  </div>
                  <div className="activity-order-actions">
                    <span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span>
                    {order.status === 'DRAFT' && <button className="button danger-button" type="button" onClick={() => setPendingDraftOrderId(order.id)}>Eliminar</button>}
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="muted">Todavía no hay pedidos registrados.</p>}
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Operativa</span>
              <h2>Accesos rápidos</h2>
            </div>
          </div>
          <div className="quick-actions">
            <Link className="quick-action" to="/admin/catalog">
              <strong>Gestionar catálogo</strong>
              <span>Productos, variantes y referencias.</span>
            </Link>
            <Link className="quick-action" to="/admin/stock">
              <strong>Revisar stock</strong>
              <span>Existencias y movimientos por almacén.</span>
            </Link>
            <Link className="quick-action" to="/admin/purchases">
              <strong>Ver compras</strong>
              <span>{data ? `${data.purchases.length} compras registradas.` : 'Cargando compras...'}</span>
            </Link>
          </div>
          {pendingDraftOrderId && <div className="feedback-backdrop" role="presentation"><section className="feedback-modal feedback-info" role="dialog" aria-modal="true" aria-labelledby="dashboard-remove-order-title"><span className="eyebrow">Confirmar acción</span><h2 id="dashboard-remove-order-title">¿Eliminar este pedido?</h2><p className="muted">Solo se pueden eliminar pedidos DRAFT. Se eliminarán también sus líneas.</p><div className="quick-actions"><button className="button secondary" type="button" onClick={() => setPendingDraftOrderId(null)}>Cancelar</button><button className="button danger-button" type="button" onClick={() => void removeDraftOrder()}>Eliminar pedido</button></div></section></div>}
        </section>
      </div>
    </section>
  )
}
