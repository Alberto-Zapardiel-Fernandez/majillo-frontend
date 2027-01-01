import { downloadFile, get, post, uploadFile } from './client'

export type InvoiceItem = {
  id: string
  description: string
  sku?: string
  quantity: number
  unitPrice: number
  discount: number
  taxRate: number
  taxableBase: number
  taxAmount: number
  total: number
  sign: number
}

export type Invoice = {
  id: string
  number: number
  seriesCode?: string
  status: 'DRAFT' | 'ISSUED' | 'CANCELLED'
  documentType: string
  issuedAt?: string
  operationDate?: string
  currencyCode: string
  issuerLegalName?: string
  issuerTaxIdentifier?: string
  issuerAddress?: string
  recipientName?: string
  recipientCompanyName?: string
  recipientTaxIdentifier?: string
  recipientAddress?: string
  subtotal: number
  discountTotal: number
  total: number
  taxTotal: number
  fiscalTerritory: string
  rectifiedInvoice?: { id: string; number: number }
  rectifiedInvoiceId?: string
  rectificationReason?: string
  items: InvoiceItem[]
}

export type SupplierInvoiceItem = {
  id: string
  description: string
  supplierSku?: string
  quantity: number
  unitCost: number
  discount: number
  taxRate: number
  taxableBase: number
  taxAmount: number
  total: number
  sign: number
}

export type SupplierInvoice = {
  id: string
  supplier: { id: string; name: string; taxIdentifier?: string }
  purchase?: { id: string; status: string }
  supplierInvoiceNumber: string
  documentType: 'INVOICE' | 'CREDIT_NOTE'
  status: 'DRAFT' | 'RECORDED' | 'CANCELLED'
  issueDate: string
  operationDate?: string
  dueDate?: string
  currencyCode: string
  subtotal: number
  taxTotal: number
  total: number
  paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID'
  paidAmount: number
  paidAt?: string
  rectifiedInvoice?: { id: string; supplierInvoiceNumber: string }
  rectificationReason?: string
  items: SupplierInvoiceItem[]
}

export type SupplierPayment = {
  id: string
  amount: number
  paymentDate: string
  reference?: string
  reconciliationStatus: 'UNRECONCILED' | 'RECONCILED'
  bankTransactionId?: string
  bankAccount?: string
  reconciledAt?: string
}

export type SupplierAttachment = {
  id: string
  supplierInvoice: { id: string }
  supplierPayment?: { id: string }
  documentType: string
  originalFilename: string
  mimeType: string
  fileSize: number
  sha256: string
  createdAt: string
}

export type CustomerReturn = {
  id: string
  order: { id: string; status: string }
  warehouse: { id: string; name: string }
  status: 'REQUESTED' | 'RECEIVED' | 'REJECTED'
  reason: string
  reference?: string
  createdAt: string
  completedAt?: string
  items: Array<{
    id: string
    orderItem: { id: string; quantity: number; variant?: { sku?: string; product?: { name: string } } }
    quantity: number
    restock: boolean
    stockAdjusted: boolean
  }>
}

export type TaxRate = {
  id: string
  code: string
  name: string
  rate: number
  active: boolean
  territoryCode?: string
  taxKind?: string
}

export function listInvoices() {
  return get<Invoice[]>('/invoices')
}

export function downloadInvoicePdf(invoiceId: string, filename: string) {
  return downloadFile(`/invoices/${invoiceId}/pdf`, filename)
}

export function issueInvoice(seriesId: string, orderId: string) {
  return post<Invoice>(
    `/invoices?seriesId=${encodeURIComponent(seriesId)}&orderId=${encodeURIComponent(orderId)}`,
  )
}

export function listTaxRates() {
  return get<TaxRate[]>('/tax-rates')
}

export function createTaxRate(input: { code: string; name: string; rate: number }) {
  return post<TaxRate>('/tax-rates', input)
}

export function createInvoiceSeries(input: { code: string }) {
  return post<{ id: string; code: string }>('/invoice-series', input)
}

export type InvoiceSeries = {
  id: string
  code: string
  nextNumber: number
  active: boolean
}

export function listInvoiceSeries() {
  return get<InvoiceSeries[]>('/invoice-series')
}

export function rectifyInvoice(
  invoiceId: string,
  seriesId: string,
  input: {
    reason: string
    mode: 'DIFFERENCE' | 'PARTIAL' | 'RETURN'
    returnReference?: string
    lines?: Array<{ invoiceItemId: string; quantity: number }>
  },
) {
  return post<Invoice>(`/invoices/${invoiceId}/rectify?seriesId=${encodeURIComponent(seriesId)}`, input)
}

export function listSupplierInvoices() {
  return get<SupplierInvoice[]>('/supplier-invoices')
}

export function createSupplierInvoice(input: {
  supplierId: string
  purchaseId?: string
  invoiceNumber: string
  issueDate: string
  operationDate?: string
  dueDate?: string
  currencyCode: string
  notes?: string
  lines: Array<{
    description: string
    supplierSku?: string
    quantity: number
    unitCost: number
    discount?: number
    taxRate: number
  }>
}) {
  return post<SupplierInvoice>('/supplier-invoices', input)
}

export function rectifySupplierInvoice(
  invoiceId: string,
  input: {
    invoiceNumber: string
    issueDate: string
    reason: string
    lines: Array<{ supplierInvoiceItemId: string; quantity: number }>
  },
) {
  return post<SupplierInvoice>(`/supplier-invoices/${invoiceId}/rectify`, input)
}

export function listSupplierPayments(invoiceId: string) {
  return get<SupplierPayment[]>(`/supplier-invoices/${invoiceId}/payments`)
}

export function registerSupplierPayment(
  invoiceId: string,
  input: { amount: number; paymentDate: string; reference?: string; notes?: string },
) {
  return post<SupplierPayment>(`/supplier-invoices/${invoiceId}/payments`, input)
}

export function reconcileSupplierPayment(
  paymentId: string,
  input: { bankTransactionId: string; bankAccount?: string; notes?: string },
) {
  return post<SupplierPayment>(`/supplier-payments/${paymentId}/reconcile`, input)
}

export function listSupplierAttachments(invoiceId: string) {
  return get<SupplierAttachment[]>(`/supplier-invoices/${invoiceId}/attachments`)
}

export function uploadSupplierAttachment(
  invoiceId: string,
  file: File,
  documentType: string,
  paymentId?: string,
) {
  return uploadFile<SupplierAttachment>(
    `/supplier-invoices/${invoiceId}/attachments`,
    file,
    { documentType, ...(paymentId ? { paymentId } : {}) },
  )
}

export function getSupplierAttachmentDownloadUrl(invoiceId: string, attachmentId: string) {
  return get<{ url: string; expiresIn: number }>(
    `/supplier-invoices/${invoiceId}/attachments/${attachmentId}/download`,
  )
}

export function listCustomerReturns() {
  return get<CustomerReturn[]>('/returns')
}

export function createCustomerReturn(input: {
  orderId: string
  invoiceId?: string
  warehouseId: string
  reason: string
  reference?: string
  items: Array<{ orderItemId: string; quantity: number; restock: boolean }>
}) {
  return post<CustomerReturn>('/returns', input)
}

export function receiveCustomerReturn(returnId: string) {
  return post<CustomerReturn>(`/returns/${returnId}/receive`)
}
