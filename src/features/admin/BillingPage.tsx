import { useEffect, useMemo, useState } from 'react'
import { listInvoices, rectifyInvoice } from '../../lib/api/fiscal'
import type { Invoice } from '../../lib/api/fiscal'
import { showFeedback } from '../../components/feedback/FeedbackModal'

const invoiceStatus: Record<string, string> = {
  DRAFT: 'Borrador',
  ISSUED: 'Emitida',
  CANCELLED: 'Cancelada',
}

export function BillingPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [selected, setSelected] = useState<Invoice | null>(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [seriesId, setSeriesId] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function load() {
    try {
      setLoading(true)
      setInvoices(await listInvoices())
    } catch {
      showFeedback('error', 'No se han podido cargar las facturas emitidas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const filtered = useMemo(() => invoices.filter((invoice) => {
    const text = `${invoice.number} ${invoice.recipientName ?? ''} ${invoice.recipientCompanyName ?? ''}`.toLowerCase()
    return text.includes(query.trim().toLowerCase()) && (status === 'ALL' || invoice.status === status)
  }), [invoices, query, status])

  async function submitRectification() {
    if (!selected || !seriesId.trim() || !reason.trim()) return
    try {
      setSubmitting(true)
      await rectifyInvoice(selected.id, seriesId.trim(), {
        reason: reason.trim(),
        mode: 'DIFFERENCE',
      })
      setReason('')
      setSeriesId('')
      await load()
      showFeedback('success', 'Factura rectificativa creada correctamente.')
    } catch {
      showFeedback('error', 'No se ha podido crear la factura rectificativa.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-section fiscal-page">
      <span className="eyebrow">Fiscalidad</span>
      <h1>Facturas emitidas</h1>
      <p className="muted">Consulta facturas inmutables y genera rectificativas sin alterar el histórico.</p>
      <div className="stats-grid fiscal-stats">
        <article className="stat-card"><span>Total documentos</span><strong>{invoices.length}</strong></article>
        <article className="stat-card"><span>Emitidas</span><strong>{invoices.filter((invoice) => invoice.status === 'ISSUED').length}</strong></article>
        <article className="stat-card"><span>Importe emitido</span><strong>{invoices.filter((invoice) => invoice.status === 'ISSUED').reduce((sum, invoice) => sum + invoice.total, 0).toFixed(2)} €</strong></article>
      </div>
      <section className="dashboard-panel fiscal-panel">
        <div className="panel-heading"><div><span className="eyebrow">Registro fiscal</span><h2>{filtered.length} documentos</h2></div></div>
        <div className="fiscal-toolbar">
          <input aria-label="Buscar facturas" placeholder="Buscar número o cliente" value={query} onChange={(event) => setQuery(event.target.value)} />
          <select aria-label="Filtrar facturas por estado" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="ALL">Todos los estados</option>
            {Object.entries(invoiceStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        {loading ? <p className="muted">Cargando facturas...</p> : filtered.length ? (
          <div className="fiscal-table-wrap"><table className="fiscal-table"><thead><tr><th>Factura</th><th>Cliente</th><th>Fecha</th><th>Estado</th><th className="numeric">Total</th></tr></thead><tbody>
            {filtered.map((invoice) => <tr key={invoice.id} className={selected?.id === invoice.id ? 'is-selected' : ''} onClick={() => setSelected(invoice)}>
              <td><strong>#{invoice.number}</strong><small>{invoice.documentType === 'RECTIFYING_INVOICE' ? 'Rectificativa' : 'Factura de venta'}</small></td>
              <td>{invoice.recipientCompanyName || invoice.recipientName || 'Sin destinatario'}</td>
              <td>{invoice.issuedAt ? new Date(invoice.issuedAt).toLocaleDateString('es-ES') : '—'}</td>
              <td><span className={`status-pill status-${invoice.status.toLowerCase()}`}>{invoiceStatus[invoice.status]}</span></td>
              <td className="numeric"><strong>{invoice.total.toFixed(2)} €</strong></td>
            </tr>)}
          </tbody></table></div>
        ) : <p className="empty-state">No hay facturas que coincidan con los filtros.</p>}
      </section>
      {selected && <aside className="dashboard-panel fiscal-detail">
        <div className="panel-heading"><div><span className="eyebrow">Detalle</span><h2>Factura #{selected.number}</h2></div><button className="icon-button" type="button" aria-label="Cerrar detalle" onClick={() => setSelected(null)}>×</button></div>
        <div className="detail-grid"><span>Base imponible<strong>{(selected.total - selected.taxTotal).toFixed(2)} €</strong></span><span>Impuestos<strong>{selected.taxTotal.toFixed(2)} €</strong></span><span>Total<strong>{selected.total.toFixed(2)} €</strong></span><span>Territorio<strong>{selected.fiscalTerritory}</strong></span></div>
        {selected.status === 'ISSUED' && <div className="fiscal-action-box"><h3>Crear rectificativa</h3><p className="field-help">La factura original no se modifica. Indica la serie fiscal y el motivo.</p><div className="form-grid"><label className="field"><span>Serie de rectificativa</span><input value={seriesId} onChange={(event) => setSeriesId(event.target.value)} placeholder="UUID de la serie" /></label><label className="field"><span>Motivo</span><input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Motivo obligatorio" /></label><button className="button" type="button" disabled={submitting || !seriesId.trim() || !reason.trim()} onClick={() => void submitRectification()}>{submitting ? 'Creando...' : 'Crear rectificativa'}</button></div></div>}
      </aside>}
    </section>
  )
}
