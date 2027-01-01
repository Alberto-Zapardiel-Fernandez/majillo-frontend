import { useEffect, useMemo, useState } from 'react'
import { downloadInvoicePdf, issueInvoice, listInvoiceSeries, listInvoices, rectifyInvoice } from '../../lib/api/fiscal'
import type { Invoice, InvoiceSeries } from '../../lib/api/fiscal'
import { listOrders } from '../../lib/api/operations'
import type { Order } from '../../lib/api/operations'
import { getCompanySettings } from '../../lib/api/company'
import type { CompanySettings } from '../../lib/api/company'
import { showFeedback } from '../../components/feedback/FeedbackModal'
import { ApiError } from '../../lib/api/client'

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
  const [rectificationMode, setRectificationMode] = useState<'DIFFERENCE' | 'PARTIAL'>('DIFFERENCE')
  const [rectificationQuantities, setRectificationQuantities] = useState<Record<string, number>>({})
  const [submitting, setSubmitting] = useState(false)
  const [series, setSeries] = useState<InvoiceSeries[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [issueSeriesId, setIssueSeriesId] = useState('')
  const [issueOrderId, setIssueOrderId] = useState('')
  const [company, setCompany] = useState<CompanySettings | null>(null)

  async function load() {
    try {
      setLoading(true)
      const [loadedInvoices, loadedSeries, loadedOrders, loadedCompany] = await Promise.all([
        listInvoices(),
        listInvoiceSeries(),
        listOrders(),
        getCompanySettings(),
      ])
      setInvoices(loadedInvoices)
      setSeries(loadedSeries.filter((item) => item.active))
      setOrders(loadedOrders.filter((order) => order.status === 'FULFILLED'))
      setCompany(loadedCompany)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        showFeedback('error', 'La sesión ha caducado o no es válida. Vuelve a iniciar sesión.')
      } else if (error instanceof ApiError) {
        showFeedback('error', `No se han podido cargar las facturas emitidas (${error.status}). ${error.message}`)
      } else {
        showFeedback('error', 'No se han podido cargar las facturas emitidas. Revisa el backend y vuelve a intentarlo.')
      }
    } finally {
      setLoading(false)
    }
  }

  async function submitInvoice() {
    if (!issueSeriesId || !issueOrderId) return
    try {
      setSubmitting(true)
      const invoice = await issueInvoice(issueSeriesId, issueOrderId)
      setSelected(invoice)
      setIssueOrderId('')
      await load()
      showFeedback('success', 'Factura emitida correctamente.')
    } catch {
      showFeedback('error', 'No se ha podido emitir la factura. Comprueba el pedido y la serie.')
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const filtered = useMemo(() => invoices.filter((invoice) => {
    const text = `${invoice.number} ${invoice.recipientName ?? ''} ${invoice.recipientCompanyName ?? ''}`.toLowerCase()
    return text.includes(query.trim().toLowerCase()) && (status === 'ALL' || invoice.status === status)
  }), [invoices, query, status])
  const documentLabel = filtered.length === 1 ? 'documento' : 'documentos'
  const rectifiedQuantities = useMemo(() => {
    const totals: Record<string, number> = {}
    if (!selected) return totals
    invoices
      .filter((invoice) => invoice.rectifiedInvoiceId === selected.id)
      .forEach((invoice) => invoice.items.forEach((item) => {
        totals[item.sku ? `${item.sku}:${item.description}` : item.description] =
          (totals[item.sku ? `${item.sku}:${item.description}` : item.description] ?? 0) + item.quantity
      }))
    return totals
  }, [invoices, selected])
  const pendingPartialLines = useMemo(() => {
    if (!selected) return 0
    return selected.items.reduce((total, item) => {
      const key = item.sku ? `${item.sku}:${item.description}` : item.description
      return total + Math.max(0, item.quantity - (rectifiedQuantities[key] ?? 0))
    }, 0)
  }, [rectifiedQuantities, selected])
  const selectedPartialQuantity = useMemo(() => (
    Object.values(rectificationQuantities).reduce((total, quantity) => total + Math.max(0, quantity), 0)
  ), [rectificationQuantities])
  const taxBreakdown = useMemo(() => {
    if (!selected) return []
    const breakdown = new Map<number, { base: number; tax: number }>()
    selected.items.forEach((item) => {
      const current = breakdown.get(item.taxRate) ?? { base: 0, tax: 0 }
      current.base += item.taxableBase
      current.tax += item.taxAmount
      breakdown.set(item.taxRate, current)
    })
    return [...breakdown.entries()].sort(([rateA], [rateB]) => rateA - rateB)
  }, [selected])

  async function submitRectification() {
    if (!selected || !seriesId.trim() || !reason.trim()) return
    if (rectificationMode === 'PARTIAL' && selected.items.every((item) => {
      const key = item.sku ? `${item.sku}:${item.description}` : item.description
      return (rectifiedQuantities[key] ?? 0) >= item.quantity
    })) {
      showFeedback('error', 'Esta factura ya está rectificada por completo. No quedan cantidades pendientes.')
      return
    }
    if (rectificationMode === 'PARTIAL' && selectedPartialQuantity === 0) {
      showFeedback('error', 'Selecciona al menos una cantidad pendiente para crear la rectificativa parcial.')
      return
    }
    try {
      setSubmitting(true)
      await rectifyInvoice(selected.id, seriesId.trim(), {
        reason: reason.trim(),
        mode: rectificationMode,
        lines: rectificationMode === 'PARTIAL'
          ? selected.items
              .map((item) => ({ invoiceItemId: item.id, quantity: rectificationQuantities[item.id] ?? 0 }))
              .filter((line) => line.quantity > 0)
          : undefined,
      })
      setReason('')
      setSeriesId('')
      await load()
      showFeedback('success', 'Factura rectificativa creada correctamente.')
    } catch (error) {
      if (error instanceof ApiError) {
        showFeedback(
          'error',
          error.status === 401
            ? 'La sesión no ha sido autorizada para crear la rectificativa. Vuelve a iniciar sesión y repite la operación.'
            : `No se ha podido crear la factura rectificativa (HTTP ${error.status}). ${error.message}`,
        )
      } else {
        showFeedback('error', 'No se ha podido crear la factura rectificativa. Revisa el backend.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-section fiscal-page">
      <span className="eyebrow">Fiscalidad</span>
      <h1>Facturas emitidas</h1>
      <p className="muted">Consulta facturas inmutables y genera rectificativas sin alterar el histórico.</p>
      <section className="dashboard-panel fiscal-panel invoice-issue-panel">
        <div className="panel-heading"><div><span className="eyebrow">Nueva factura</span><h2>Emitir factura de pedido servido</h2></div></div>
        <div className="form-grid">
          <label className="field"><span>Pedido servido</span><select value={issueOrderId} onChange={(event) => setIssueOrderId(event.target.value)}><option value="">Selecciona un pedido</option>{orders.map((order) => <option key={order.id} value={order.id}>#{order.id.slice(0, 8)} · {order.client?.name ?? 'Cliente sin registrar'}</option>)}</select></label>
          <label className="field"><span>Serie fiscal</span><select value={issueSeriesId} onChange={(event) => setIssueSeriesId(event.target.value)}><option value="">Selecciona una serie</option>{series.map((item) => <option key={item.id} value={item.id}>{item.code} · siguiente {item.nextNumber}</option>)}</select></label>
          <button className="button form-field-wide" type="button" disabled={submitting || !issueOrderId || !issueSeriesId} onClick={() => void submitInvoice()}>{submitting ? 'Emitiendo...' : 'Emitir factura'}</button>
        </div>
      </section>
      <div className="stats-grid fiscal-stats">
        <article className="stat-card"><span>Total documentos</span><strong>{invoices.length}</strong></article>
        <article className="stat-card"><span>Emitidas</span><strong>{invoices.filter((invoice) => invoice.status === 'ISSUED').length}</strong></article>
        <article className="stat-card"><span>Importe emitido</span><strong>{invoices.filter((invoice) => invoice.status === 'ISSUED').reduce((sum, invoice) => sum + invoice.total, 0).toFixed(2)} €</strong></article>
      </div>
      <section className="dashboard-panel fiscal-panel">
        <div className="panel-heading"><div><span className="eyebrow">Registro fiscal</span><h2>{filtered.length} {documentLabel}</h2></div></div>
        <div className="fiscal-toolbar">
          <label className="fiscal-search"><span>Buscar facturas emitidas</span>
          <input aria-label="Buscar facturas" placeholder="Buscar número o cliente" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <select aria-label="Filtrar facturas por estado" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="ALL">Todos los estados</option>
            {Object.entries(invoiceStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        {loading ? <p className="muted">Cargando facturas...</p> : filtered.length ? (
          <div className="fiscal-table-wrap"><table className="fiscal-table"><thead><tr><th>Factura</th><th>Cliente</th><th>Fecha</th><th>Estado</th><th className="numeric">Total</th></tr></thead><tbody>
            {filtered.map((invoice) => <tr key={invoice.id} className={selected?.id === invoice.id ? 'is-selected' : ''} onClick={() => setSelected(invoice)}>
              <td><strong>{invoice.seriesCode ? `${invoice.seriesCode}-${invoice.number}` : `#${invoice.number}`}</strong><small>{invoice.documentType === 'RECTIFYING_INVOICE' ? 'Rectificativa' : 'Factura de venta'}</small></td>
              <td>{invoice.recipientCompanyName || invoice.recipientName || 'Sin destinatario'}</td>
              <td>{invoice.issuedAt ? new Date(invoice.issuedAt).toLocaleDateString('es-ES') : '—'}</td>
              <td><span className={`status-pill status-${invoice.status.toLowerCase()}`}>{invoiceStatus[invoice.status]}</span></td>
              <td className="numeric"><strong>{invoice.total.toFixed(2)} €</strong></td>
            </tr>)}
          </tbody></table></div>
        ) : <p className="empty-state">No hay facturas que coincidan con los filtros.</p>}
      </section>
      {selected && <aside className="dashboard-panel fiscal-detail">
        <div className="panel-heading"><div><span className="eyebrow">Detalle</span><h2>Factura {selected.seriesCode ? `${selected.seriesCode}-${selected.number}` : `#${selected.number}`}</h2></div><span className="invoice-detail-actions"><button className="button secondary print-button" type="button" disabled={selected.status !== 'ISSUED'} onClick={() => void downloadInvoicePdf(selected.id, `${selected.seriesCode || 'factura'}-${selected.number}.pdf`)}>Descargar PDF fiscal</button><button className="icon-button" type="button" aria-label="Cerrar detalle" onClick={() => setSelected(null)}>×</button></span></div>
        <div className="invoice-document-header">
          {company?.logoPath && <img className="invoice-logo" src={company.logoPath} alt={`Logo de ${company.tradeName}`} />}
          <div className="invoice-parties">
            <div><span className="eyebrow">Emisor</span><strong>{selected.issuerLegalName || company?.legalName || 'Sin razón social'}</strong><span>{company?.tradeName}</span><span>NIF/CIF: {selected.issuerTaxIdentifier || company?.taxIdentifier || '—'}</span><span>{selected.issuerAddress || company?.address || 'Dirección fiscal pendiente'}</span><span>{company?.email || ''}{company?.phone ? ` · ${company.phone}` : ''}</span></div>
            <div><span className="eyebrow">Destinatario</span><strong>{selected.recipientCompanyName || selected.recipientName || 'Sin destinatario'}</strong><span>{selected.recipientName && selected.recipientCompanyName ? selected.recipientName : ''}</span><span>NIF/CIF: {selected.recipientTaxIdentifier || '—'}</span><span>{selected.recipientAddress || 'Dirección no informada'}</span></div>
          </div>
        </div>
        <div className="invoice-header-grid"><span>Número<strong>{selected.seriesCode ? `${selected.seriesCode}-${selected.number}` : `#${selected.number}`}</strong></span><span>Estado<strong>{invoiceStatus[selected.status]}</strong></span><span>Fecha de emisión<strong>{selected.issuedAt ? new Date(selected.issuedAt).toLocaleDateString('es-ES') : '—'}</strong></span><span>Fecha de operación<strong>{selected.operationDate ? new Date(selected.operationDate).toLocaleDateString('es-ES') : '—'}</strong></span><span>Moneda<strong>{selected.currencyCode}</strong></span><span>Territorio<strong>{selected.fiscalTerritory}</strong></span><span>Tipo de documento<strong>{selected.documentType === 'RECTIFYING_INVOICE' ? 'Rectificativa' : 'Factura de venta'}</strong></span></div>
        <div className="detail-grid"><span>Base imponible<strong>{selected.subtotal.toFixed(2)} {selected.currencyCode}</strong></span><span>Descuentos<strong>{selected.discountTotal.toFixed(2)} {selected.currencyCode}</strong></span><span>Impuestos<strong>{selected.taxTotal.toFixed(2)} {selected.currencyCode}</strong></span><span>Total<strong>{selected.total.toFixed(2)} {selected.currencyCode}</strong></span></div>
        <div className="tax-breakdown"><h3>Desglose fiscal</h3><div className="fiscal-table-wrap"><table className="fiscal-table"><thead><tr><th>Tipo</th><th className="numeric">Base imponible</th><th className="numeric">Cuota IVA</th></tr></thead><tbody>{taxBreakdown.map(([rate, values]) => <tr key={rate}><td>IVA {rate.toFixed(2)} %</td><td className="numeric">{values.base.toFixed(2)} {selected.currencyCode}</td><td className="numeric">{values.tax.toFixed(2)} {selected.currencyCode}</td></tr>)}</tbody></table></div></div>
        <div className="invoice-lines"><h3>Líneas de la factura</h3><div className="fiscal-table-wrap"><table className="fiscal-table"><thead><tr><th>Concepto</th><th>Cantidad</th><th>Precio unitario</th><th>IVA</th><th className="numeric">Importe</th></tr></thead><tbody>{selected.items.map((item) => <tr key={item.id}><td><strong>{item.description}</strong>{item.sku && <small>{item.sku}</small>}</td><td>{item.quantity}</td><td>{item.unitPrice.toFixed(2)} €</td><td>{item.taxRate.toFixed(2)} %</td><td className="numeric"><strong>{item.total.toFixed(2)} €</strong></td></tr>)}</tbody></table></div></div>
        {selected.status === 'ISSUED' && <div className="fiscal-action-box"><h3>Crear rectificativa</h3><p className="field-help">La factura original no se modifica. Indica la serie fiscal y el motivo.</p><div className="form-grid"><label className="field"><span>Serie de rectificativa</span><select value={seriesId} onChange={(event) => setSeriesId(event.target.value)}><option value="">Selecciona una serie</option>{series.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.code}</option>)}</select></label><label className="field"><span>Tipo</span><select value={rectificationMode} onChange={(event) => setRectificationMode(event.target.value as 'DIFFERENCE' | 'PARTIAL')}><option value="DIFFERENCE">Diferencia total</option><option value="PARTIAL">Parcial por líneas</option></select></label><label className="field form-field-wide"><span>Motivo</span><input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Motivo obligatorio" /></label>{rectificationMode === 'PARTIAL' && <div className="line-editor form-field-wide"><p className="field-help">{pendingPartialLines === 0 ? 'No quedan cantidades pendientes en esta factura.' : 'Selecciona las cantidades que quieres rectificar.'}</p>{selected.items.map((item) => { const key = item.sku ? `${item.sku}:${item.description}` : item.description; const pending = Math.max(0, item.quantity - (rectifiedQuantities[key] ?? 0)); return <label className="inline-form" key={item.id}><span>{item.description} · pendiente {pending}</span><input type="number" min="0" max={pending} value={Math.min(rectificationQuantities[item.id] ?? 0, pending)} disabled={pending === 0} onChange={(event) => setRectificationQuantities((current) => ({ ...current, [item.id]: Number(event.target.value) }))} /></label> })}</div>}<button className="button form-field-wide" type="button" disabled={submitting || !seriesId.trim() || !reason.trim() || (rectificationMode === 'PARTIAL' && (pendingPartialLines === 0 || selectedPartialQuantity === 0))} onClick={() => void submitRectification()}>{submitting ? 'Creando...' : 'Crear rectificativa'}</button></div></div>}
      </aside>}
    </section>
  )
}
