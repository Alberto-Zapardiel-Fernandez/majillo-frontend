import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadDashboardData } from '../../lib/api/dashboard'
import type { DashboardData } from '../../lib/api/dashboard'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' }).format(new Date(value))
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    loadDashboardData()
      .then((nextData) => {
        if (active) setData(nextData)
      })
      .catch(() => {
        if (active) setError('No hemos podido cargar el resumen. Comprueba que el backend está disponible.')
      })

    return () => {
      active = false
    }
  }, [])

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
                  <span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span>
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
        </section>
      </div>
    </section>
  )
}
