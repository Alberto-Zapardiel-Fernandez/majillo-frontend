import { useEffect, useMemo, useState } from 'react'
import { listProductImages, listProducts } from '../../lib/api/catalog'
import type { Product, ProductImage } from '../../lib/api/catalog'

export function CatalogOverviewPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [images, setImages] = useState<Record<string, ProductImage[]>>({})
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const nextProducts = await listProducts()
        const entries = await Promise.all(nextProducts.map(async (product) => [product.id, await listProductImages(product.id)] as const))
        setProducts(nextProducts)
        setImages(Object.fromEntries(entries))
      } catch {
        setError('No hemos podido cargar la vista de catálogo.')
      }
    }
    void load()
  }, [])

  const categories = [...new Set(products.map((product) => product.category?.name).filter(Boolean))] as string[]
  const visibleProducts = useMemo(() => products.filter((product) => {
    const text = `${product.name} ${product.reference ?? ''}`.toLowerCase()
    return product.active && (!query || text.includes(query.toLowerCase())) && (!category || product.category?.name === category)
  }), [products, query, category])

  return (
    <section className="page-section">
      <span className="eyebrow">Presentación comercial</span>
      <h1>Catálogo</h1>
      <p className="muted">Vista visual de los productos activos que podrán formar parte del catálogo público.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="catalog-toolbar">
        <div className="field"><label htmlFor="catalog-search">Buscar producto</label><input id="catalog-search" placeholder="Nombre o referencia" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <div className="field"><label htmlFor="catalog-category">Categoría</label><select id="catalog-category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Todas</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
      </div>
      {visibleProducts.length ? <div className="catalog-showcase">{visibleProducts.map((product) => {
        const image = images[product.id]?.find((item) => item.primary) ?? images[product.id]?.[0]
        return <article className="showcase-card" key={product.id}>
          {image ? <img src={image.publicUrl} alt={image.altText ?? product.name} /> : <img className="showcase-placeholder" src="/product-placeholder.svg" alt="Producto sin imagen" />}
          <div><span className="eyebrow">{product.category?.name ?? 'Producto'}</span><h2>{product.name}</h2><p className="muted">{product.description || 'Sin descripción comercial.'}</p><strong>{product.basePrice === undefined ? 'Precio pendiente' : `${product.basePrice.toFixed(2)} €`}</strong></div>
        </article>
      })}</div> : <p className="muted">No hay productos activos que mostrar.</p>}
    </section>
  )
}
