import { useEffect, useMemo, useState } from 'react'
import {
  createSupplierInvoice,
  rectifySupplierInvoice,
  listSupplierAttachments,
  getSupplierAttachmentDownloadUrl,
  listSupplierInvoices,
  listSupplierPayments,
  reconcileSupplierPayment,
  registerSupplierPayment,
  uploadSupplierAttachment,
} from '../../lib/api/fiscal'
import type { SupplierAttachment, SupplierInvoice, SupplierPayment } from '../../lib/api/fiscal'
import { listAllSuppliers, listPurchases } from '../../lib/api/operations'
import type { Purchase, Supplier } from '../../lib/api/operations'
import { showFeedback } from '../../components/feedback/FeedbackModal'

const paymentLabels: Record<string, string> = { UNPAID: 'Pendiente', PARTIALLY_PAID: 'Pago parcial', PAID: 'Pagada' }

export function SupplierInvoicesPage() {
  const [invoices, setInvoices] = useState<SupplierInvoice[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [selected, setSelected] = useState<SupplierInvoice | null>(null)
  const [payments, setPayments] = useState<SupplierPayment[]>([])
  const [attachments, setAttachments] = useState<SupplierAttachment[]>([])
  const [query, setQuery] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [supplierId, setSupplierId] = useState('')
  const [purchaseId, setPurchaseId] = useState('')
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10))
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unitCost, setUnitCost] = useState('')
  const [taxRate, setTaxRate] = useState('21')
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10))
  const [bankTransactionId, setBankTransactionId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [documentType, setDocumentType] = useState('INVOICE')
  const [creditNumber, setCreditNumber] = useState('')
  const [creditReason, setCreditReason] = useState('')
  const [creditQuantities, setCreditQuantities] = useState<Record<string, number>>({})

  async function load() {
    try {
      const [nextInvoices, nextSuppliers, nextPurchases] = await Promise.all([listSupplierInvoices(), listAllSuppliers(), listPurchases()])
      setInvoices(nextInvoices)
      setSuppliers(nextSuppliers)
      setPurchases(nextPurchases)
      setSupplierId((current) => current || nextSuppliers[0]?.id || '')
    } catch {
      showFeedback('error', 'No se han podido cargar las facturas de proveedores.')
    }
  }

  useEffect(() => { void load() }, [])

  async function selectInvoice(invoice: SupplierInvoice) {
    setSelected(invoice)
    try {
      const [nextPayments, nextAttachments] = await Promise.all([listSupplierPayments(invoice.id), listSupplierAttachments(invoice.id)])
      setPayments(nextPayments)
      setAttachments(nextAttachments)
    } catch {
      showFeedback('error', 'No se ha podido cargar el detalle documental.')
    }
  }

  async function createInvoice() {
    if (!supplierId || !invoiceNumber.trim() || !description.trim() || !unitCost) return
    try {
      await createSupplierInvoice({
        supplierId,
        purchaseId: purchaseId || undefined,
        invoiceNumber: invoiceNumber.trim(),
        issueDate,
        currencyCode: 'EUR',
        lines: [{ description: description.trim(), quantity: Number(quantity), unitCost: Number(unitCost), taxRate: Number(taxRate) }],
      })
      setShowCreate(false)
      setInvoiceNumber('')
      setDescription('')
      setUnitCost('')
      await load()
      showFeedback('success', 'Factura de proveedor registrada.')
    } catch {
      showFeedback('error', 'No se ha podido registrar la factura.')
    }
  }

  async function addPayment() {
    if (!selected || !paymentAmount) return
    try {
      await registerSupplierPayment(selected.id, { amount: Number(paymentAmount), paymentDate })
      setPaymentAmount('')
      await selectInvoice((await listSupplierInvoices()).find((invoice) => invoice.id === selected.id) ?? selected)
      showFeedback('success', 'Pago registrado.')
    } catch {
      showFeedback('error', 'No se ha podido registrar el pago.')
    }
  }

  async function reconcile(payment: SupplierPayment) {
    if (!bankTransactionId.trim()) return
    try {
      await reconcileSupplierPayment(payment.id, { bankTransactionId: bankTransactionId.trim() })
      setBankTransactionId('')
      if (selected) await selectInvoice(selected)
      showFeedback('success', 'Pago conciliado con el banco.')
    } catch {
      showFeedback('error', 'No se ha podido conciliar el pago.')
    }
  }

  async function upload() {
    if (!selected || !file) return
    try {
      await uploadSupplierAttachment(selected.id, file, documentType)
      setFile(null)
      await selectInvoice(selected)
      showFeedback('success', 'Justificante subido.')
    } catch {
      showFeedback('error', 'No se ha podido subir el justificante.')
    }

  }

  async function downloadAttachment(attachment: SupplierAttachment) {
    if (!selected) return
    try {
      const result = await getSupplierAttachmentDownloadUrl(selected.id, attachment.id)
      window.open(result.url, '_blank', 'noopener,noreferrer')
    } catch {
      showFeedback('error', 'No se ha podido generar la descarga segura.')
    }
  }

  async function createCreditNote() {
    if (!selected || !creditNumber.trim() || !creditReason.trim()) return
    const lines = selected.items
      .map((item) => ({ supplierInvoiceItemId: item.id, quantity: creditQuantities[item.id] ?? 0 }))
      .filter((line) => line.quantity > 0)
    if (!lines.length) return
    try {
      await rectifySupplierInvoice(selected.id, {
        invoiceNumber: creditNumber.trim(),
        issueDate: new Date().toISOString().slice(0, 10),
        reason: creditReason.trim(),
        lines,
      })
      setCreditNumber('')
      setCreditReason('')
      setCreditQuantities({})
      await load()
      showFeedback('success', 'Abono de proveedor creado.')
    } catch {
      showFeedback('error', 'No se ha podido crear el abono.')
    }
  }

  const filtered = useMemo(() => invoices.filter((invoice) => `${invoice.supplier.name} ${invoice.supplierInvoiceNumber}`.toLowerCase().includes(query.trim().toLowerCase())), [invoices, query])
  const pending = invoices.filter((invoice) => invoice.paymentStatus !== 'PAID').reduce((sum, invoice) => sum + invoice.total - invoice.paidAmount, 0)

  return (
    <section className="page-section fiscal-page">
      <span className="eyebrow">Compras · Fiscalidad</span>
      <div className="page-title-row"><div><h1>Facturas de proveedores</h1><p className="muted">Controla facturas recibidas, pagos, conciliación y justificantes en un mismo expediente.</p></div><button className="button" type="button" onClick={() => setShowCreate((current) => !current)}>Nueva factura</button></div>
      <div className="stats-grid fiscal-stats"><article className="stat-card"><span>Documentos</span><strong>{invoices.length}</strong></article><article className="stat-card"><span>Pendiente de pago</span><strong>{pending.toFixed(2)} €</strong></article><article className="stat-card"><span>Conciliaciones</span><strong>{payments.filter((payment) => payment.reconciliationStatus === 'RECONCILED').length}</strong></article></div>
      {showCreate && <section className="dashboard-panel fiscal-panel create-document-panel"><div className="panel-heading"><div><span className="eyebrow">Alta</span><h2>Registrar factura recibida</h2></div></div><div className="form-grid"><label className="field"><span>Proveedor</span><select value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label><label className="field"><span>Compra asociada (opcional)</span><select value={purchaseId} onChange={(event) => setPurchaseId(event.target.value)}><option value="">Sin asociar</option>{purchases.filter((purchase) => purchase.status !== 'DRAFT' && purchase.status !== 'CANCELLED').map((purchase) => <option key={purchase.id} value={purchase.id}>{purchase.supplier.name} · #{purchase.id.slice(0, 8)}</option>)}</select></label><label className="field"><span>Número del proveedor</span><input value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} placeholder="FAC-2026-001" /></label><label className="field"><span>Fecha</span><input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} /></label><label className="field form-field-wide"><span>Concepto</span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Descripción de la compra" /></label><label className="field"><span>Unidades</span><input type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label><label className="field"><span>Coste unitario</span><input type="number" min="0" step="0.01" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} placeholder="0,00 €" /></label><label className="field"><span>IVA</span><input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} /></label><button className="button form-field-wide" type="button" onClick={() => void createInvoice()}>Registrar factura</button></div></section>}
      <section className="fiscal-workspace"><section className="dashboard-panel fiscal-panel"><div className="fiscal-toolbar"><input aria-label="Buscar facturas de proveedor" placeholder="Buscar proveedor o número" value={query} onChange={(event) => setQuery(event.target.value)} /></div><div className="fiscal-list">{filtered.map((invoice) => <button type="button" key={invoice.id} className={`fiscal-list-row ${selected?.id === invoice.id ? 'is-selected' : ''}`} onClick={() => void selectInvoice(invoice)}><span><strong>{invoice.supplierInvoiceNumber}</strong><small>{invoice.supplier.name} · {new Date(invoice.issueDate).toLocaleDateString('es-ES')}</small></span><span><strong>{invoice.total.toFixed(2)} €</strong><small className={`status-pill status-${invoice.paymentStatus.toLowerCase()}`}>{paymentLabels[invoice.paymentStatus]}</small></span></button>)}</div></section>
        {selected && <aside className="dashboard-panel fiscal-detail"><div className="panel-heading"><div><span className="eyebrow">Expediente</span><h2>{selected.supplierInvoiceNumber}</h2><p className="muted">{selected.supplier.name}</p></div></div><div className="detail-grid"><span>Total<strong>{selected.total.toFixed(2)} €</strong></span><span>Pagado<strong>{selected.paidAmount.toFixed(2)} €</strong></span><span>Estado<strong>{paymentLabels[selected.paymentStatus]}</strong></span></div><div className="fiscal-action-box"><h3>Crear abono</h3><div className="form-grid"><label className="field"><span>Número de abono</span><input value={creditNumber} onChange={(event) => setCreditNumber(event.target.value)} placeholder="AB-2026-001" /></label><label className="field"><span>Motivo</span><input value={creditReason} onChange={(event) => setCreditReason(event.target.value)} placeholder="Motivo obligatorio" /></label>{selected.items.map((item) => <label className="inline-form form-field-wide" key={item.id}><span>{item.description} · máximo {item.quantity}</span><input type="number" min="0" max={item.quantity} value={creditQuantities[item.id] ?? 0} onChange={(event) => setCreditQuantities((current) => ({ ...current, [item.id]: Number(event.target.value) }))} /></label>)}<button className="button form-field-wide" type="button" onClick={() => void createCreditNote()}>Crear abono</button></div></div><div className="fiscal-action-box"><h3>Registrar pago</h3><div className="inline-form"><input type="number" min="0.01" step="0.01" placeholder="Importe" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /><input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} /><button className="button" type="button" onClick={() => void addPayment()}>Añadir pago</button></div></div><div className="fiscal-action-box"><h3>Pagos y conciliación</h3>{payments.map((payment) => <div className="payment-row" key={payment.id}><span>{payment.amount.toFixed(2)} € · {new Date(payment.paymentDate).toLocaleDateString('es-ES')}</span>{payment.reconciliationStatus === 'RECONCILED' ? <span className="status-pill status-paid">Conciliado</span> : <span className="inline-form"><input placeholder="Referencia bancaria" value={bankTransactionId} onChange={(event) => setBankTransactionId(event.target.value)} /><button className="button secondary" type="button" onClick={() => void reconcile(payment)}>Conciliar</button></span>}</div>)}</div><div className="fiscal-action-box"><h3>Justificantes</h3><div className="inline-form"><select value={documentType} onChange={(event) => setDocumentType(event.target.value)}><option value="INVOICE">Factura</option><option value="PAYMENT_PROOF">Justificante de pago</option><option value="CREDIT_NOTE">Abono</option></select><input type="file" accept=".pdf,image/jpeg,image/png" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /><button className="button secondary" type="button" disabled={!file} onClick={() => void upload()}>Subir</button></div>        {attachments.map((attachment) => <span className="attachment-row" key={attachment.id}><small>{attachment.originalFilename} · {(attachment.fileSize / 1024).toFixed(0)} KB</small><button className="button secondary" type="button" onClick={() => void downloadAttachment(attachment)}>Descargar</button></span>)}</div></aside>}
      </section>
    </section>
  )
}
