import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  createProduct,
  downloadProductImportTemplate,
  listBrands,
  listCategories,
  listProductImages,
  listProducts,
  importProducts,
  updateProduct,
  updateProductStatus,
  uploadProductImage,
} from '../../lib/api/catalog'
import type { NamedOption, Product, ProductForm, ProductImage } from '../../lib/api/catalog'
import { listSuppliers } from '../../lib/api/operations'
import { listWarehouses } from '../../lib/api/operations'
import type { Supplier, Warehouse } from '../../lib/api/operations'

const emptyForm: ProductForm = {
  name: '',
  reference: '',
  description: '',
  costWithoutTax: undefined,
  basePrice: undefined,
  taxRate: 21,
  minimumStock: 0,
  notes: '',
  defaultWarehouseId: '',
}

function ProductPlaceholder() {
  return <img className="product-placeholder" src="/product-placeholder.svg" alt="Producto sin imagen" />
}

function numberOrUndefined(value: string) {
  return value === '' ? undefined : Number(value)
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [images, setImages] = useState<Record<string, ProductImage[]>>({})
  const [categories, setCategories] = useState<NamedOption[]>([])
  const [brands, setBrands] = useState<NamedOption[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [form, setForm] = useState<ProductForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [brandFilter, setBrandFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const editorRef = useRef<HTMLDetailsElement>(null)
  const managementRef = useRef<HTMLDetailsElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  async function load() {
    try {
      const [nextProducts, nextCategories, nextBrands, nextSuppliers, nextWarehouses] = await Promise.all([
        listProducts(),
        listCategories(),
        listBrands(),
        listSuppliers(),
        listWarehouses(),
      ])
      const imageEntries = await Promise.all(
        nextProducts.map(async (product) => [product.id, await listProductImages(product.id)] as const),
      )
      setProducts(nextProducts)
      setImages(Object.fromEntries(imageEntries))
      setCategories(nextCategories)
      setBrands(nextBrands)
      setSuppliers(nextSuppliers)
      setWarehouses(nextWarehouses)
      setForm((current) =>
        current.defaultWarehouseId || editingId
          ? current
          : { ...current, defaultWarehouseId: nextWarehouses[0]?.id ?? '' },
      )
    } catch {
      setError('No hemos podido cargar los productos y sus filtros.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const minimum = minPrice === '' ? undefined : Number(minPrice)
    const maximum = maxPrice === '' ? undefined : Number(maxPrice)
    return products.filter((product) => {
      const searchable = `${product.name} ${product.reference ?? ''}`.toLowerCase()
      const price = product.basePrice ?? 0
      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (!categoryFilter || product.category?.id === categoryFilter) &&
        (!brandFilter || product.brand?.id === brandFilter) &&
        (statusFilter === 'all' || (statusFilter === 'active' ? product.active : !product.active)) &&
        (minimum === undefined || price >= minimum) &&
        (maximum === undefined || price <= maximum)
      )
    })
  }, [products, query, categoryFilter, brandFilter, statusFilter, minPrice, maxPrice])

  function setField<K extends keyof ProductForm>(field: K, value: ProductForm[K]) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function editProduct(product: Product) {
    setEditingId(product.id)
    setForm({
      name: product.name,
      reference: product.reference ?? '',
      description: product.description ?? '',
      categoryId: product.category?.id,
      brandId: product.brand?.id,
      supplierId: product.supplier?.id,
      defaultWarehouseId: product.defaultWarehouse?.id ?? '',
      costWithoutTax: product.costWithoutTax,
      basePrice: product.basePrice,
      taxRate: product.taxRate,
      minimumStock: product.minimumStock,
      notes: product.notes ?? '',
    })
    if (editorRef.current) editorRef.current.open = true
    if (managementRef.current) managementRef.current.open = false
    requestAnimationFrame(() => {
      nameInputRef.current?.focus()
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
    setSelectedImage(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const saved = editingId ? await updateProduct(editingId, form) : await createProduct(form)
      if (selectedImage) await uploadProductImage(saved.id, selectedImage, 'Imagen del producto')
      resetForm()
      await load()
    } catch {
      setError('No hemos podido guardar el producto. Revisa los datos introducidos.')
    } finally {
      setSaving(false)
    }
  }

  async function handleImport() {
    if (!importFile) return
    try {
      const result = await importProducts(importFile)
      setImportFile(null)
      setError(`Importación completada: ${result.imported} productos creados.`)
      await load()
    } catch {
      setError('No se pudo importar el Excel. Revisa las columnas y que las categorías, proveedores y almacenes existan.')
    }

  }

  async function handleTemplateDownload() {
    try {
      await downloadProductImportTemplate()
    } catch {
      setError('No se pudo descargar la plantilla de Excel.')
    }
  }

  async function toggleStatus(product: Product) {
    try {
      await updateProductStatus(product.id, !product.active)
      await load()
    } catch {
      setError('No hemos podido cambiar el estado del producto.')
    }
  }

  async function handleImage(productId: string, file: File) {
    try {
      const image = await uploadProductImage(productId, file, 'Imagen del producto')
      setImages((current) => ({ ...current, [productId]: [...(current[productId] ?? []), image] }))
    } catch {
      setError('No hemos podido subir la imagen. Comprueba formato y tamaño.')
    }
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Gestión de productos</span>
      <h1>Productos</h1>
      <p className="muted">Administra fichas, precios, clasificación, imágenes y disponibilidad.</p>
      {error && <p className="form-error" role="alert">{error}</p>}

      <details ref={editorRef} className="dashboard-panel product-editor">
        <summary className="panel-summary">{editingId ? 'Modificar producto' : 'Dar de alta un producto'}</summary>
        <div className="panel-heading">
          <div><span className="eyebrow">{editingId ? 'Edición' : 'Alta'}</span><h2>{editingId ? 'Modificar producto' : 'Nuevo producto'}</h2></div>
          {editingId && <button className="button secondary" type="button" onClick={resetForm}>Cancelar edición</button>}
        </div>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field"><label htmlFor="product-name">Nombre *</label><input ref={nameInputRef} id="product-name" required value={form.name} onChange={(event) => setField('name', event.target.value)} /></div>
          <div className="field"><label htmlFor="product-reference">Referencia interna</label><input id="product-reference" value={form.reference} onChange={(event) => setField('reference', event.target.value)} /></div>
          <div className="field"><label htmlFor="product-category">Tipo de prenda / categoría</label><select id="product-category" value={form.categoryId ?? ''} onChange={(event) => setField('categoryId', event.target.value || undefined)}><option value="">Sin categoría</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="product-brand">Marca / empresa</label><select id="product-brand" value={form.brandId ?? ''} onChange={(event) => setField('brandId', event.target.value || undefined)}><option value="">Sin marca</option>{brands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="product-supplier">Proveedor principal</label><select id="product-supplier" value={form.supplierId ?? ''} onChange={(event) => setField('supplierId', event.target.value || undefined)}><option value="">Sin proveedor asignado</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="product-warehouse">Almacén por defecto *</label><select id="product-warehouse" required value={form.defaultWarehouseId} onChange={(event) => setField('defaultWarehouseId', event.target.value)}><option value="">Selecciona primero un almacén</option>{warehouses.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}</select></div>
          <div className="field"><label htmlFor="product-cost">Coste sin IVA (€)</label><input id="product-cost" type="number" min="0" step="0.01" value={form.costWithoutTax ?? ''} onChange={(event) => setField('costWithoutTax', numberOrUndefined(event.target.value))} /></div>
          <div className="field"><label htmlFor="product-price">Precio base (€)</label><input id="product-price" type="number" min="0" step="0.01" value={form.basePrice ?? ''} onChange={(event) => setField('basePrice', numberOrUndefined(event.target.value))} /></div>
          <div className="field"><label htmlFor="product-tax">IVA (%)</label><input id="product-tax" type="number" min="0" max="100" step="0.01" value={form.taxRate ?? ''} onChange={(event) => setField('taxRate', numberOrUndefined(event.target.value))} /></div>
          <div className="field"><label htmlFor="product-minimum-stock">Stock mínimo</label><input id="product-minimum-stock" type="number" min="0" value={form.minimumStock ?? 0} onChange={(event) => setField('minimumStock', Number(event.target.value))} /></div>
          <div className="field form-field-wide"><label htmlFor="product-description">Descripción</label><textarea id="product-description" rows={3} value={form.description} onChange={(event) => setField('description', event.target.value)} /></div>
          <div className="field form-field-wide"><label htmlFor="product-notes">Notas internas</label><textarea id="product-notes" rows={2} value={form.notes} onChange={(event) => setField('notes', event.target.value)} /></div>
          <div className="field form-field-wide"><label htmlFor="product-image">Imagen del producto</label><input id="product-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setSelectedImage(event.target.files?.[0] ?? null)} /><span className="field-help">Si no seleccionas una, se mostrará la imagen predeterminada de producto sin foto.</span></div>
          <div className="form-actions form-field-wide"><button className="button" type="submit" disabled={saving}>{saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear producto'}</button></div>
        </form>
      </details>

      <details ref={managementRef} className="dashboard-panel product-management">
        <summary className="panel-summary">Buscar y filtrar productos</summary>
        <div className="panel-heading"><div><span className="eyebrow">Consulta y filtros</span><h2>{filteredProducts.length} de {products.length} productos</h2></div></div>
        <form className="filters-grid" onSubmit={(event) => { event.preventDefault(); setQuery(query.trim()) }}>
          <div className="field product-search-field">
            <label htmlFor="product-search">Buscar</label>
            <input id="product-search" placeholder="Nombre o referencia" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <div className="field"><label htmlFor="filter-category">Categoría</label><select id="filter-category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">Todas</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="filter-brand">Marca</label><select id="filter-brand" value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)}><option value="">Todas</option>{brands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="filter-status">Estado</label><select id="filter-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="active">Activos</option><option value="inactive">Inactivos</option><option value="all">Todos</option></select></div>
          <div className="field"><label htmlFor="filter-min">Precio desde</label><input id="filter-min" type="number" min="0" step="0.01" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} /></div>
          <div className="field"><label htmlFor="filter-max">Precio hasta</label><input id="filter-max" type="number" min="0" step="0.01" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /></div>
          <div className="filter-actions"><button className="button" type="submit">Buscar</button></div>
        </form>
        {loading ? <p className="muted">Cargando productos...</p> : filteredProducts.length === 0 ? <p className="muted">No hay productos que coincidan con los filtros.</p> : (
          <div className="product-management-grid">{filteredProducts.map((product) => {
            const image = images[product.id]?.find((item) => item.primary) ?? images[product.id]?.[0]
            return <article className="managed-product-card" key={product.id}>
              {image ? <img src={image.publicUrl} alt={image.altText ?? product.name} /> : <ProductPlaceholder />}
              <div className="managed-product-content">
                <div className="managed-product-heading"><div><strong>{product.name}</strong><span>{product.reference || 'Sin referencia'}</span></div><span className={`status ${product.active ? 'status-confirmed' : 'status-cancelled'}`}>{product.active ? 'Activo' : 'Inactivo'}</span></div>
                <span className="muted">{product.category?.name ?? 'Sin categoría'} · {product.brand?.name ?? 'Sin marca'}</span>
                <strong>{product.basePrice === undefined ? 'Precio pendiente' : `${product.basePrice.toFixed(2)} €`}</strong>
                <div className="product-card-actions"><button className="button secondary" type="button" onClick={() => editProduct(product)}>Editar</button><button className="button secondary" type="button" onClick={() => void toggleStatus(product)}>{product.active ? 'Desactivar' : 'Activar'}</button><label className="image-upload"><span>Imagen</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) void handleImage(product.id, file); event.currentTarget.value = '' }} /></label></div>
              </div>
            </article>
          })}</div>
        )}
      </details>

      <details className="dashboard-panel product-import">
        <summary className="panel-summary">Importar productos desde Excel</summary>
        <p className="muted">Usa la plantilla con estas columnas: <code>name</code>, <code>defaultWarehouse</code>, <code>reference</code>, <code>description</code>, <code>category</code>, <code>brand</code>, <code>supplier</code>, <code>costWithoutTax</code>, <code>basePrice</code>, <code>taxRate</code>, <code>minimumStock</code>, <code>notes</code>.</p>
        <div className="import-actions"><button className="button secondary" type="button" onClick={() => void handleTemplateDownload()}>Descargar plantilla</button><input type="file" accept=".xlsx" onChange={(event) => setImportFile(event.target.files?.[0] ?? null)} /><button className="button secondary" type="button" disabled={!importFile} onClick={() => void handleImport()}>Importar Excel</button></div>
      </details>
    </section>
  )
}
