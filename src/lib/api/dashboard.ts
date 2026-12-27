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
}

export async function loadDashboardData(): Promise<DashboardData> {
  const [products, orders, purchases, warehouses] = await Promise.all([
    get<ProductSummary[]>('/products'),
    get<OrderSummary[]>('/orders'),
    get<PurchaseSummary[]>('/purchases'),
    get<WarehouseSummary[]>('/warehouses'),
  ])

  return { products, orders, purchases, warehouses }
}
