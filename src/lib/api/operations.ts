import { del, get, post, put } from './client'

export type Warehouse = {
  id: string
  name: string
  code: string
  address?: string
  active: boolean
}

export type ProductVariant = {
  id: string
  sku: string
  salePrice?: number
  taxRate: number
  stockMinimum: number
  active: boolean
  supplier?: Supplier
  defaultWarehouse?: Warehouse
  product?: { id: string; name: string }
  size?: { id?: string; code?: string; name: string }
  color?: { id?: string; code?: string; name: string; hexCode?: string }
}

export type Supplier = {
  id: string
  name: string
  taxIdentifier?: string
  phone?: string
  email?: string
  website?: string
  notes?: string
  active: boolean
}

export type Client = {
  id: string
  name: string
  active: boolean
}

export type SupplierOffer = {
  id: string
  supplierSku: string
  unitCost: number
  currency?: string
  active: boolean
  supplier?: Supplier
  variant?: ProductVariant
}

export type InventoryStock = {
  id: string
  quantity: number
  warehouse: Warehouse
  variant: ProductVariant
  updatedAt: string
}

export type InventoryMovement = {
  id: string
  quantity: number
  reason: string
  reference?: string
  createdAt: string
}

export type Purchase = {
  id: string
  status: 'DRAFT' | 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED'
  supplier: Supplier
  warehouse: Warehouse
  orderedAt: string
  receivedAt?: string
  archived: boolean
}

export type PurchaseItem = {
  id: string
  quantity: number
  receivedQuantity: number
  unitCost: number
  offer?: SupplierOffer
  variant?: ProductVariant
  description?: string
  supplierSku?: string
  internalUse: boolean
  createProduct: boolean
}

export type Order = {
  id: string
  status: 'DRAFT' | 'CONFIRMED' | 'FULFILLED' | 'CANCELLED'
  client?: Client
  warehouse: Warehouse
  createdAt: string
}

export type OrderItem = {
  id: string
  quantity: number
  unitPrice: number
  discount: number
  variant?: ProductVariant
}

export function listWarehouses() {
  return get<Warehouse[]>('/warehouses')
}

export function createWarehouse(input: { name: string; code: string; address?: string }) {
  return post<Warehouse>('/warehouses', input)
}

export function updateWarehouse(
  warehouseId: string,
  input: { name: string; code: string; address?: string },
) {
  return put<Warehouse>(`/warehouses/${warehouseId}`, input)
}

export function createSupplier(input: {
  name: string
  taxIdentifier?: string
  phone?: string
  email?: string
  website?: string
  notes?: string
  active?: boolean
}) {
  return post<Supplier>('/suppliers', input)
}

export function updateSupplier(
  supplierId: string,
  input: {
    name: string
    taxIdentifier?: string
    phone?: string
    email?: string
    website?: string
    notes?: string
    active?: boolean
  },
) {
  return put<Supplier>(`/suppliers/${supplierId}`, input)
}

export function deactivateSupplier(supplierId: string) {
  return del(`/suppliers/${supplierId}`)
}

export function listVariants(productId: string) {
  return get<ProductVariant[]>(`/products/${productId}/variants`)
}

export function createVariant(input: {
  productId: string
  sizeId?: string
  colorId?: string
  sku: string
  salePrice?: number
  taxRate?: number
  supplierId?: string
  defaultWarehouseId?: string
  stockMinimum?: number
  active?: boolean
}) {
  return post<ProductVariant>('/variants', input)
}

export function updateVariant(variantId: string, input: Parameters<typeof createVariant>[0]) {
  return put<ProductVariant>(`/variants/${variantId}`, input)
}

export function listSupplierOffers(variantId: string) {
  return get<SupplierOffer[]>(`/variants/${variantId}/supplier-offers`)
}

export function getStock(warehouseId: string, variantId: string) {
  return get<InventoryStock>(`/warehouses/${warehouseId}/variants/${variantId}/stock`)
}

export function listStockMovements(warehouseId: string, variantId: string) {
  return get<InventoryMovement[]>(
    `/warehouses/${warehouseId}/variants/${variantId}/stock-movements`,
  )
}

export function adjustStock(input: {
  warehouseId: string
  variantId: string
  delta: number
  reason: string
  reference?: string
}) {
  return post<InventoryStock>('/stock/adjustments', input)
}

export function listSuppliers() {
  return get<Supplier[]>('/suppliers?activeOnly=true')
}

export function listAllSuppliers() {
  return get<Supplier[]>('/suppliers?activeOnly=false')
}

export function listClients() {
  return get<Client[]>('/clients?activeOnly=true')
}

export function listPurchases() {
  return get<Purchase[]>('/purchases')
}

export function createPurchase(input: { supplierId: string; warehouseId: string }) {
  return post<Purchase>('/purchases', input)
}

export function addPurchaseItem(purchaseId: string, input: {
  offerId?: string
  variantId?: string
  description?: string
  supplierSku?: string
  unitCost: number
  quantity: number
  internalUse: boolean
  createProduct: boolean
}) {
  return post<PurchaseItem>(`/purchases/${purchaseId}/items`, input)
}

export function listPurchaseItems(purchaseId: string) {
  return get<PurchaseItem[]>(`/purchases/${purchaseId}/items`)
}

export function deletePurchaseItem(purchaseId: string, itemId: string) {
  return del(`/purchases/${purchaseId}/items/${itemId}`)
}

export function orderPurchase(purchaseId: string) {
  return post<Purchase>(`/purchases/${purchaseId}/order`)
}

export function receivePurchase(purchaseId: string, quantities?: Record<string, number>) {
  return post<Purchase>(`/purchases/${purchaseId}/receive`, quantities ? { quantities } : undefined)
}

export function archivePurchase(purchaseId: string) {
  return post<Purchase>(`/purchases/${purchaseId}/archive`)
}

export function unarchivePurchase(purchaseId: string) {
  return post<Purchase>(`/purchases/${purchaseId}/unarchive`)
}

export function listOrders() {
  return get<Order[]>('/orders')
}

export function deleteOrder(orderId: string) {
  return del(`/orders/${orderId}`)
}

export function createOrder(input: { clientId?: string; warehouseId: string }) {
  return post<Order>('/orders', input)
}

export function addOrderItem(
  orderId: string,
  input: { variantId: string; quantity: number; unitPrice: number; discount?: number },
) {
  return post(`/orders/${orderId}/items`, input)
}

export function listOrderItems(orderId: string) {
  return get<OrderItem[]>(`/orders/${orderId}/items`)
}

export function deleteOrderItem(orderId: string, itemId: string) {
  return del(`/orders/${orderId}/items/${itemId}`)
}

export function confirmOrder(orderId: string) {
  return post<Order>(`/orders/${orderId}/confirm`)
}

export function cancelOrder(orderId: string) {
  return post<Order>(`/orders/${orderId}/cancel`)
}

export function dispatchOrder(orderId: string) {
  return post<Order>(`/orders/${orderId}/dispatch`)
}
