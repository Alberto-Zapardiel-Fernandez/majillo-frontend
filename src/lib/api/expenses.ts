import { del, get, post } from './client'

export type OperatingExpense = {
  id: string
  expenseDate: string
  category: string
  description: string
  supplierName?: string
  netAmount: number
  taxRate: number
  taxAmount: number
  total: number
  deductible: boolean
}

export function listOperatingExpenses() {
  return get<OperatingExpense[]>('/operating-expenses')
}

export function createOperatingExpense(input: {
  expenseDate: string
  category: string
  description: string
  supplierName?: string
  netAmount: number
  taxRate: number
  deductible: boolean
}) {
  return post<OperatingExpense>('/operating-expenses', input)
}

export function deleteOperatingExpense(id: string) {
  return del(`/operating-expenses/${encodeURIComponent(id)}`)
}
