import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createProduct, listProductImages, listProducts, uploadProductImage } from '../../lib/api/catalog'
import type { Product, ProductImage } from '../../lib/api/catalog'

function ProductPlaceholder() {
  return (
    <div className="product-placeholder" aria-label="Producto sin imagen">
      <svg aria-hidden="true" viewBox="0 0 64 64">
        <rect x="13" y="13" width="38" height="38" rx="5" />
        <circle cx="25" cy="26" r="4" />
        <path d="m17 45 12-12 8 8 5-5 5 9" />
      </svg>
      <span>Sin imagen</span>
    </div>
  )
}

export function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [images, setImages] = useState<Record<string, ProductImage[]>>({})
  const [name, setName] = useState('')
  const [reference, setReference] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function loadCatalog() {
    try {
      const nextProducts = await listProducts()
      const imageEntries = await Promise.all(
        nextProducts.map(async (product) => [product.id, await listProductImages(product.id)] as const),
      )
      setProducts(nextProducts)
      setImages(Object.fromEntries(imageEntries))
    } catch {
      setError('No hemos podido cargar el catálogo. Comprueba la conexión con el backend.')
    } finally {
      setLoading(false)
    }
  }

  // The initial catalog load synchronizes the page with the remote API.
  // oxlint-disable-next-line react(set-state-in-effect)
  useEffect(() => {
    void loadCatalog()
  }, [])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setLoading(true)
    setError(null)
    try {
      await createProduct({ name, reference: reference || undefined })
      setName('')
      setReference('')
      await loadCatalog()
    } catch {
      setError('No hemos podido crear el producto. Revisa los datos e inténtalo de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleImageUpload(productId: string, file: File) {
    setError(null)
    try {
      const image = await uploadProductImage(productId, file, 'Imagen del producto')
      setImages((current) => ({ ...current, [productId]: [...(current[productId] ?? []), image] }))
    } catch {
      setError('No hemos podido subir la imagen. Comprueba el formato, el tamaño y la configuración de Storage.')
    }
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Catálogo</span>
      <h1>Productos</h1>
      <p className="muted">Crea y prepara los productos que después alimentarán el catálogo público.</p>
      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="catalog-layout">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Nuevo producto</span>
              <h2>Crear producto</h2>
            </div>
          </div>
          <form onSubmit={handleCreate}>
            <div className="field">
              <label htmlFor="product-name">Nombre</label>
              <input id="product-name" required value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="product-reference">Referencia</label>
              <input id="product-reference" value={reference} onChange={(event) => setReference(event.target.value)} />
            </div>
            <button className="button" type="submit" disabled={submitting}>
              {submitting ? 'Creando...' : 'Crear producto'}
            </button>
          </form>
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Inventario de catálogo</span>
              <h2>{products.length} productos</h2>
            </div>
          </div>
          {loading ? <p className="muted">Cargando productos...</p> : products.length === 0 ? (
            <div className="catalog-empty">
              <ProductPlaceholder />
              <p className="muted">Todavía no hay productos. Crea el primero desde el formulario.</p>
            </div>
          ) : (
            <div className="product-grid">
              {products.map((product) => {
                const primaryImage = images[product.id]?.find((image) => image.primary) ?? images[product.id]?.[0]
                return (
                  <article className="product-card" key={product.id}>
                    {primaryImage ? (
                      <img src={primaryImage.publicUrl} alt={primaryImage.altText ?? product.name} />
                    ) : <ProductPlaceholder />}
                    <div className="product-card-content">
                      <strong>{product.name}</strong>
                      <span>{product.reference || 'Sin referencia'}</span>
                      <label className="image-upload">
                        <span>Añadir imagen</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) => {
                            const file = event.target.files?.[0]
                            if (file) void handleImageUpload(product.id, file)
                            event.currentTarget.value = ''
                          }}
                        />
                      </label>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
