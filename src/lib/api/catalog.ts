import { del, downloadFile, get, patch, post, put, uploadFile } from './client'

export type Product = {
  id: string
  name: string
  reference?: string
  description?: string
  active: boolean
  category?: { id: string; name: string }
  brand?: { id: string; name: string }
  supplier?: { id: string; name: string }
  defaultWarehouse?: { id: string; name: string; code: string }
  costWithoutTax: number
  basePrice?: number
  taxRate: number
  minimumStock: number
  notes?: string
}

export type ProductImage = {
  id: string
  publicUrl: string
  altText?: string
  colorId?: string
  colorName?: string
  sortOrder: number
  primary: boolean
  mimeType: string
  fileSize: number
}

export type NamedOption = { id: string; name: string }
export type SizeOption = NamedOption & { code: string }
export type ColorOption = NamedOption & { code: string; hexCode?: string }

export type ProductForm = {
  name: string
  reference?: string
  description?: string
  categoryId?: string
  brandId?: string
  supplierId?: string
  defaultWarehouseId: string
  costWithoutTax?: number
  basePrice?: number
  taxRate?: number
  minimumStock?: number
  notes?: string
}

export function listProducts() {
  return get<Product[]>('/products')
}

export function listProductImages(productId: string) {
  return get<ProductImage[]>(`/products/${productId}/images`)
}

export function createProduct(product: ProductForm) {
  return post<Product>('/products', product)
}

export function updateProduct(productId: string, product: ProductForm) {
  return put<Product>(`/products/${productId}`, product)
}

export function updateProductStatus(productId: string, active: boolean) {
  return patch<Product>(`/products/${productId}/status`, { active })
}

export function listCategories() {
  return get<NamedOption[]>('/categories')
}

export function listBrands() {
  return get<NamedOption[]>('/brands')
}

export function listSizes() {
  return get<SizeOption[]>('/sizes')
}

export function listColors() {
  return get<ColorOption[]>('/colors')
}

export function createCategory(name: string) {
  return post<NamedOption>('/categories', { name })
}

export function updateCategory(id: string, name: string) {
  return put<NamedOption>(`/categories/${id}`, { name })
}

export function deleteCategory(id: string) {
  return del(`/categories/${id}`)
}

export function createBrand(name: string) {
  return post<NamedOption>('/brands', { name })
}

export function updateBrand(id: string, name: string) {
  return put<NamedOption>(`/brands/${id}`, { name })
}

export function deleteBrand(id: string) {
  return del(`/brands/${id}`)
}

export function createSize(code: string, name: string) {
  return post<SizeOption>('/sizes', { code, name })
}

export function updateSize(id: string, code: string, name: string) {
  return put<SizeOption>(`/sizes/${id}`, { code, name })
}

export function deleteSize(id: string) {
  return del(`/sizes/${id}`)
}

export function createColor(code: string, name: string, hexCode?: string) {
  return post<ColorOption>('/colors', { code, name, hexCode: hexCode || undefined })
}

export function updateColor(id: string, code: string, name: string, hexCode?: string) {
  return put<ColorOption>(`/colors/${id}`, { code, name, hexCode: hexCode || undefined })
}

export function deleteColor(id: string) {
  return del(`/colors/${id}`)
}

export function uploadProductImage(productId: string, file: File, altText: string, colorId?: string) {
  return uploadFile<ProductImage>(`/products/${productId}/images`, file, {
    altText,
    ...(colorId ? { colorId } : {}),
  })
}

export function importProducts(file: File) {
  return uploadFile<{ imported: number }>('/products/import', file)
}

export function downloadProductImportTemplate() {
  return downloadFile('/products/import/template', 'productos-importacion.xlsx')
}
