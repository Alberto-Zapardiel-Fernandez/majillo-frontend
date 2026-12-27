export function DashboardPage() {
  return (
    <section className="page-section">
      <span className="eyebrow">Panel de administración</span>
      <h1>Buenos días, Majillo.</h1>
      <p className="muted">
        Este será tu centro de operaciones. Desde aquí podrás controlar catálogo,
        stock, compras y pedidos desde el móvil o el ordenador.
      </p>
      <div className="stats-grid">
        <article className="stat-card">
          <span className="muted">Productos</span>
          <strong>--</strong>
          <span className="muted">Conectaremos el catálogo en el siguiente bloque.</span>
        </article>
        <article className="stat-card">
          <span className="muted">Stock bajo</span>
          <strong>--</strong>
          <span className="muted">Aquí aparecerán las alertas importantes.</span>
        </article>
        <article className="stat-card">
          <span className="muted">Pedidos activos</span>
          <strong>--</strong>
          <span className="muted">Verás el estado de cada pedido.</span>
        </article>
      </div>
    </section>
  )
}
