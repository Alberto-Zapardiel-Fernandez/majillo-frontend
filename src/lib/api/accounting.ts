import { get, post } from './client'

export type CostSummary = {
  from: string
  to: string
  unitsDispatched: number
  costOfGoodsSold: number
  movementsWithoutCost: number
  warning: string
}

export type FiscalClosure = {
  id: string
  periodFrom: string
  periodTo: string
  salesBase: number
  salesTax: number
  purchasesBase: number
  purchasesTax: number
  deductibleExpensesTax: number
  costOfGoodsSold: number
  operatingExpensesBase: number
  vatPayableEstimate: number
  resultAfterExpenses: number
  closedAt: string
  closedBy: string
}

export type AuditEvent = {
  id: string
  actor: string
  action: string
  entityType: string
  entityId?: string
  details?: string
  createdAt: string
}

export function getCostSummary(from: string, to: string) {
  return get<CostSummary>(`/cost-summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
}

export function listFiscalClosures() {
  return get<FiscalClosure[]>('/fiscal-closures')
}

export function closeFiscalPeriod(from: string, to: string) {
  return post<FiscalClosure>(`/fiscal-closures?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
}

export function listAuditEvents() {
  return get<AuditEvent[]>('/audit-events')
}
