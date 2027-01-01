import { get } from './client'

export type ProductSummary = {
  id: string
  name: string
  reference?: string
  active: boolean
}

export type OrderSummary = {
  id: string
  status: string
  createdAt: string
}

export type PurchaseSummary = {
  id: string
  status: string
  orderedAt: string
}

export type WarehouseSummary = {
  id: string
  name: string
  code: string
}

export type DashboardData = {
  products: ProductSummary[]
  orders: OrderSummary[]
  purchases: PurchaseSummary[]
  warehouses: WarehouseSummary[]
  fiscalSummary: FiscalSummary
}

export type FiscalSummary = {
  from: string
  to: string
  salesBase: number
  salesTax: number
  salesTotal: number
  purchasesBase: number
  purchasesTax: number
  purchasesTotal: number
  vatPayableEstimate: number
  grossResultEstimate: number
  operatingExpensesBase: number
  operatingExpensesTax: number
  operatingExpensesTotal: number
  resultAfterOperatingExpensesEstimate: number
  warning: string
}

export async function loadDashboardData(from?: string, to?: string): Promise<DashboardData> {
  const period = from && to ? `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` : ''
  const [products, orders, purchases, warehouses, fiscalSummary] = await Promise.all([
    get<ProductSummary[]>('/products'),
    get<OrderSummary[]>('/orders'),
    get<PurchaseSummary[]>('/purchases'),
    get<WarehouseSummary[]>('/warehouses'),
    get<FiscalSummary>(`/fiscal-summary${period}`),
  ])

  return { products, orders, purchases, warehouses, fiscalSummary }
}
