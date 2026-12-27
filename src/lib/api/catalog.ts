import { get, post, uploadFile } from './client'

export type Product = {
  id: string
  name: string
  reference?: string
  description?: string
  active: boolean
}

export type ProductImage = {
  id: string
  publicUrl: string
  altText?: string
  sortOrder: number
  primary: boolean
  mimeType: string
  fileSize: number
}

export type ProductRequest = {
  name: string
  reference?: string
  description?: string
  categoryId?: string
  brandId?: string
}

export function listProducts() {
  return get<Product[]>('/products')
}

export function listProductImages(productId: string) {
  return get<ProductImage[]>(`/products/${productId}/images`)
}

export function createProduct(product: ProductRequest) {
  return post<Product>('/products', product)
}

export function uploadProductImage(productId: string, file: File, altText: string) {
  return uploadFile<ProductImage>(`/products/${productId}/images`, file, { altText })
}
